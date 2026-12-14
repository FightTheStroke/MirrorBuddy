// Device and WebRTC capability detection shared by voice error logging and diagnostics

import { logger } from '@/lib/logger';
import { isMediaDevicesAvailable } from '@/lib/native/media-bridge';

/**
 * Device and browser information for diagnostics
 */
export function getDeviceInfo(): Record<string, string | number | boolean> {
  // SSR guard
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { ssr: true };
  }

  try {
    const ua = navigator.userAgent;
    const isIOS = /iPad|iPhone|iPod/u.test(ua);
    const isSafari = /Safari/u.test(ua) && !/Chrome/u.test(ua);
    const isChrome = /Chrome/u.test(ua);
    const isFirefox = /Firefox/u.test(ua);

    // iOS version detection
    let iosVersion: string | null = null;
    if (isIOS) {
      // eslint-disable-next-line security/detect-unsafe-regex -- Safe: matches "OS 17_1" pattern only
      const match = ua.match(/OS (\d+)_?(\d+)?/u);
      if (match) {
        iosVersion = `${match[1]}.${match[2] || '0'}`;
      }
    }

    const navWithDevice = navigator as Navigator & {
      deviceMemory?: number;
    };

    return {
      userAgent: ua,
      isIOS,
      isSafari,
      isChrome,
      isFirefox,
      iosVersion: iosVersion || 'unknown',
      platform: navigator.platform || 'unknown',
      hardwareConcurrency: navigator.hardwareConcurrency || 'unknown',
      deviceMemory: navWithDevice.deviceMemory || 'unknown',
      maxTouchPoints: navigator.maxTouchPoints || 0,
      language: navigator.language || 'unknown',
      onLine: navigator.onLine,
    };
  } catch (error) {
    logger.debug('[VoiceErrorLogger] Failed to get device info', { error: String(error) });
    return { error: 'Failed to get device info' };
  }
}

/**
 * WebRTC API support detection
 */
export function getWebRTCCapabilities(): Record<string, boolean> {
  // SSR guard
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      RTCPeerConnection: false,
      getUserMedia: false,
      mediaDevices: false,
      RTCDataChannel: false,
      AudioContext: false,
      WebRTC: false,
    };
  }

  try {
    const windowWithWebkit = window as Window & {
      webkitAudioContext?: typeof AudioContext;
    };
    return {
      RTCPeerConnection: !!window.RTCPeerConnection,
      getUserMedia: isMediaDevicesAvailable(),
      mediaDevices: isMediaDevicesAvailable(),
      RTCDataChannel: !!window.RTCDataChannel,
      AudioContext: !!window.AudioContext || !!windowWithWebkit.webkitAudioContext,
      WebRTC: !!window.RTCPeerConnection && isMediaDevicesAvailable(),
    };
  } catch (error) {
    logger.debug('[VoiceErrorLogger] Failed to check WebRTC capabilities', {
      error: String(error),
    });
    return { error: true };
  }
}
