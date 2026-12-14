import { Capacitor } from '@capacitor/core';

/**
 * Get current platform name
 */
export function getPlatform(): string {
  return Capacitor.getPlatform();
}

export interface MicrophoneConstraints {
  echoCancellation?: boolean;
  noiseSuppression?: boolean;
  autoGainControl?: boolean;
  sampleRate?: number;
  deviceId?: string | { exact?: string; ideal?: string };
}
