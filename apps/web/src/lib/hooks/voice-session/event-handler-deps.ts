import type { ToolHandlerParams } from './tool-handlers';
import type { SafetyWarningState } from './safety-intervention';
import type { AudioChunkQueue } from './audio-queue';

export interface EventHandlerDeps extends Omit<ToolHandlerParams, 'event'> {
  hasActiveResponseRef: React.MutableRefObject<boolean>;
  sessionReadyRef: React.MutableRefObject<boolean>;
  audioQueueRef: React.MutableRefObject<AudioChunkQueue>;
  isPlayingRef: React.MutableRefObject<boolean>;
  isBufferingRef: React.MutableRefObject<boolean>;
  scheduledSourcesRef: React.MutableRefObject<Set<AudioBufferSourceNode>>;
  playbackContextRef: React.MutableRefObject<AudioContext | null>;
  connectionTimeoutRef: React.MutableRefObject<NodeJS.Timeout | null>;
  greetingTimeoutsRef: React.MutableRefObject<NodeJS.Timeout[]>;
  webrtcDataChannelRef: React.MutableRefObject<RTCDataChannel | null>;
  /** Remote-track audio element (WebRTC transport) — paused on safety reject. */
  webrtcAudioElementRef: React.MutableRefObject<HTMLAudioElement | null>;
  userSpeechEndTimeRef: React.MutableRefObject<number | null>;
  firstAudioPlaybackTimeRef: React.MutableRefObject<number | null>;
  voiceConnectStartTimeRef: React.MutableRefObject<number | null>;
  voiceDataChannelOpenTimeRef: React.MutableRefObject<number | null>;
  voiceSessionUpdatedTimeRef: React.MutableRefObject<number | null>;
  addTranscript: (role: 'user' | 'assistant', text: string) => void;
  setListening: (value: boolean) => void;
  setSpeaking: (value: boolean) => void;
  /** Surface a safety-intervention warning in the UI (safe-response redirect). */
  setSafetyWarning: (state: SafetyWarningState) => void;
  isSpeaking: boolean;
  voiceBargeInEnabled: boolean;
  sendSessionConfig: () => void;
  sendGreeting: () => void;
  unmuteAudioTracksRef: React.MutableRefObject<(() => void) | null>;
  startAudioCapture: () => Promise<void>;
}
