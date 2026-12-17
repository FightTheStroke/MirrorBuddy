/**
 * Vercel Env Sync Alignment Test
 *
 * Ensures that .env, pre-push-vercel.sh, and validate-pre-deploy.ts
 * all agree on which environment variables are required for production.
 *
 * If this test fails, you added a variable to .env without updating
 * the deployment validation scripts.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { criticalProductionEnv } from '../../../../../scripts/lib/production-env-policy';

// __dirname is apps/web/src/lib/__tests__ — repo root is 5 levels up.
const ROOT = resolve(__dirname, '../../../../..');
// CI has no local .env; .env.example is the tracked contract for the same variable names.
const HAS_ENV_FILE = existsSync(resolve(ROOT, '.env'));
const ENV_SOURCE = HAS_ENV_FILE ? '.env' : '.env.example';

/** Variables that are dev/test/iOS-only and should NOT be on Vercel */
const DEV_ONLY_VARS = new Set([
  'DEV_DATABASE_URL',
  'TEST_DATABASE_URL',
  'TEST_DIRECT_URL',
  // Local-only production smoke test credentials (never sync to Vercel)
  'PROD_TEST_USER_ID',
  'PROD_TEST_USER_EMAIL',
  'PROD_TEST_USER_USERNAME',
  'PROD_TEST_USER_PASSWORD',
  'PROD_TEST_USER_COOKIE_VALUE',
  'PROD_TEST_ADMIN_ID',
  'PROD_TEST_ADMIN_EMAIL',
  'PROD_TEST_ADMIN_USERNAME',
  'PROD_TEST_ADMIN_PASSWORD',
  'OLLAMA_URL',
  'OLLAMA_MODEL',
  'NODE_TLS_REJECT_UNAUTHORIZED',
  'VERCEL_TOKEN',
  'VERCEL_TEAM_ID',
  'APPLE_ID',
  'TEAM_ID',
  'ITC_TEAM_ID',
  'FASTLANE_USER',
  'MATCH_GIT_URL',
  'MATCH_PASSWORD',
  'POSTGRES_DATABASE',
  'POSTGRES_HOST',
  'POSTGRES_PASSWORD',
  'POSTGRES_USER',
  'SUPABASE_JWT_SECRET',
  'SUPABASE_PUBLISHABLE_KEY',
  'SUPABASE_SECRET_KEY',
  'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
]);

/** Variables that may be empty in .env but are still valid */
const ALLOW_EMPTY = new Set(['BRAVE_SEARCH_API_KEY']);

/**
 * Vars pre-push-vercel.sh deliberately skips — e.g. optional-by-design
 * realtime deployments (ADR 0169). Read from the script so the exclusion has
 * one owner instead of two lists that drift apart.
 */
function parseSkippedVars(): Set<string> {
  const content = readFileSync(resolve(ROOT, 'scripts/pre-push-vercel.sh'), 'utf-8');
  const match = content.match(/^SKIP_PATTERNS="([^"]*)"/m);
  return new Set(match ? match[1].split('|').filter(Boolean) : []);
}

function parseEnvVarNames(filePath: string): string[] {
  const content = readFileSync(resolve(ROOT, filePath), 'utf-8');
  return (
    content
      .split('\n')
      // Names containing digits (AZURE_OPENAI_GPT5_*) are real production vars;
      // a letters-only pattern silently hid them from every check below.
      .filter((line) => /^[A-Z][A-Z0-9_]*=/.test(line))
      .map((line) => line.split('=')[0])
      .filter((name) => !DEV_ONLY_VARS.has(name) && !parseSkippedVars().has(name))
  );
}

function parseRequiredVarsFromBash(filePath: string): string[] {
  const content = readFileSync(resolve(ROOT, filePath), 'utf-8');
  // Extract vars between REQUIRED_VARS=( and the closing ) on its own line.
  // Comments inside the block may contain parentheses, so the terminator must
  // be anchored to a line start, not to the first ")" encountered.
  const blockMatch = content.match(/REQUIRED_VARS=\(([\s\S]*?)\n\)/);
  if (!blockMatch) return [];
  const blockMatches = blockMatch[1].match(/"([A-Z][A-Z0-9_]*)"/g) || [];
  return blockMatches.map((m) => m.replace(/"/g, ''));
}

describe('Vercel environment variable alignment', () => {
  const envVars = parseEnvVarNames(ENV_SOURCE);
  const productionVars = envVars.filter((v) => !ALLOW_EMPTY.has(v));

  it('should have production vars in the env source', () => {
    expect(productionVars.length).toBeGreaterThan(30);
  });

  it('pre-push-vercel.sh REQUIRED_VARS and the env source should agree', () => {
    const requiredVars = new Set(parseRequiredVarsFromBash('scripts/pre-push-vercel.sh'));

    if (!HAS_ENV_FILE) {
      // .env.example also documents optional and feature-flagged vars, so only
      // the reverse direction holds: every required var must be documented there.
      const documented = new Set(envVars);
      const undocumented = [...requiredVars].filter((v) => !documented.has(v));
      expect(undocumented, 'REQUIRED_VARS entries missing from .env.example').toEqual([]);
      return;
    }

    const missing = productionVars.filter((v) => !requiredVars.has(v));

    if (missing.length > 0) {
      throw new Error(
        `pre-push-vercel.sh is missing ${missing.length} vars from .env:\n` +
          missing.map((v) => `  - ${v}`).join('\n') +
          '\n\nAdd them to REQUIRED_VARS in scripts/pre-push-vercel.sh',
      );
    }
  });

  it('validate-pre-deploy.ts critical+optional should cover all pre-push vars', () => {
    const content = readFileSync(resolve(ROOT, 'scripts/validate-pre-deploy.ts'), 'utf-8');

    // Parse both critical and optional lists
    const optionalBlock = content.match(/const optional = \[([\s\S]*?)\];/);

    const criticalNames = criticalProductionEnv.map(({ name }) => name);
    const optionalNames = optionalBlock
      ? (optionalBlock[1].match(/name:\s*["']([A-Z][A-Z0-9_]*)["']/g) || []).map((m) =>
          m.replace(/name:\s*["']|["']/g, ''),
        )
      : [];

    const allDeployVars = new Set([...criticalNames, ...optionalNames]);
    const requiredVars = parseRequiredVarsFromBash('scripts/pre-push-vercel.sh');

    const missing = requiredVars.filter((v) => !allDeployVars.has(v));

    if (missing.length > 0) {
      throw new Error(
        `validate-pre-deploy.ts is missing ${missing.length} vars from pre-push:\n` +
          missing.map((v) => `  - ${v}`).join('\n') +
          '\n\nAdd to critical[] or optional[] in scripts/validate-pre-deploy.ts',
      );
    }
  });

  it('fix-vercel-env-vars.sh SKIP_VARS should match DEV_ONLY_VARS', () => {
    const content = readFileSync(resolve(ROOT, 'scripts/fix-vercel-env-vars.sh'), 'utf-8');
    const blockMatch = content.match(/SKIP_VARS=\(([\s\S]*?)\)/);
    if (!blockMatch) {
      throw new Error('Could not find SKIP_VARS in fix-vercel-env-vars.sh');
    }
    const skipMatches = blockMatch[1].match(/"([A-Z_]+)"/g) || [];
    const skipVars = new Set(skipMatches.map((m) => m.replace(/"/g, '')));

    for (const devVar of DEV_ONLY_VARS) {
      expect(skipVars.has(devVar)).toBe(true);
    }

    for (const skipVar of skipVars) {
      expect(DEV_ONLY_VARS.has(skipVar)).toBe(true);
    }
  });
});
