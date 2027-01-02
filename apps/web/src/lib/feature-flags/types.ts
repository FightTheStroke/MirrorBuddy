/**
 * Feature Flags Type Definitions
 *
 * V1Plan FASE 2.0.6: Feature flags for controlled rollout and kill-switch
 */

export type FeatureFlagStatus = 'enabled' | 'disabled' | 'degraded';

export interface FeatureFlag {
  id: string;
  name: string;
  description: string;
  status: FeatureFlagStatus;
  enabledPercentage: number; // 0-100 for gradual rollout
  killSwitch: boolean; // true = force disabled regardless of status
  killSwitchReason?: string | null;
  metadata?: Record<string, unknown>;
  updatedAt: Date;
  updatedBy?: string;
}

// Known feature flags for type safety
export type KnownFeatureFlag =
  | 'voice_realtime' // Real-time voice API
  | 'voice_realtime_15' // Real-time voice API (1.5 stack rollout)
  | 'voice_realtime_2' // Real-time voice API (2.0 preview — ADR 0165)
  | 'voice_realtime_21' // Real-time voice API (2.1 — ADR 0169, Cedar voice + noise robustness)
  | 'voice_realtime_whisper_transcription' // gpt-4o-transcribe (EU DataZone) as input.transcription.model (ADR 0165)
  | 'voice_eu_speech_transcription' // Azure AI Speech (EU) live captions instead of realtime transcription (phase 1, OFF)
  | 'voice_realtime_translate' // gpt-realtime-translate S2S (degraded: Azure endpoint pending — ADR 0165)
  | 'rag_enabled' // RAG retrieval
  | 'flashcards' // FSRS flashcards
  | 'mindmap' // Mind map generation
  | 'quiz' // Quiz generation
  | 'pomodoro' // Pomodoro timer
  | 'gamification' // XP and achievements
  | 'parent_dashboard' // Parent/professor portal
  | 'pdf_export' // PDF generation
  | 'ambient_audio' // Background audio
  | 'voice_ga_protocol' // Switch from preview to GA realtime API
  | 'voice_full_prompt' // Use full system prompt instead of truncated
  | 'voice_transcript_safety' // Enable transcript safety checking
  | 'voice_calling_overlay' // New calling overlay UI
  | 'tts_audio_15' // Text-to-speech GPT-Audio 1.5 rollout
  | 'chat_unified_view' // Unified conversation view across character types
  | 'consent_unified_model'; // Unified consent storage model

export interface FeatureFlagUpdate {
  status?: FeatureFlagStatus;
  enabledPercentage?: number;
  killSwitch?: boolean;
  killSwitchReason?: string | null;
  metadata?: Record<string, unknown>;
  updatedBy?: string;
}

export interface FeatureFlagCheckResult {
  enabled: boolean;
  reason: 'enabled' | 'disabled' | 'kill_switch' | 'percentage_rollout' | 'degraded';
  flag: FeatureFlag;
}

// Degradation config for graceful fallbacks
export interface DegradationConfig {
  featureId: KnownFeatureFlag;
  fallbackBehavior: 'disable' | 'cache' | 'static' | 'simplified';
  fallbackValue?: unknown;
  healthCheckEndpoint?: string;
  recoveryTimeMs?: number;
}
