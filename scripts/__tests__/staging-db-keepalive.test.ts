// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const repository = resolve(import.meta.dirname, '../..');
const roots: string[] = [];
const databaseUrl =
  'postgresql://postgres.preview:synthetic-password@localhost:6543/postgres?pgbouncer=true&sslmode=require';

function run(failedAttempts = 0, token = 'synthetic-token') {
  const root = mkdtempSync(join(tmpdir(), 'mb-staging-keepalive-'));
  roots.push(root);
  const bin = join(root, 'bin');
  mkdirSync(bin);
  const calls = join(root, 'queries.jsonl');
  const executable = (name: string, code: string) =>
    writeFileSync(join(bin, name), `#!${process.execPath}\n${code}`, { mode: 0o755 });
  executable(
    'curl',
    `const url = process.argv.at(-1);
process.stdout.write(JSON.stringify(url.includes('/env/env_preview?')
  ? { value: ${JSON.stringify(databaseUrl)} }
  : { envs: [{ id: 'env_preview', key: 'DATABASE_URL', target: ['preview'] }] }));`,
  );
  executable(
    'psql',
    `const fs = require('node:fs');
const file = ${JSON.stringify(calls)};
fs.appendFileSync(file, JSON.stringify(process.argv.slice(2)) + '\\n');
const attempt = fs.readFileSync(file, 'utf8').trim().split('\\n').length;
if (attempt <= ${failedAttempts}) {
  console.error(${JSON.stringify(databaseUrl)}); process.exit(1);
}
console.log('synthetic-migration-id');`,
  );
  executable('sleep', '');
  const result = spawnSync('bash', [join(repository, 'scripts/staging-db-keepalive.sh')], {
    cwd: repository,
    encoding: 'utf8',
    timeout: 10_000,
    env: {
      ...process.env,
      PATH: `${bin}:${process.env.PATH}`,
      VERCEL_TOKEN: token,
      VERCEL_PROJECT_ID: 'prj_synthetic',
      VERCEL_ORG_ID: 'team_synthetic',
      GITHUB_ACTIONS: '',
    },
  });
  const queries: string[][] = existsSync(calls)
    ? readFileSync(calls, 'utf8')
        .trim()
        .split('\n')
        .map((line: string) => JSON.parse(line) as string[])
    : [];
  return { ...result, queries };
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('staging database keep-alive', () => {
  it('reads an application table and treats SQL errors as failures without exposing credentials', () => {
    const result = run();
    expect(result.status, result.stdout + result.stderr).toBe(0);
    expect(result.queries).toHaveLength(1);
    const args = result.queries[0];
    expect(args).toContain('ON_ERROR_STOP=1');
    expect(args.at(-1)).toMatch(/^SELECT .+ FROM "_prisma_migrations" LIMIT 1;?$/i);
    const url = new URL(args.find((arg) => arg.startsWith('postgresql://'))!);
    expect(url.searchParams.has('pgbouncer')).toBe(false);
    expect(url.searchParams.get('sslmode')).toBe('require');
    expect(result.stdout + result.stderr).not.toContain('synthetic-password');
  });

  it('retries a transient database failure and reports the successful attempt', () => {
    const result = run(1);
    expect(result.status).toBe(0);
    expect(result.queries).toHaveLength(2);
    expect(result.stdout).toContain('attempt 2');
    expect(result.stdout + result.stderr).not.toContain('synthetic-password');
  });

  it('fails after three unsuccessful reads without leaking database errors', () => {
    const result = run(3);
    expect(result.status).toBe(1);
    expect(result.queries).toHaveLength(3);
    expect(result.stdout).toContain('::error::');
    expect(result.stdout + result.stderr).not.toContain('synthetic-password');
  });

  it('rejects missing hosting credentials before querying the database', () => {
    const result = run(0, '');
    expect(result.status).toBe(2);
    expect(result.queries).toEqual([]);
    expect(result.stdout).toContain('VERCEL_TOKEN is not set');
  });
});
