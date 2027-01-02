// ============================================================================
// API ROUTE: short-lived Azure AI Speech token for browser live captions
// SECURITY: the subscription key is NEVER returned; only a 10-minute token.
// Flag: voice_eu_speech_transcription (OFF by default, phase 1).
// ============================================================================

import { NextResponse } from 'next/server';
import { pipe, withSentry, withCSRF } from '@/lib/api/middlewares';
import {
  checkRateLimitAsync,
  getClientIdentifier,
  RATE_LIMITS,
  rateLimitResponse,
} from '@/lib/rate-limit';
import { getRequestId, getRequestLogger } from '@/lib/tracing';
import { isFeatureEnabled } from '@/lib/feature-flags/feature-flags-service';

export const revalidate = 0;

// Student audio must stay in the EU: only EU Speech regions are accepted.
const EU_SPEECH_REGIONS = new Set([
  'swedencentral',
  'westeurope',
  'northeurope',
  'francecentral',
  'germanywestcentral',
  'italynorth',
  'norwayeast',
  'polandcentral',
  'spaincentral',
  'switzerlandnorth',
]);

// Azure issues tokens valid for 10 minutes; tell the client to refresh earlier.
const TOKEN_TTL_SECONDS = 540;
const UPSTREAM_TIMEOUT_MS = 5000;

export const POST = pipe(
  withSentry('/api/speech/token'),
  withCSRF,
)(async (ctx) => {
  const requestId = getRequestId(ctx.req);
  const log = getRequestLogger(ctx.req, requestId);
  const json = (body: unknown, status: number) => {
    const response = NextResponse.json(body, { status });
    response.headers.set('X-Request-ID', requestId);
    response.headers.set('Cache-Control', 'no-store');
    return response;
  };

  if (!isFeatureEnabled('voice_eu_speech_transcription').enabled) {
    return json({ error: 'Not found' }, 404);
  }

  const rateLimit = await checkRateLimitAsync(
    `speech-token:${getClientIdentifier(ctx.req)}`,
    RATE_LIMITS.REALTIME_TOKEN,
  );
  if (!rateLimit.success) {
    const response = rateLimitResponse(rateLimit);
    response.headers.set('X-Request-ID', requestId);
    return response;
  }

  const key = process.env.AZURE_SPEECH_KEY?.trim();
  const region = (process.env.AZURE_SPEECH_REGION?.trim() || 'swedencentral').toLowerCase();
  if (!key || !EU_SPEECH_REGIONS.has(region)) {
    log.error('Speech token unavailable: configuration missing or region not allowed');
    return json({ error: 'Speech service unavailable' }, 503);
  }

  try {
    const upstream = await fetch(
      `https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`,
      {
        method: 'POST',
        headers: { 'Ocp-Apim-Subscription-Key': key, 'Content-Length': '0' },
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      },
    );
    if (!upstream.ok) {
      log.error('Speech token request refused', { status: upstream.status });
      return json({ error: 'Speech token request failed' }, 502);
    }
    const token = (await upstream.text()).trim();
    if (!token) return json({ error: 'Speech token request failed' }, 502);
    return json({ token, region, expiresInSeconds: TOKEN_TTL_SECONDS }, 200);
  } catch (error) {
    log.error('Speech token request error', {
      error: error instanceof Error ? error.name : 'unknown',
    });
    return json({ error: 'Speech token request failed' }, 502);
  }
});
