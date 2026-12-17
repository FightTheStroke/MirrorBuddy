import { describe, it, expect } from 'vitest';
import { getDeploymentForModel } from '../../ai/providers/deployment-mapping';
import {
  AZURE_REGION,
  findDeployment,
  isAzureAccountReadable,
  listDeployments,
  readAccountLocation,
} from './azure-cli';

// Needs an `az login` that can read mirrorbuddy-aoai-swc; the CI job
// .github/workflows/azure-deployment-checks.yml provides it and fails if this skips.
const describeAzure = isAzureAccountReadable() ? describe : describe.skip;

describeAzure('Azure production account and text deployments (ADR 0183) — needs Azure credentials', () => {
  it('account is in swedencentral', () => {
    expect(readAccountLocation()).toBe(AZURE_REGION);
  });

  it('text deployment mb-gpt-61-sol serves gpt-6.1-sol on the EU data zone', () => {
    const d = findDeployment('mb-gpt-61-sol');
    expect(d?.properties?.model?.name).toBe('gpt-6.1-sol');
    expect(d?.sku?.name).toBe('DataZoneStandard');
  });

  it('every deployment the app config resolves to exists', () => {
    const existing = new Set(listDeployments().map((d) => d.name));
    const referenced = [
      getDeploymentForModel('gpt-6.1-sol'),
      getDeploymentForModel('gpt-realtime-2.1'),
      getDeploymentForModel('gpt-4o-transcribe'),
      'text-embedding-3-small',
      'gpt-5-nano',
    ];
    const missing = referenced.filter((name) => !existing.has(name));
    expect(missing).toEqual([]);
  });
});
