// @vitest-environment node
import path from 'node:path';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(__dirname, '../..');
const eslint = new ESLint({ cwd: repoRoot });

async function activeRules(file: string): Promise<Record<string, unknown>> {
  const config = await eslint.calculateConfigForFile(file);
  return (config?.rules ?? {}) as Record<string, unknown>;
}

const isOn = (setting: unknown): boolean => {
  const level = Array.isArray(setting) ? setting[0] : setting;
  return level === 'error' || level === 'warn' || level === 1 || level === 2;
};

// A path move (the app once lived in src/, now apps/web/src) must not silently switch rules off.
describe('eslint config reaches the app files', () => {
  const cases: Array<[string, string[]]> = [
    [
      'apps/web/src/lib/auth/session-auth.ts',
      [
        'local-rules/enforce-module-boundaries',
        'local-rules/require-eventsource-cleanup',
        'local-rules/no-prisma-race-condition',
        'local-rules/no-direct-embedding',
        'local-rules/no-direct-ai-provider',
        'local-rules/no-todo-without-issue',
        'local-rules/require-native-bridge',
        'no-console',
      ],
    ],
    [
      'apps/web/src/components/ui/button.tsx',
      [
        'jsx-a11y/alt-text',
        'local-rules/enforce-module-boundaries',
        'local-rules/require-eventsource-cleanup',
        'local-rules/no-direct-localstorage',
      ],
    ],
    ['apps/web/e2e/a11y-data-testid.spec.ts', ['local-rules/require-e2e-fixtures']],
    [
      'apps/web/src/lib/api/middlewares/__tests__/middlewares.test.ts',
      ['local-rules/enforce-module-boundaries'],
    ],
  ];

  it.each(cases)('%s has its rules active', async (file, rules) => {
    const active = await activeRules(file);
    const off = rules.filter((rule) => !isOn(active[rule]));
    expect(off).toEqual([]);
  });
});
