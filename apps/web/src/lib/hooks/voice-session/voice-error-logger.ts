// ============================================================================
// VOICE ERROR LOGGER
// Comprehensive client-side voice diagnostics logging
// Captures WebRTC state, microphone permissions, audio context, device info
// ============================================================================

import { logger } from '@/lib/logger';

export { getDeviceInfo, getWebRTCCapabilities } from './voice-device-info';

// Diagnostics functions moved to voice-diagnostics.ts to maintain file size
export {
  getAudioContextInfo,
  getAudioDevices,
  checkMicrophonePermissions,
  logVoiceDiagnosticsReport,
  logMediaStreamTracks,
} from './voice-diagnostics';

/**
 * Log WebRTC connection state changes
 */
export function logConnectionStateChange(state: RTCPeerConnectionState, maestroId: string): void {
  const context = {
    component: 'voice-webrtc',
    connectionState: state,
    maestroId,
    timestamp: new Date().toISOString(),
  };

  if (state === 'connected') {
    logger.info('[VoiceSession] WebRTC connection established', context);
  } else if (state === 'connecting') {
    logger.debug('[VoiceSession] WebRTC connecting...', context);
  } else if (state === 'disconnected') {
    logger.warn('[VoiceSession] WebRTC disconnected', context);
  } else if (state === 'failed') {
    logger.error('[VoiceSession] WebRTC connection failed', context);
  } else if (state === 'closed') {
    logger.info('[VoiceSession] WebRTC connection closed', context);
  } else if (state === 'new') {
    logger.debug('[VoiceSession] WebRTC peer connection created', context);
  }
}

/**
 * Log ICE connection state changes (more granular than peer connection state)
 */
export function logICEConnectionStateChange(state: RTCIceConnectionState, maestroId: string): void {
  const context = {
    component: 'voice-webrtc-ice',
    iceConnectionState: state,
    maestroId,
    timestamp: new Date().toISOString(),
  };

  if (state === 'connected' || state === 'completed') {
    logger.info('[VoiceSession] ICE connection successful', context);
  } else if (state === 'checking') {
    logger.debug('[VoiceSession] ICE checking candidates...', context);
  } else if (state === 'disconnected') {
    logger.warn('[VoiceSession] ICE disconnected', context);
  } else if (state === 'failed') {
    logger.error('[VoiceSession] ICE connection failed', context);
  }
}

/**
 * Log microphone permission request and result
 */
export function logMicrophonePermissionRequest(
  result: 'granted' | 'denied' | 'error',
  details?: Record<string, unknown>,
): void {
  const context = {
    component: 'voice-microphone',
    permissionResult: result,
    timestamp: new Date().toISOString(),
    ...details,
  };

  if (result === 'granted') {
    logger.info('[VoiceSession] Microphone permission granted', context);
  } else if (result === 'denied') {
    // The user's own choice, not a fault: keep it out of the alert feed.
    logger.info('[VoiceSession] Microphone permission denied by user', context);
  } else if (result === 'error') {
    logger.error('[VoiceSession] Microphone permission request error', context);
  }
}

/**
 * Log audio context state (especially important on iOS where it starts suspended)
 */
export function logAudioContextState(
  state: AudioContextState,
  details?: Record<string, unknown>,
): void {
  const context = {
    component: 'voice-audio-context',
    contextState: state,
    timestamp: new Date().toISOString(),
    ...details,
  };

  if (state === 'running') {
    logger.debug('[VoiceSession] AudioContext running', context);
  } else if (state === 'suspended') {
    logger.info(
      '[VoiceSession] AudioContext suspended (normal on iOS before user gesture)',
      context,
    );
  } else if (state === 'closed') {
    logger.info('[VoiceSession] AudioContext closed', context);
  }
}

/**
 * Log data channel state changes
 */
export function logDataChannelStateChange(state: RTCDataChannelState, label: string): void {
  const context = {
    component: 'voice-data-channel',
    channelState: state,
    channelLabel: label,
    timestamp: new Date().toISOString(),
  };

  if (state === 'open') {
    logger.info('[VoiceSession] Data channel opened', context);
  } else if (state === 'connecting') {
    logger.debug('[VoiceSession] Data channel connecting...', context);
  } else if (state === 'closing') {
    logger.debug('[VoiceSession] Data channel closing...', context);
  } else if (state === 'closed') {
    logger.info('[VoiceSession] Data channel closed', context);
  }
}

/**
 * Log WebRTC offer/answer SDP exchange details
 */
export function logSDPExchange(direction: 'offer' | 'answer', sdpLength: number): void {
  logger.debug(`[VoiceSession] SDP ${direction} created`, {
    component: 'voice-webrtc-sdp',
    direction,
    sdpLength,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Log voice connection error with full context.
 * Returns the error string for Sentry deduplication.
 */
export function logVoiceError(
  errorName: string,
  errorMessage: string,
  context?: Record<string, unknown>,
): void {
  const fullContext = {
    component: 'voice-error',
    errorName,
    errorMessage,
    timestamp: new Date().toISOString(),
    ...context,
  };

  logger.error(`[VoiceSession] ${errorName}: ${errorMessage}`, fullContext);
}

/**
 * Log network quality indicators (connection timing, latency)
 */
export function logNetworkQuality(metrics: {
  connectionTime?: number;
  latency?: number;
  packetLoss?: number;
  jitter?: number;
}): void {
  logger.debug('[VoiceSession] Network quality metrics', {
    component: 'voice-network',
    ...metrics,
    timestamp: new Date().toISOString(),
  });
}
