import type { NextConfig } from 'next';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import bundleAnalyzer from '@next/bundle-analyzer';
import { withSentryConfig } from '@sentry/nextjs/config';
import createNextIntlPlugin from 'next-intl/plugin';
import mobileConfig from './next.config.mobile';

// Read the workspace-root package.json for APP_VERSION (apps/web/package.json
// is a thin manifest used only so Vercel's rootDirectory='apps/web' resolves).
const packageJson = JSON.parse(
  readFileSync(path.join(__dirname, '../..', 'package.json'), 'utf8'),
) as { version: string };

// Bundle analyzer configuration (enabled via ANALYZE=true)
const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

// Next-intl plugin for internationalization
// Points to the i18n request config file
const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  // Monorepo: transpile workspace packages so Next can bundle their TS sources.
  transpilePackages: [
    '@mirrorbuddy/types',
    '@mirrorbuddy/education',
    '@mirrorbuddy/i18n',
    '@mirrorbuddy/utils',
    '@mirrorbuddy/tier',
    '@mirrorbuddy/safety',
    '@mirrorbuddy/ai-providers',
    '@mirrorbuddy/maestri',
    '@mirrorbuddy/ui',
    '@mirrorbuddy/accessibility',
    '@mirrorbuddy/tools',
  ],
  // Next 16.3.4's Turbopack/Vercel adapter omits the trace standalone requires
  // (ENOENT; vercel/next.js#96646/#97287). Docker needs standalone; Vercel does not.
  output: process.env.VERCEL === '1' ? undefined : 'standalone',
  // Monorepo: tell Next to trace files starting from the workspace root, not apps/web.
  // Without this, dynamic requires of workspace packages fail at runtime in standalone.
  outputFileTracingRoot: path.join(__dirname, '../..'),
  env: {
    APP_VERSION: packageJson.version,
  },
  // Enable source maps in production - serve them publicly
  // This eliminates 404 errors for .js.map files
  // Security note: source maps expose code structure but MirrorBuddy is open-source anyway
  productionBrowserSourceMaps: false,
  // Note: pdf-parse was previously in serverExternalPackages, but this caused
  // runtime failures on Vercel serverless because the package wasn't available.
  // Now bundled with the app for proper Vercel deployment.

  // Bundle optimization: Tree-shake large packages
  // Reduces bundle size by only importing used components
  experimental: {
    // Increase body size limit for file uploads (study kit PDFs up to 20MB)
    serverActions: {
      bodySizeLimit: '20mb',
    },
    optimizePackageImports: [
      '@radix-ui/react-accordion',
      '@radix-ui/react-alert-dialog',
      '@radix-ui/react-checkbox',
      '@radix-ui/react-collapsible',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-hover-card',
      '@radix-ui/react-label',
      '@radix-ui/react-popover',
      '@radix-ui/react-progress',
      '@radix-ui/react-scroll-area',
      '@radix-ui/react-select',
      '@radix-ui/react-slider',
      '@radix-ui/react-slot',
      '@radix-ui/react-switch',
      '@radix-ui/react-tabs',
      '@radix-ui/react-toast',
      '@radix-ui/react-tooltip',
      'lucide-react',
      'framer-motion',
      'date-fns',
    ],
  },

  // outputFileTracingIncludes removed: we avoid shipping nested jsdom copies from
  // isomorphic-dompurify. Keep the standalone bundle minimal and let Next trace deps.

  // Image optimization settings
  images: {
    // E2E/test runs must not depend on native image tooling (sharp).
    // In production (Vercel), sharp is available and optimization stays enabled.
    unoptimized: process.env.E2E_TESTS === '1' || process.env.NODE_ENV === 'test',
    // Enable modern formats for smaller sizes
    formats: ['image/avif', 'image/webp'],
    // Device sizes for responsive images
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    // Image sizes for fixed-size images
    imageSizes: [16, 32, 48, 64, 96, 128, 256],
    // Minimize browser memory usage
    minimumCacheTTL: 60 * 60 * 24, // 24 hours
  },
  // Send the bare apex domain to the canonical www host with a permanent
  // redirect. Both used to answer 200, which splits SEO ranking between two
  // identical sites. Scoped to the exact apex host so preview deployments and
  // localhost are untouched.
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'mirrorbuddy.org' }],
        destination: 'https://www.mirrorbuddy.org/:path*',
        permanent: true,
      },
    ];
  },
  // Rewrite localized static files to their root locations
  // Fix: i18n middleware redirects /manifest.json to /it/manifest.json which doesn't exist
  // This rewrite serves the root manifest.json for all localized paths
  async rewrites() {
    return [
      // Manifest.json - serve from root for all locales
      {
        source: '/:locale(it|en|fr|de|es)/manifest.json',
        destination: '/manifest.json',
      },
      // Favicons - serve from root for all locales
      {
        source: '/:locale(it|en|fr|de|es)/favicon-16.png',
        destination: '/favicon-16.png',
      },
      {
        source: '/:locale(it|en|fr|de|es)/favicon-32.png',
        destination: '/favicon-32.png',
      },
      {
        source: '/:locale(it|en|fr|de|es)/favicon-48.png',
        destination: '/favicon-48.png',
      },
      // Icons - serve from root for all locales
      {
        source: '/:locale(it|en|fr|de|es)/icon-192.png',
        destination: '/icon-192.png',
      },
      {
        source: '/:locale(it|en|fr|de|es)/icon-512.png',
        destination: '/icon-512.png',
      },
      // Apple touch icon - serve from root for all locales
      {
        source: '/:locale(it|en|fr|de|es)/apple-touch-icon.png',
        destination: '/apple-touch-icon.png',
      },
      // Robots and sitemap
      {
        source: '/:locale(it|en|fr|de|es)/robots.txt',
        destination: '/robots.txt',
      },
      {
        source: '/:locale(it|en|fr|de|es)/sitemap.xml',
        destination: '/sitemap.xml',
      },
    ];
  },

  // Add security headers for proper permissions handling
  async headers() {
    return [
      {
        // Global security headers for all routes
        source: '/:path*',
        headers: [
          {
            // Allow microphone and camera for voice sessions
            key: 'Permissions-Policy',
            value: 'microphone=(self), camera=(self), display-capture=(self)',
          },
          {
            // Prevent clickjacking
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            // Prevent MIME type sniffing
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            // XSS protection
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            // Enforce HTTPS with HSTS
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains; preload',
          },
          // Content-Security-Policy moved to src/proxy.ts (nonce-based)
          // See F-03: CSP proxy for XSS protection
        ],
      },
      {
        // CORS headers for API routes only.
        // Access-Control-Allow-Origin is deliberately NOT set here: a static
        // value cannot serve both apex and www, and it silently contradicted
        // the per-request whitelist in src/lib/security/cors-config.ts.
        source: '/api/:path*',
        headers: [
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'Content-Type, Authorization, X-Requested-With',
          },
          {
            key: 'Access-Control-Max-Age',
            value: '86400', // 24 hours preflight cache
          },
        ],
      },
    ];
  },
};

// Check if Sentry auth token is available for source map uploads
const hasSentryToken = !!process.env.SENTRY_AUTH_TOKEN;

// Sentry configuration options
const sentryConfig = {
  // For all available options, see:
  // https://github.com/getsentry/sentry-webpack-plugin#options

  org: process.env.SENTRY_ORG || 'fightthestroke',
  project: process.env.SENTRY_PROJECT || 'mirrorbuddy',

  // Pass auth token explicitly to avoid "No auth token" warnings
  // Only set if token exists to prevent warnings in Preview builds
  ...(hasSentryToken && { authToken: process.env.SENTRY_AUTH_TOKEN }),

  // ALWAYS silent to suppress all Sentry CLI output
  // Prevents 232+ warnings from source map upload for Next.js manifest files
  // See ADR 0067 for details
  silent: true,

  // Disable telemetry to reduce noise
  telemetry: false,

  // Skip source map upload if no auth token (Preview environments)
  // This prevents "No auth token provided" warnings
  sourcemaps: hasSentryToken
    ? {
        ignore: [
          '**/page_client-reference-manifest.js',
          '**/_buildManifest.js',
          '**/_ssgManifest.js',
        ],
      }
    : {
        disable: true,
      },

  // Skip release creation if no auth token
  release: hasSentryToken
    ? {
        // Auto-detect from git
      }
    : {
        create: false,
      },

  // Upload source maps for better error tracking (only if token available)
  widenClientFileUpload: hasSentryToken,

  // Hide source maps from public access while still uploading to Sentry
  hideSourceMaps: true,

  // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers
  tunnelRoute: '/monitoring',

  // Webpack-specific options (new API)
  webpack: {
    // Automatically tree-shake Sentry logger statements to reduce bundle size
    treeshake: {
      removeDebugLogging: true,
    },
    // Automatically instrument React components
    reactComponentAnnotation: {
      enabled: true,
    },
  },
};

// Sentry wrapper can be disabled locally if causing build issues
// Set DISABLE_SENTRY_BUILD=true to skip Sentry instrumentation
// Note: Order matters - withNextIntl must wrap the final config for i18n to work
const config = withNextIntl(withBundleAnalyzer(nextConfig));

// Mobile builds use dedicated static-export config (no Sentry, no server features)
// Activated via MOBILE_BUILD=1 env var in build:mobile:web script
const finalConfig =
  process.env.MOBILE_BUILD === '1'
    ? mobileConfig
    : process.env.DISABLE_SENTRY_BUILD === 'true'
      ? config
      : withSentryConfig(config, sentryConfig);

export default finalConfig;
