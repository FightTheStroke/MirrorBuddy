// This file configures the initialization of Sentry for edge features (middleware, edge routes).
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from '@sentry/nextjs';
import { getEnvironment, isEnabled, getDsn, getRelease } from '@/lib/sentry/env';
import { SENTRY_DATA_COLLECTION } from '@/lib/sentry/data-collection';
import { classifyClient, normalizeRequestRoute } from '@/lib/observability/client-provenance';

type SentryEvent = {
  logger?: string;
  extra?: {
    arguments?: unknown[];
  };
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
const enabled = isEnabled('edge');
const environment = getEnvironment('edge');

// Concise logging
if (dsn && enabled) {
  console.log(`[Sentry Edge] Initialized (env=${environment})`);
} else if (!dsn) {
  console.warn('[Sentry Edge] DSN not set - error tracking disabled');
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

    // Distributed tracing for edge routes
    tracePropagationTargets: [
      'localhost',
      /^https:\/\/mirrorbuddy\.vercel\.app/,
      /^https:\/\/mirrorbuddy\.org/,
      /^https:\/\/www\.mirrorbuddy\.org/,
    ],

    // ZERO TOLERANCE: Capture ALL edge errors
    ignoreErrors: [],

    integrations: [
      Sentry.captureConsoleIntegration({
        levels: ['warn', 'error', 'assert'],
      }),
    ],

    // Add context before sending and dedupe structured logger events
    beforeSend(event, hint) {
      if (isStructuredLoggerConsoleEvent(event as SentryEvent)) {
        return null;
      }

      // Tag edge errors
      const request = (event as { request?: { url?: string; headers?: Record<string, string> } })
        .request;
      const provenance = classifyClient(request?.headers?.['user-agent']);
      const route = normalizeRequestRoute(request?.url);

      event.tags = {
        ...event.tags,
        runtime: 'edge',
        errorType: event.tags?.errorType || 'edge-error',
        clientKind: provenance.clientKind,
        uaFamily: provenance.uaFamily,
        ...(provenance.automationMarker ? { automationMarker: provenance.automationMarker } : {}),
        ...(route ? { httpRoute: route } : {}),
      };

      // Capture Next.js digest if present
      const error = hint.originalException;
      if (error && typeof error === 'object' && 'digest' in error) {
        event.tags = {
          ...event.tags,
          digest: String((error as { digest?: string }).digest),
        };
      }

      return event;
    },

    // Only on Vercel deployments (not local builds where NODE_ENV=production)
    enabled,

    // Environment tagging
    environment,

    // Release tracking
    release: getRelease('edge'),
  });
}
