import { execFileSync } from 'child_process';

// Production AI resource (ADR 0183): FightTheStroke tenant, read-only `az` calls only.
export const AZURE_SUBSCRIPTION = '906ca84a-6733-4eb0-904e-c7a2fd67ef72';
export const AZURE_RESOURCE_GROUP = 'rg-mirrorbuddy-ai';
export const AZURE_ACCOUNT = 'mirrorbuddy-aoai-swc';
export const AZURE_REGION = 'swedencentral';

export interface AzureDeployment {
  name: string;
  sku?: { name?: string };
  properties?: { model?: { name?: string } };
}

function az(args: string[]): string {
  return execFileSync(
    'az',
    [
      'cognitiveservices',
      ...args,
      '--name',
      AZURE_ACCOUNT,
      '--resource-group',
      AZURE_RESOURCE_GROUP,
      '--subscription',
      AZURE_SUBSCRIPTION,
      '--output',
      'json',
    ],
    { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 60_000 },
  );
}

/** True only when the logged-in identity can read the production account. */
export function isAzureAccountReadable(): boolean {
  try {
    az(['account', 'show']);
    return true;
  } catch {
    return false;
  }
}

export function readAccountLocation(): string {
  const account = JSON.parse(az(['account', 'show'])) as { location?: string };
  return (account.location ?? '').toLowerCase();
}

export function listDeployments(): AzureDeployment[] {
  return JSON.parse(az(['account', 'deployment', 'list'])) as AzureDeployment[];
}

export function findDeployment(name: string): AzureDeployment | undefined {
  return listDeployments().find((d) => d.name === name);
}
