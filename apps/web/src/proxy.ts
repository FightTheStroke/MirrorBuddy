// ============================================================================
// PROXY: Route Protection + Provider Check + CSP Nonce + Observability + i18n
// 1. Protects MirrorBuddy from unauthorized access (ADR 0055, 0056)
// 2. Redirects to /landing if no AI provider is configured
// 3. Injects nonce-based CSP headers for XSS protection (F-03)
// 4. Tracks latency and errors for API routes (F-02, F-03)
// 5. Handles i18n locale detection and routing (ADR 0066)
//
// Next.js 16: middleware.ts renamed to proxy.ts (December 2025)
// - "Proxy" clarifies network boundary role (vs Express "middleware" confusion)
// - Runs on Node.js runtime (not Edge) - more secure after CVE-2025-29927
// See: https://nextjs.org/docs/app/api-reference/file-conventions/proxy
// ============================================================================

import { NextResponse, NextRequest, type NextFetchEvent, type ProxyConfig } from 'next/server';
import createIntlMiddleware from 'next-intl/middleware';
import { generateNonce, CSP_NONCE_HEADER } from '@/lib/security';
import { metricsStore } from '@/lib/observability/metrics-store';
import { schedulePushAfterResponse } from '@/lib/observability/push-after-response';
import { AUTH_COOKIE_NAME, LEGACY_AUTH_COOKIE, VISITOR_COOKIE_NAME } from '@/lib/auth';
import { routing } from '@/i18n/routing';
import { detectLocaleFromRequest, extractLocaleFromUrl } from '@/lib/i18n/locale-detection';
import { isFeatureEnabled } from '@/lib/feature-flags/feature-flags-service';

const REQUEST_ID_HEADER = 'x-request-id';
const RESPONSE_TIME_HEADER = 'x-response-time';

// ==========================================================================
// i18n MIDDLEWARE (next-intl)
// Handles locale detection and routing for localized pages
// CRITICAL: Only applies to pages inside [locale], NOT to /api or static files
// ==========================================================================
const intlMiddleware = createIntlMiddleware(routing);

// Paths that should NEVER be handled by i18n middleware
// These will bypass locale routing entirely
const I18N_EXCLUDE_PATHS = [
  '/api',
  '/admin',
  '/_next',
  '/monitoring',
  '/favicon',
  '/icon',
  '/apple-icon',
  '/manifest',
  '/robots',
  '/sitemap',
  '/maestri', // Static avatar images
  '/avatars', // Static avatar images
  '/robot', // Robot demo video and poster
  '/logo', // Logo images
  '/contact',
];

// Public routes that don't require authentication (ADR 0055, 0056)
// CRITICAL: pathWithoutLocale strips /it, /en, etc. so /it becomes /
const AUTH_PUBLIC_ROUTES = [
  '/',
  '/home',
  '/welcome',
  '/login',
  // Password recovery: whoever needs these pages is by definition logged out.
  // Leaving them behind the auth check redirected them to /welcome, which made
  // the whole reset flow unreachable even though the routes worked.
  '/forgot-password',
  '/reset-password',
  '/landing',
  '/maintenance',
  // Legal pages (GDPR, EU AI Act - legally required to be public)
  '/privacy',
  '/terms',
  '/cookies',
  '/accessibility',
  '/ai-transparency',
  '/ai-policy',
  '/compliance',
  '/contact',
  '/showcase',
  '/demo',
  // Invite and trial flow
  '/invite',
  '/trial',
  // Waitlist email-link landing pages (verify/unsubscribe) — public, no auth
  '/waitlist',
  // Pro does not exist yet: this page only collects an address to warn people
  // when it does. A parent must be able to reach it without an account.
  '/pro',
  // Static assets (images)
  '/maestri',
  '/avatars',
  '/robot',
];

// Routes that MUST require a signed auth session (not a trial visitor session).
// These pages deal with personal data and/or account management.
const AUTH_ONLY_ROUTES = ['/parent-dashboard'];

// Admin routes require authenticated user (ADR 0055)
const ADMIN_PREFIX = '/admin';

// Routes that do NOT require a provider to be configured
const PUBLIC_ROUTES = [
  '/landing',
  // Asking to be told when Pro opens needs no AI provider at all.
  '/pro',
  '/api',
  '/_next',
  '/favicon',
  '/icon',
  '/apple-icon',
  '/manifest',
  '/robots',
  '/sitemap',
  '/monitoring', // Sentry tunnel route (ADR 0067)
];

// UUID v4 regex for visitor ID validation
const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Validate that a visitor ID is a valid UUID v4 format
 * This prevents trivial cookie forgery (e.g., "fake123")
 */
function isValidVisitorId(visitorId: string | undefined): boolean {
  if (!visitorId) return false;
  return UUID_V4_REGEX.test(visitorId);
}

// Static file extensions to skip.
//
// Anything served straight out of public/ must be listed here, or the i18n
// layer treats it as a page and 307s it to /<locale>/... . That is how the
// self-hosted pdf.js worker broke in production: /pdf/pdf.worker.min.mjs
// redirected to /it/welcome, so the browser got an HTML page where it
// expected a worker script. Keep .mjs and .wasm listed even if today only
// the pdf.js worker uses them.
const STATIC_EXTENSIONS = [
  '.ico',
  '.png',
  '.jpg',
  '.jpeg',
  '.svg',
  '.gif',
  '.webp',
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
  '.css',
  '.js',
  '.mjs',
  '.wasm',
  '.map',
];

function isStaticAsset(pathname: string): boolean {
  // Only the public offline document bypasses page routing, not arbitrary HTML paths.
  return pathname === '/offline.html' || STATIC_EXTENSIONS.some((ext) => pathname.endsWith(ext));
}

function pathMatchesRoute(pathname: string, route: string): boolean {
  if (route === '/') return pathname === '/';
  return pathname === route || pathname.startsWith(`${route}/`) || pathname.startsWith(`${route}.`);
}

/**
 * Normalize route path for metrics grouping
 */
function normalizeRoute(pathname: string): string {
  let normalized = pathname.replace(
    /\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi,
    '/[id]',
  );
  normalized = normalized.replace(/\/\d+(?=\/|$)/g, '/[id]');
  normalized = normalized.replace(/\/[a-zA-Z0-9_-]{8,}(?=\/|$)/g, '/[id]');
  return normalized;
}

/**
 * Check if request should be tracked for metrics
 */
function shouldTrackMetrics(pathname: string): boolean {
  if (!pathname.startsWith('/api/')) return false;
  if (pathname.startsWith('/api/health')) return false;
  return true;
}

/**
 * Check if Azure OpenAI is configured (proxy-safe, uses env vars directly)
 */
function hasAzureProvider(): boolean {
  return !!(process.env.AZURE_OPENAI_ENDPOINT && process.env.AZURE_OPENAI_API_KEY);
}

/**
 * Check if Ollama is explicitly configured
 */
function hasOllamaProvider(): boolean {
  return !!(process.env.OLLAMA_URL || process.env.NEXT_PUBLIC_OLLAMA_ENABLED === 'true');
}

/**
 * Check if ANY provider is configured
 */
function hasAnyProvider(): boolean {
  return hasAzureProvider() || hasOllamaProvider();
}

/**
 * Build CSP header with nonce for script security
 * Next.js automatically applies nonce to its inline scripts when it detects
 * 'nonce-{value}' in the CSP header during dynamic rendering.
 *
 * 'strict-dynamic' allows scripts loaded by trusted scripts to execute.
 * 'unsafe-inline' is ignored by browsers when nonce is present, but provides
 * fallback for older browsers.
 *
 * F-10: Includes Supabase, Grafana, Upstash domains
 * F-11: Excludes localhost in production
 */
export function buildCSPHeader(nonce: string): string {
  // F-11: Localhost sources only in development
  const isProduction = process.env.NODE_ENV === 'production';
  const localhostSources = isProduction
    ? ''
    : 'ws://localhost:* wss://localhost:* http://localhost:11434';

  // Check if GA protocol is enabled
  const useGAProtocol = isFeatureEnabled('voice_ga_protocol');

  // F-10: Required external service domains
  const externalDomains = [
    // Azure OpenAI - GA endpoints (always included)
    'https://*.openai.azure.com',
    'wss://*.openai.azure.com',
    // Azure OpenAI - Preview endpoints (only when GA protocol is disabled)
    ...(useGAProtocol.enabled
      ? []
      : ['https://*.realtimeapi-preview.ai.azure.com', 'wss://*.realtimeapi-preview.ai.azure.com']),
    // Azure AI Speech (EU live captions): token/STT over WebSocket and REST
    'wss://*.stt.speech.microsoft.com',
    'https://*.stt.speech.microsoft.com',
    'https://*.api.cognitive.microsoft.com',
    // Supabase (database, realtime)
    'https://*.supabase.co',
    'wss://*.supabase.co',
    // Grafana Cloud (metrics)
    'https://*.grafana.net',
    // Upstash (Redis)
    'https://*.upstash.io',
    // Vercel (analytics)
    'https://va.vercel-scripts.com',
    'https://vitals.vercel-insights.com',
    // Sentry (error tracking) - US and EU regions
    'https://*.ingest.us.sentry.io',
    'https://*.ingest.de.sentry.io',
  ].join(' ');

  // Build connect-src with conditional localhost
  const connectSources = ["'self'", externalDomains, localhostSources].filter(Boolean).join(' ');

  // React's development build calls eval() to reconstruct callstacks across
  // environments. The strict policy blocks it and floods the console with
  // errors. Production never needs it — React does not call eval() there — and
  // allowing it would defeat script-src, so it stays strictly out of prod.
  const devEvalSource = isProduction ? '' : " 'unsafe-eval'";

  return [
    "default-src 'self'",
    // 'unsafe-inline' ignored when nonce present (fallback for old browsers)
    // 'strict-dynamic' allows dynamically loaded scripts from trusted scripts
    `script-src 'self' 'unsafe-inline' 'nonce-${nonce}' 'strict-dynamic'${devEvalSource} va.vercel-scripts.com`,
    "style-src 'self' 'unsafe-inline' cdn.jsdelivr.net cdnjs.cloudflare.com fonts.cdnfonts.com",
    "font-src 'self' data: cdn.jsdelivr.net cdnjs.cloudflare.com fonts.cdnfonts.com",
    "img-src 'self' data: blob: cdn.jsdelivr.net cdnjs.cloudflare.com",
    "media-src 'self' data: blob:",
    `connect-src ${connectSources}`,
    "worker-src 'self' blob:",
    "frame-src 'self' blob: https://js.stripe.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join('; ');
}

/**
 * Check if path should skip i18n middleware entirely
 * These paths are not localized and should not be redirected
 */
export function shouldSkipI18n(pathname: string): boolean {
  // Skip paths that start with excluded prefixes
  if (I18N_EXCLUDE_PATHS.some((prefix) => pathname.startsWith(prefix))) {
    return true;
  }
  // Skip static files (images, fonts, etc.)
  if (isStaticAsset(pathname)) {
    return true;
  }
  return false;
}

export default function proxy(request: NextRequest, event?: NextFetchEvent) {
  const { pathname } = request.nextUrl;
  const startTime = Date.now();

  // Generate request ID for tracing
  const requestId = request.headers.get(REQUEST_ID_HEADER) ?? crypto.randomUUID();
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(REQUEST_ID_HEADER, requestId);

  const isHomepage =
    pathname === '/' ||
    routing.locales.some((locale) => pathname === `/${locale}` || pathname === `/${locale}/`);
  if (isHomepage && request.method !== 'GET' && request.method !== 'HEAD') {
    return new NextResponse(null, {
      status: 405,
      headers: {
        Allow: 'GET, HEAD',
        'Cache-Control': 'no-store',
        [REQUEST_ID_HEADER]: requestId,
      },
    });
  }

  // Track metrics for API routes
  const trackMetrics = shouldTrackMetrics(pathname);
  const route = trackMetrics ? normalizeRoute(pathname) : pathname;

  // Generate nonce for CSP - do this early so it's available for all paths
  // Next.js extracts nonce from request headers to apply to inline scripts
  const nonce = generateNonce();
  requestHeaders.set(CSP_NONCE_HEADER, nonce);

  // ==========================================================================
  // STATIC FILES - Skip all processing, just add request ID
  // ==========================================================================
  if (isStaticAsset(pathname)) {
    const response = NextResponse.next({
      request: { headers: requestHeaders },
    });
    response.headers.set(REQUEST_ID_HEADER, requestId);
    return response;
  }

  const localeFromPath = extractLocaleFromUrl(pathname);
  const detectedLocale =
    localeFromPath ??
    detectLocaleFromRequest({
      cookieHeader: request.headers.get('cookie'),
      acceptLanguageHeader: request.headers.get('accept-language'),
    });
  requestHeaders.set('X-NEXT-INTL-LOCALE', detectedLocale);
  requestHeaders.set('x-locale-detected', detectedLocale);

  // ==========================================================================
  // LOCALE-PREFIXED ADMIN REDIRECT
  // Admin panel doesn't support locale prefixes. If someone accesses
  // /it/admin, /en/admin, etc., redirect to /admin without locale prefix.
  // CRITICAL: Preserve query parameters when redirecting (T3-08)
  // ==========================================================================
  if (localeFromPath) {
    const pathWithoutLocale = pathname.replace(`/${localeFromPath}`, '') || '/';
    if (pathWithoutLocale.startsWith(ADMIN_PREFIX)) {
      const adminUrl = new URL(pathWithoutLocale, request.url);
      // Preserve query parameters from the original request
      adminUrl.search = request.nextUrl.search;
      return NextResponse.redirect(adminUrl);
    }
  }

  // ==========================================================================
  // i18n ROUTING - Handle locale detection for localized pages ONLY
  // CRITICAL: Skip for /api, /admin, static files to prevent 307 redirects
  // ==========================================================================
  if (!shouldSkipI18n(pathname)) {
    const hasLocalePrefix = Boolean(localeFromPath);

    // Only apply i18n middleware if no locale prefix (needs redirect)
    if (!hasLocalePrefix) {
      const response = intlMiddleware(new NextRequest(request.url, { headers: requestHeaders }));
      response.headers.set('X-NEXT-INTL-LOCALE', detectedLocale);
      response.headers.set('x-locale-detected', detectedLocale);
      return response;
    }
  }

  // Helper to finalize response with metrics
  const finalizeResponse = (response: NextResponse, statusCode?: number) => {
    response.headers.set(CSP_NONCE_HEADER, nonce);
    response.headers.set('Content-Security-Policy', buildCSPHeader(nonce));
    response.headers.set(REQUEST_ID_HEADER, requestId);
    response.headers.set('X-NEXT-INTL-LOCALE', detectedLocale);
    response.headers.set('x-locale-detected', detectedLocale);

    // Keep NEXT_LOCALE in sync when user explicitly navigates to a locale-prefixed URL.
    // This improves locale persistence across navigation and matches next-intl expectations.
    if (localeFromPath) {
      response.cookies.set('NEXT_LOCALE', localeFromPath, {
        path: '/',
        sameSite: 'lax',
      });
    }

    // Record metrics for API routes
    if (trackMetrics) {
      const latencyMs = Date.now() - startTime;
      response.headers.set(RESPONSE_TIME_HEADER, `${latencyMs}ms`);
      metricsStore.recordLatency(route, latencyMs);

      // Track errors (4xx and 5xx)
      const status = statusCode ?? response.status;
      if (status >= 400) {
        metricsStore.recordError(route, status);
      }
      // Upload this instance's window after the response, inside its lifetime.
      schedulePushAfterResponse(event ? (pending) => event.waitUntil(pending) : undefined);
    }

    return response;
  };

  // Skip public routes but still add CSP and request ID
  if (PUBLIC_ROUTES.some((r) => pathMatchesRoute(pathname, r))) {
    return finalizeResponse(NextResponse.next({ request: { headers: requestHeaders } }));
  }

  // ==========================================================================
  // MAINTENANCE MODE REDIRECT
  // Redirect user pages to locale-aware maintenance page when enabled.
  // Bypass admin/API/internal assets and maintenance route itself.
  // ==========================================================================
  if (process.env.MAINTENANCE_MODE === 'true') {
    const pathWithoutLocale = localeFromPath
      ? pathname.replace(`/${localeFromPath}`, '') || '/'
      : pathname;
    const isMaintenanceRoute = pathMatchesRoute(pathWithoutLocale, '/maintenance');
    const isAdminRoute = pathWithoutLocale.startsWith(ADMIN_PREFIX);
    const isApiRoute = pathWithoutLocale.startsWith('/api');
    const isNextRoute = pathWithoutLocale.startsWith('/_next');

    if (!isMaintenanceRoute && !isAdminRoute && !isApiRoute && !isNextRoute) {
      const redirectLocale = localeFromPath ?? detectedLocale;
      const maintenanceUrl = new URL(`/${redirectLocale}/maintenance`, request.url);
      return finalizeResponse(NextResponse.redirect(maintenanceUrl), 307);
    }
  }

  // ==========================================================================
  // ROUTE PROTECTION (ADR 0055, 0056)
  // ==========================================================================

  // Check for authentication cookies
  const userCookie =
    request.cookies.get(AUTH_COOKIE_NAME) ?? request.cookies.get(LEGACY_AUTH_COOKIE);
  const visitorCookie = request.cookies.get(VISITOR_COOKIE_NAME);
  const isAuthenticated = !!userCookie?.value;
  // Validate visitor ID is a proper UUID v4 (prevents trivial forgery)
  const hasTrialSession = isValidVisitorId(visitorCookie?.value);

  // Admin routes - require authenticated user (check BEFORE public routes so
  // /admin is never matched by AUTH_PUBLIC_ROUTES["/"] via path.startsWith("/"))
  if (pathname.startsWith(ADMIN_PREFIX)) {
    if (!isAuthenticated) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      const redirectResponse = NextResponse.redirect(loginUrl);
      return finalizeResponse(redirectResponse, 307);
    }
    return finalizeResponse(NextResponse.next({ request: { headers: requestHeaders } }));
  }

  // Auth public routes - allow without auth but add CSP
  // Strip locale prefix for matching (e.g., /it/welcome → /welcome)
  const localePrefix = extractLocaleFromUrl(pathname);
  const pathWithoutLocale = localePrefix
    ? pathname.replace(`/${localePrefix}`, '') || '/'
    : pathname;

  if (AUTH_PUBLIC_ROUTES.some((r) => pathMatchesRoute(pathWithoutLocale, r))) {
    return finalizeResponse(NextResponse.next({ request: { headers: requestHeaders } }));
  }

  // Auth-only routes: redirect unauthenticated users to locale-aware login.
  // This must run BEFORE the "trial session" fallback to /welcome.
  if (AUTH_ONLY_ROUTES.some((r) => pathMatchesRoute(pathWithoutLocale, r))) {
    if (!isAuthenticated) {
      const loginPath = localePrefix ? `/${localePrefix}/login` : '/login';
      const loginUrl = new URL(loginPath, request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return finalizeResponse(NextResponse.redirect(loginUrl), 307);
    }
    return finalizeResponse(NextResponse.next({ request: { headers: requestHeaders } }));
  }

  // Protected routes - require EITHER authenticated user OR trial session
  if (!isAuthenticated && !hasTrialSession) {
    // No valid access - redirect to welcome to create trial session
    const welcomeUrl = new URL(localePrefix ? `/${localePrefix}/welcome` : '/welcome', request.url);
    return NextResponse.redirect(welcomeUrl);
  }

  // ==========================================================================
  // PROVIDER CHECK
  // ==========================================================================

  // Check if any provider is configured
  if (!hasAnyProvider()) {
    const url = request.nextUrl.clone();
    url.pathname = '/landing';
    return NextResponse.redirect(url);
  }

  // Provider configured and user authorized - allow access
  return finalizeResponse(NextResponse.next({ request: { headers: requestHeaders } }));
}

export const config: ProxyConfig = {
  matcher: [
    '/',
    '/(it|en|fr|de|es)',
    // Match all routes except static files, excluding prefetch requests
    // Prefetch requests don't need CSP nonce processing
    {
      source: '/((?!_next/static|_next/image|favicon.ico).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
