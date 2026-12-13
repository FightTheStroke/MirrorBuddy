// ============================================================================
// OFFLINE SERVICE WORKER REGISTRATION
// Task T2-03: PWA offline support
// Separate from push notification registration - handles offline caching only
// ============================================================================

import { logger } from '@/lib/logger';
import { retryNetworkRead } from '@/lib/resilience/network-read';

/**
 * Check if service workers are supported in the current environment.
 */
function isServiceWorkerSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    typeof navigator.serviceWorker?.register === 'function' &&
    'caches' in window &&
    window.isSecureContext
  );
}

/**
 * Register the service worker for offline support.
 * This is separate from push notification subscription.
 * Should be called early in app initialization for immediate offline caching.
 *
 * @returns Promise<boolean> - true if registration successful or already registered
 */
export async function registerOfflineServiceWorker(): Promise<boolean> {
  // Skip in SSR or unsupported browsers
  if (!isServiceWorkerSupported()) {
    logger.debug('[Offline SW] Service workers not supported');
    return false;
  }

  try {
    const registration = await retryNetworkRead(() =>
      navigator.serviceWorker.register('/sw.js', { scope: '/' }),
    );

    if (!registration) {
      // Browsers always resolve with a registration; an empty result only comes from an
      // environment that replaced the API (MIRRORBUDDY-4M: a crawler), so it never alerts.
      logger.info('[Offline SW] Registration unavailable');
      return false;
    }

    logger.info('[Offline SW] Registered successfully', {
      scope: registration.scope,
    });

    return true;
  } catch (error) {
    const errorName =
      error instanceof Error || error instanceof DOMException ? error.name : 'UnknownError';
    // The browser refuses service workers by policy (private browsing, blocked site data):
    // a user setting, not a fault. A TypeError means our script could not be fetched or
    // evaluated, which breaks offline support for everyone and stays reported. Any other
    // failure is device-specific (MIRRORBUDDY-3T: one old Android browser) and offline
    // caching is an optional enhancement, so it is recorded without alerting.
    if (error instanceof DOMException && error.name === 'SecurityError') {
      logger.debug('[Offline SW] Registration blocked by the browser', { errorName });
    } else if (error instanceof TypeError) {
      logger.warn('[Offline SW] Registration failed', { errorName });
    } else {
      logger.info('[Offline SW] Registration failed on this device', { errorName });
    }
    return false;
  }
}
