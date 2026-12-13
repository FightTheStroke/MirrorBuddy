/**
 * Tests for offline service worker registration
 * Task T2-03: PWA offline support
 *
 * @vitest-environment jsdom
 * @module pwa/__tests__/offline-sw-registration.test
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { logger } from '@/lib/logger';
import { registerOfflineServiceWorker } from '../offline-sw-registration';

// Mock logger to prevent console output during tests
vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    child: () => ({
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
      debug: vi.fn(),
    }),
  },
}));

describe('registerOfflineServiceWorker', () => {
  const originalServiceWorker = Object.getOwnPropertyDescriptor(navigator, 'serviceWorker');
  const originalCaches = Object.getOwnPropertyDescriptor(window, 'caches');
  const originalSecureContext = Object.getOwnPropertyDescriptor(window, 'isSecureContext');
  let mockServiceWorker: {
    register: ReturnType<typeof vi.fn>;
    ready: Promise<ServiceWorkerRegistration>;
  };

  beforeEach(() => {
    vi.clearAllMocks();

    // Mock ServiceWorkerRegistration
    const mockRegistration = {
      scope: '/',
      active: {},
      installing: null,
      waiting: null,
      updatefound: null,
    } as unknown as ServiceWorkerRegistration;

    // Mock navigator.serviceWorker
    mockServiceWorker = {
      register: vi.fn().mockResolvedValue(mockRegistration),
      ready: Promise.resolve(mockRegistration),
    };

    Object.defineProperty(window.navigator, 'serviceWorker', {
      value: mockServiceWorker,
      writable: true,
      configurable: true,
    });

    // Mock window.caches (required by isServiceWorkerSupported)
    if (!('caches' in window)) {
      Object.defineProperty(window, 'caches', {
        value: { open: vi.fn(), match: vi.fn(), keys: vi.fn() },
        writable: true,
        configurable: true,
      });
    }

    // Mock isSecureContext (required for SW registration)
    Object.defineProperty(window, 'isSecureContext', {
      value: true,
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    for (const [target, key, descriptor] of [
      [navigator, 'serviceWorker', originalServiceWorker],
      [window, 'caches', originalCaches],
      [window, 'isSecureContext', originalSecureContext],
    ] as const) {
      if (descriptor) Object.defineProperty(target, key, descriptor);
      else Reflect.deleteProperty(target, key);
    }
  });

  // ============================================================================
  // Basic registration
  // ============================================================================
  it('should register service worker successfully', async () => {
    const result = await registerOfflineServiceWorker();

    expect(result).toBe(true);
    expect(mockServiceWorker.register).toHaveBeenCalledWith('/sw.js', {
      scope: '/',
    });
  });

  it('should return true when service worker is already registered', async () => {
    // Call twice to simulate re-registration
    await registerOfflineServiceWorker();
    const result = await registerOfflineServiceWorker();

    expect(result).toBe(true);
    expect(mockServiceWorker.register).toHaveBeenCalledTimes(2);
  });

  it.each([undefined, null])(
    'records an unavailable registration result without alerting: %s',
    async (value) => {
      mockServiceWorker.register.mockResolvedValueOnce(value);

      expect(await registerOfflineServiceWorker()).toBe(false);
      expect(logger.warn).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith('[Offline SW] Registration unavailable');
      expect(logger.error).not.toHaveBeenCalled();
    },
  );

  it.each([undefined, null, {}, { register: true }])(
    'treats a non-callable service worker API as unsupported: %s',
    async (value) => {
      Object.defineProperty(window.navigator, 'serviceWorker', {
        value,
        configurable: true,
      });

      expect(await registerOfflineServiceWorker()).toBe(false);
      expect(logger.debug).toHaveBeenCalledWith('[Offline SW] Service workers not supported');
      expect(logger.error).not.toHaveBeenCalled();
    },
  );

  it('should return false when service worker is not supported', async () => {
    // Remove serviceWorker from navigator
    Object.defineProperty(window.navigator, 'serviceWorker', {
      value: undefined,
      writable: true,
      configurable: true,
    });

    const result = await registerOfflineServiceWorker();

    expect(result).toBe(false);
  });

  it('reports a persistent script load failure after one retry', async () => {
    const error = new TypeError('Script https://www.mirrorbuddy.org/sw.js load failed');
    mockServiceWorker.register.mockRejectedValue(error);

    expect(await registerOfflineServiceWorker()).toBe(false);
    expect(mockServiceWorker.register).toHaveBeenCalledTimes(2);
    expect(logger.error).not.toHaveBeenCalled();
    expect(logger.warn).toHaveBeenCalledWith('[Offline SW] Registration failed', {
      errorName: 'TypeError',
    });
  });

  it('treats a browser SecurityError as a blocked setting, not a warning', async () => {
    mockServiceWorker.register.mockRejectedValue(
      new DOMException('The operation is insecure.', 'SecurityError'),
    );

    expect(await registerOfflineServiceWorker()).toBe(false);
    expect(mockServiceWorker.register).toHaveBeenCalledTimes(1);
    expect(logger.warn).not.toHaveBeenCalled();
    expect(logger.error).not.toHaveBeenCalled();
    expect(logger.debug).toHaveBeenCalledWith('[Offline SW] Registration blocked by the browser', {
      errorName: 'SecurityError',
    });
  });

  it('should return false when registration fails', async () => {
    const error = new Error('Registration failed');
    mockServiceWorker.register.mockRejectedValueOnce(error);

    const result = await registerOfflineServiceWorker();

    expect(result).toBe(false);
    expect(logger.error).not.toHaveBeenCalled();
    expect(logger.warn).not.toHaveBeenCalled();
    expect(logger.info).toHaveBeenCalledWith('[Offline SW] Registration failed on this device', {
      errorName: 'Error',
    });
  });

  it('recovers a transient script download failure with one registration retry', async () => {
    mockServiceWorker.register.mockRejectedValueOnce(
      new TypeError('Script https://www.mirrorbuddy.org/sw.js load failed'),
    );

    expect(await registerOfflineServiceWorker()).toBe(true);
    expect(mockServiceWorker.register).toHaveBeenCalledTimes(2);
    expect(logger.warn).not.toHaveBeenCalled();
  });

  // ============================================================================
  // Browser support
  // ============================================================================
  it('should not attempt registration in non-browser environment', async () => {
    vi.stubGlobal('window', undefined);

    const result = await registerOfflineServiceWorker();

    expect(result).toBe(false);

    expect(mockServiceWorker.register).not.toHaveBeenCalled();
  });

  it('does not register in an insecure context', async () => {
    vi.stubGlobal('isSecureContext', false);
    expect(await registerOfflineServiceWorker()).toBe(false);
    expect(mockServiceWorker.register).not.toHaveBeenCalled();
  });

  it('does not register when navigator is unavailable', async () => {
    vi.stubGlobal('navigator', undefined);
    expect(await registerOfflineServiceWorker()).toBe(false);
    expect(mockServiceWorker.register).not.toHaveBeenCalled();
  });

  it('should handle registration during page load', async () => {
    const loadPromise = new Promise<void>((resolve) => {
      setTimeout(async () => {
        await registerOfflineServiceWorker();
        resolve();
      }, 0);
    });

    await loadPromise;

    expect(mockServiceWorker.register).toHaveBeenCalled();
  });

  // ============================================================================
  // Scope verification
  // ============================================================================
  it('should register with correct scope for root path', async () => {
    await registerOfflineServiceWorker();

    expect(mockServiceWorker.register).toHaveBeenCalledWith(
      '/sw.js',
      expect.objectContaining({ scope: '/' }),
    );
  });

  it('should be idempotent when called multiple times', async () => {
    // Call multiple times rapidly
    const results = await Promise.all([
      registerOfflineServiceWorker(),
      registerOfflineServiceWorker(),
      registerOfflineServiceWorker(),
    ]);

    // All should succeed
    expect(results).toEqual([true, true, true]);
  });
});
