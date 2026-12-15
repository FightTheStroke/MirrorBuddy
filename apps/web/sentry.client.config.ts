// This file configures the initialization of Sentry on the client.
// The config you add here will be used whenever a user loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from '@sentry/nextjs';
import { getEnvironment, isEnabled, getDsn, getRelease } from '@/lib/sentry/env';
import { SENTRY_DATA_COLLECTION } from '@/lib/sentry/data-collection';
import { classifyClient, isBrowserAgent } from '@/lib/observability/client-provenance';

type SentryEvent = {
  logger?: string;
  extra?: {
    arguments?: unknown[];
  };
  tags?: Record<string, string>;
  fingerprint?: string[];
  message?: string;
};

function isStructuredLoggerConsoleEvent(event: SentryEvent): boolean {
  if (event.logger !== 'console') return false;

  const firstArg = event.extra?.arguments?.[0];
  if (typeof firstArg !== 'string') return false;

  try {
    const parsed = JSON.parse(firstArg) as {
      timestamp?: unknown;
      level?: unknown;
      message?: unknown;
    };
    return (
      typeof parsed.timestamp === 'string' &&
      (parsed.level === 'warn' || parsed.level === 'error') &&
      typeof parsed.message === 'string'
    );
  } catch {
    return false;
  }
}

// Use shared environment detection
const dsn = getDsn();
const enabled = isEnabled('client');
const environment = getEnvironment('client');

// Single concise log
if (dsn) {
  console.log(`[Sentry Client] enabled=${enabled} env=${environment}`);
}

// Only initialize if DSN is present (even in dev, to avoid errors)
if (dsn) {
  Sentry.init({
    dsn,

    // No personal data: Sentry 11 collects it by default when this is unset.
    dataCollection: SENTRY_DATA_COLLECTION,

    // Sentry 11 traces every request, far more than Sentry 10 did, so 5% keeps the
    // volume near the earlier level. Errors are always sent, whatever this rate.
    tracesSampleRate: 0.05,

    // Setting this option to true will print useful information to the console while you're setting up Sentry.
    debug: process.env.SENTRY_DEBUG === 'true',

    // Distributed tracing: propagate trace context to these targets
    // This connects client traces with server traces for full request visibility
    tracePropagationTargets: [
      'localhost',
      /^https:\/\/mirrorbuddy\.vercel\.app/,
      /^https:\/\/mirrorbuddy\.org/,
      /^https:\/\/www\.mirrorbuddy\.org/,
    ],

    // Replay for debugging production issues
    replaysOnErrorSampleRate: 1.0,
    replaysSessionSampleRate: 0.1,

    // Comprehensive integrations for maximum error capture
    integrations: [
      // Session replay for debugging
      Sentry.replayIntegration({
        maskAllText: true,
        blockAllMedia: true,
      }),
      // Capture raw browser console warnings/errors from app code and 3rd-party libs.
      // Duplicates emitted by our structured logger are filtered in beforeSend.
      Sentry.captureConsoleIntegration({
        levels: ['warn', 'error', 'assert'],
      }),
      // Browser tracing for performance
      Sentry.browserTracingIntegration({
        enableInp: true,
      }),
      // Feedback widget for user reports
      Sentry.feedbackIntegration({
        colorScheme: 'system',
        autoInject: false,
      }),
      // HTTP client errors (fetch failures)
      Sentry.httpClientIntegration(),
      // Global handlers for unhandled errors
      Sentry.globalHandlersIntegration({
        onerror: true,
        onunhandledrejection: true,
      }),
      // Linked errors for better stack traces
      Sentry.linkedErrorsIntegration({
        key: 'cause',
        limit: 5,
      }),
      // Dedupe to prevent duplicate errors
      Sentry.dedupeIntegration(),
    ],

    // ZERO TOLERANCE: Capture ALL errors, filter nothing
    ignoreErrors: [],

    // Only on Vercel deployments (not local builds where NODE_ENV=production)
    enabled,

    // Add context before sending
    beforeSend(event, hint) {
      // An agent that is not a browser is not a student: what fails there is its own code.
      if (typeof navigator !== 'undefined' && !isBrowserAgent(navigator.userAgent)) {
        return null;
      }

      if (isStructuredLoggerConsoleEvent(event as SentryEvent)) {
        return null;
      }

      const error = hint.originalException;
      const errorMessage = error instanceof Error ? error.message : String(error || '');
      const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
      const isIOSSafari = /iPad|iPhone|iPod/i.test(ua) && /Safari/i.test(ua) && !/Chrome/i.test(ua);

      // Filter transient Next.js RSC navigation failures (handled by browser fallback)
      if (errorMessage.includes('Failed to fetch RSC payload')) return null;
      if (event.logger === 'console') {
        const args = (event as SentryEvent).extra?.arguments;
        if (
          Array.isArray(args) &&
          args.some((a) => typeof a === 'string' && a.includes('Failed to fetch RSC payload'))
        ) {
          return null;
        }
      }

      // Filter known iOS Safari transient errors (not app bugs)
      if (isIOSSafari) {
        if (errorMessage.includes('Load failed') && errorMessage.includes('TypeError')) return null;
      }

      // Fingerprint voice errors to group cascading events
      if (
        errorMessage.match(/\[VoiceSession\]|\[WebRTC\]|Voice call error|WebRTCConnectionFailed/)
      ) {
        (event as SentryEvent).fingerprint = ['voice-connection-error'];
        event.tags = { ...event.tags, errorType: 'voice' };
      }

      // Capture hydration errors with special tag
      if (error && error instanceof Error) {
        if (error.message.includes('Hydration') || error.message.includes('hydrat')) {
          event.tags = {
            ...event.tags,
            errorType: 'hydration',
          };
        }

        // Capture Next.js digest errors
        if ('digest' in error) {
          event.tags = {
            ...event.tags,
            digest: String((error as { digest?: string }).digest),
            errorType: 'next-digest',
          };
        }

        // Capture chunk load failures
        if (error.message.includes('Loading chunk') || error.message.includes('ChunkLoadError')) {
          event.tags = {
            ...event.tags,
            errorType: 'chunk-load',
          };
        }
      }

      // Add browser context
      const provenance = classifyClient(
        typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
        { webdriver: typeof navigator !== 'undefined' && navigator.webdriver === true },
      );

      event.tags = {
        ...event.tags,
        userAgent: navigator.userAgent.substring(0, 100),
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        online: navigator.onLine ? 'yes' : 'no',
        clientKind: provenance.clientKind,
        uaFamily: provenance.uaFamily,
        ...(provenance.automationMarker ? { automationMarker: provenance.automationMarker } : {}),
      };

      return event;
    },

    // Capture all breadcrumbs for better debugging context
    beforeBreadcrumb(breadcrumb) {
      // Keep all breadcrumbs for maximum context
      return breadcrumb;
    },

    // Environment tagging
    environment,

    // Release tracking
    release: getRelease('client'),
  });
}
