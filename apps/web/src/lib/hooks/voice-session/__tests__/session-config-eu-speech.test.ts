/**
 * When EU Speech owns the student's transcription, the realtime session must not
 * also transcribe (no duplicate captions, no GlobalStandard/EU model dependency).
 * When Speech failed, realtime transcription is back in the session config.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useSendSessionConfig } from '../session-config';
import { useSettingsStore } from '@/lib/stores';
import type { Maestro } from '@/types';

const euActive = vi.hoisted(() => ({ value: false }));
const flagState: Record<string, boolean> = { voice_ga_protocol: true };

vi.mock('@/lib/voice/eu-speech/eu-speech-session', () => ({
  isEuSpeechTranscriptionActive: () => euActive.value,
}));
vi.mock('@/lib/logger/client', () => ({
  clientLogger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));
vi.mock('@/lib/accessibility', () => ({
  useAccessibilityStore: {
    getState: () => ({ activeProfile: null, settings: { adaptiveVadEnabled: false } }),
  },
}));
vi.mock('@/lib/feature-flags/client', () => ({
  isFeatureEnabled: (flag: string) => ({ enabled: flagState[flag] ?? false }),
}));
vi.mock('../memory-utils', () => ({
  fetchConversationMemory: vi.fn(() => Promise.resolve([])),
  buildMemoryContext: vi.fn(() => ''),
}));
vi.mock('../voice-prompt-builder', () => ({ buildVoicePrompt: vi.fn(() => 'test prompt') }));
vi.mock('@/lib/safety', () => ({ injectSafetyGuardrails: vi.fn((prompt) => prompt) }));
vi.mock('@/lib/voice', () => ({ VOICE_TOOLS: [], TOOL_USAGE_INSTRUCTIONS: 'test instructions' }));

interface Update {
  type: string;
  session: {
    audio?: { input: Record<string, unknown> };
    input_audio_transcription?: unknown;
    turn_detection?: unknown;
  };
}

const maestro = {
  id: 'm',
  name: 'M',
  displayName: 'M',
  subject: 'mathematics',
  avatar: '/a.png',
  color: '#000',
  voice: 'alloy',
  systemPrompt: 'p',
  voiceInstructions: 'v',
} as Maestro;

describe('session config with EU Speech transcription', () => {
  let sent: Update[];

  beforeEach(() => {
    sent = [];
    euActive.value = false;
    flagState.voice_ga_protocol = true;
    useSettingsStore.setState({
      appearance: { language: 'it', theme: 'system', accentColor: 'blue' },
    });
    const dataChannel = {
      readyState: 'open',
      send: vi.fn((data: string) => sent.push(JSON.parse(data) as Update)),
    } as unknown as RTCDataChannel;
    global.fetch = vi.fn(() =>
      Promise.resolve({ ok: true, json: async () => ({ instruction: '' }) } as Response),
    ) as typeof fetch;
    renderCfg = async () => {
      const { result } = renderHook(() =>
        useSendSessionConfig(
          { current: maestro },
          vi.fn(),
          vi.fn(),
          vi.fn(),
          { onStateChange: vi.fn() },
          { current: dataChannel },
          { current: null },
          { current: false },
        ),
      );
      await result.current();
      return sent.find((m) => m.type === 'session.update') as Update;
    };
  });

  let renderCfg: () => Promise<Update>;

  it('GA: omits transcription but keeps turn detection while Speech owns transcription', async () => {
    euActive.value = true;
    const input = (await renderCfg()).session.audio!.input;
    expect('transcription' in input).toBe(false);
    expect(input.turn_detection).toBeDefined();
  });

  it('preview: omits input_audio_transcription while Speech owns transcription', async () => {
    euActive.value = true;
    flagState.voice_ga_protocol = false;
    const session = (await renderCfg()).session;
    expect('input_audio_transcription' in session).toBe(false);
    expect(session.turn_detection).toBeDefined();
  });

  it('keeps realtime transcription when Speech is off or has failed', async () => {
    euActive.value = false;
    expect((await renderCfg()).session.audio!.input.transcription).toBeDefined();
  });
});
