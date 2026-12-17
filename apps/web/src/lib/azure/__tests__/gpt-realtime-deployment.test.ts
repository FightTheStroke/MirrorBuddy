import { describe, it, expect } from 'vitest';
import { findDeployment, isAzureAccountReadable } from './azure-cli';

// Needs an `az login` that can read mirrorbuddy-aoai-swc; the CI job
// .github/workflows/azure-deployment-checks.yml provides it and fails if this skips.
const describeAzure = isAzureAccountReadable() ? describe : describe.skip;

describeAzure('Azure production voice deployments (ADR 0183) — needs Azure credentials', () => {
  it('realtime deployment gpt-realtime-2.1 serves the same model on the EU data zone', () => {
    const d = findDeployment('gpt-realtime-2.1');
    expect(d?.properties?.model?.name).toBe('gpt-realtime-2.1');
    expect(d?.sku?.name).toBe('DataZoneStandard');
  });

  it('live transcription deployment gpt-4o-transcribe exists on the EU data zone', () => {
    const d = findDeployment('gpt-4o-transcribe');
    expect(d?.properties?.model?.name).toBe('gpt-4o-transcribe');
    expect(d?.sku?.name).toBe('DataZoneStandard');
  });

  it('whisper transcription deployment gpt-realtime-whisper exists', () => {
    const d = findDeployment('gpt-realtime-whisper');
    expect(d?.properties?.model?.name).toBe('gpt-realtime-whisper');
    expect(d?.sku?.name).toBe('GlobalStandard');
  });
});
