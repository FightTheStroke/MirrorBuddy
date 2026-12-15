// This file configures the initialization of Sentry on the server.
// The config you add here will be used whenever the server handles a request.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from '@sentry/nextjs';
import { getEnvironment, isEnabled, getDsn, getRelease } from '@/lib/sentry/env';
import { SENTRY_DATA_COLLECTION } from '@/lib/sentry/data-collection';
import { classifyClient, normalizeRequestRoute } from '@/lib/observability/client-provenance';
import { classifyNodeProcessWarning } from '@/lib/sentry/node-process-warning';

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
const enabled = isEnabled('server');
const environment = getEnvironment('server');

if (dsn) {
  Sentry.init({
    dsn,

    // No personal data: Sentry 11 collects it by default when this is unset.
    dataCollection: SENTRY_DATA_COLLECTION,

    // Sentry 11 traces every request, far more than Sentry 10 did, so 5% keeps the
    // volume near the earlier level. Errors are always sent, whatever this rate.
    tracesSampleRate: 0.05,

    debug: process.env.SENTRY_DEBUG === 'true',

    // Distributed tracing: propagate trace context to these targets
    tracePropagationTargets: [
      'localhost',
      /^https:\/\/mirrorbuddy\.vercel\.app/,
      /^https:\/\/mirrorbuddy\.org/,
      /^https:\/\/www\.mirrorbuddy\.org/,
    ],

    // ZERO TOLERANCE: Capture ALL server errors
    ignoreErrors: [],

    // Server-specific integrations
    integrations: [
      Sentry.captureConsoleIntegration({
        levels: ['warn', 'error', 'assert'],
      }),
      Sentry.onUnhandledRejectionIntegration({
        mode: 'strict',
      }),
      Sentry.onUncaughtExceptionIntegration({
        exitEvenIfOtherHandlersAreRegistered: false,
      }),
      // Vercel pings every function instance (GET /_vercel/ping); since Sentry 11 each
      // ping became its own trace, about 28,000 an hour, so they are not instrumented.
      Sentry.httpIntegration({
        ignoreIncomingRequests: (urlPath) => urlPath.startsWith('/_vercel/'),
      }),
      Sentry.prismaIntegration(),
    ],

    // Enrichment + dedupe of structured logger console events
    beforeSend(event, hint) {
      if (isStructuredLoggerConsoleEvent(event as SentryEvent)) {
        return null;
      }

      // Node process warnings arrive via console.error but are not failures.
      const nodeWarning = classifyNodeProcessWarning(event as SentryEvent);
      if (nodeWarning?.drop) return null;
      if (nodeWarning) {
        event.level = 'warning';
        event.tags = { ...event.tags, nodeWarning: nodeWarning.warningType };
      }

      const error = hint.originalException;
      if (error && typeof error === 'object' && 'digest' in error) {
        event.tags = {
          ...event.tags,
          digest: String((error as { digest?: string }).digest),
          errorType: 'ssr-render',
        };
      }

      // Who called, and which route failed. Derived here so triage never has
      // to re-read raw agent strings event by event.
      const request = (event as { request?: { url?: string; headers?: Record<string, string> } })
        .request;
      const provenance = classifyClient(request?.headers?.['user-agent']);
      const route = normalizeRequestRoute(request?.url);

      event.tags = {
        ...event.tags,
        runtime: process.env.NEXT_RUNTIME || 'nodejs',
        nodeVersion: process.version,
        clientKind: provenance.clientKind,
        uaFamily: provenance.uaFamily,
        ...(provenance.automationMarker ? { automationMarker: provenance.automationMarker } : {}),
        ...(route ? { httpRoute: route } : {}),
      };

      return event;
    },

    beforeBreadcrumb(breadcrumb) {
      if (breadcrumb.category === 'console' && breadcrumb.level === 'debug') {
        return null;
      }
      return breadcrumb;
    },

    // Single gate: only on Vercel deployments (not local builds)
    enabled,

    environment,

    release: getRelease('server'),
  });
}
