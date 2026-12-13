// @vitest-environment node
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const repository = resolve(import.meta.dirname, '../..');
const library = join(repository, 'scripts/lib/heavy-lock.sh');
let sandbox: string;
let lockDir: string;

function lockEnv(extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  return {
    ...process.env,
    CI: '',
    MB_HEAVY_LOCK_HELD: '',
    MB_HEAVY_LOCK_DIR: lockDir,
    MB_HEAVY_POLL_SECONDS: '0.1',
    MB_HEAVY_LOAD_CMD: 'echo 0',
    ...extra,
  };
}

function holder(label: string, body: string) {
  return `set -euo pipefail\nsource "${library}"\nacquire_heavy_lock "${label}"\n${body}\n`;
}

function runSync(script: string, extra: Record<string, string> = {}) {
  return spawnSync('bash', ['-c', script], {
    cwd: sandbox,
    env: lockEnv(extra),
    encoding: 'utf8',
    timeout: 15_000,
  });
}

function writeOwner(pid: number, label: string) {
  mkdirSync(lockDir);
  writeFileSync(
    join(lockDir, 'owner'),
    `pid=${pid}\nlabel=${label}\nworktree=/elsewhere\nsince=${Math.floor(Date.now() / 1000)}\n`,
  );
}

beforeEach(() => {
  sandbox = mkdtempSync(join(tmpdir(), 'heavy-lock-'));
  lockDir = join(sandbox, 'heavy.lock');
});

afterEach(() => rmSync(sandbox, { recursive: true, force: true }));

describe('heavy local work lock', () => {
  it('makes a second heavy check wait until the first releases the machine lock', async () => {
    const firstDone = join(sandbox, 'first-done');
    const first = spawn(
      'bash',
      ['-c', holder('first-check', `echo acquired; sleep 1.2; touch "${firstDone}"`)],
      { cwd: sandbox, env: lockEnv() },
    );
    const firstStatus = new Promise<number | null>((done) => first.on('exit', done));
    await new Promise<void>((ready) =>
      first.stdout.on('data', (chunk: Buffer) => chunk.toString().includes('acquired') && ready()),
    );

    let output = '';
    let waitMessages = '';
    const second = spawn(
      'bash',
      ['-c', holder('second-check', `test -e "${firstDone}" && echo acquired-after-first`)],
      { cwd: sandbox, env: lockEnv() },
    );
    second.stdout.on('data', (chunk: Buffer) => (output += chunk.toString()));
    second.stderr.on('data', (chunk: Buffer) => (waitMessages += chunk.toString()));
    const secondStatus = await new Promise<number | null>((done) => second.on('exit', done));

    expect(await firstStatus).toBe(0);
    expect(secondStatus).toBe(0);
    expect(output).toContain('acquired-after-first');
    expect(waitMessages).toContain("'first-check'");
    expect(waitMessages).toContain('one at a time across worktrees and sessions');
    expect(existsSync(lockDir)).toBe(false);
  });

  it('recovers the lock of a holder that no longer exists', () => {
    const gone = spawnSync('bash', ['-c', 'echo $$'], { encoding: 'utf8' }).stdout.trim();
    writeOwner(Number(gone), 'crashed-check');

    const result = runSync(holder('next-check', 'echo acquired'), { MB_HEAVY_LOCK_TIMEOUT: '2' });

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('acquired');
    expect(result.stderr).toContain(`Previous holder PID ${gone} is gone`);
  });

  it('leaves alone a lock that a live holder took after the dead one was seen', () => {
    const gone = spawnSync('bash', ['-c', 'echo $$'], { encoding: 'utf8' }).stdout.trim();
    const live = spawn('sleep', ['10']);
    try {
      writeOwner(live.pid ?? 0, 'new-holder');
      const recover = `source "${library}"; _HEAVY_LOCK_DIR="${lockDir}"; _heavy_recover ${gone}; echo "rc=$?"`;
      const result = runSync(recover);

      expect(result.stdout).toMatch(/^rc=0$/m);
      expect(readFileSync(join(lockDir, 'owner'), 'utf8')).toContain('label=new-holder');
      expect(existsSync(`${lockDir}.recover`)).toBe(false);
    } finally {
      live.kill();
    }
  });

  it('lets only one waiter recover a dead holder at a time', () => {
    const gone = spawnSync('bash', ['-c', 'echo $$'], { encoding: 'utf8' }).stdout.trim();
    writeOwner(Number(gone), 'crashed-check');
    mkdirSync(`${lockDir}.recover`);
    const recover = `source "${library}"; _HEAVY_LOCK_DIR="${lockDir}"; _heavy_recover ${gone} || echo "rc=$?"`;

    const result = runSync(recover);

    expect(result.stdout).toMatch(/^rc=1$/m);
    expect(readFileSync(join(lockDir, 'owner'), 'utf8')).toContain('label=crashed-check');
  });

  it('gives up after the timeout and names the live holder', () => {
    const live = spawn('sleep', ['10']);
    try {
      writeOwner(live.pid ?? 0, 'pre-push');
      const result = runSync(holder('pre-commit', 'echo acquired'), { MB_HEAVY_LOCK_TIMEOUT: '1' });

      expect(result.status).not.toBe(0);
      expect(result.stdout).not.toContain('acquired');
      expect(result.stderr).toContain("ERROR: still held after 1s by 'pre-push'");
      expect(readFileSync(join(lockDir, 'owner'), 'utf8')).toContain('label=pre-push');
    } finally {
      live.kill();
    }
  });

  it('waits while the machine is overloaded, then starts', () => {
    const counter = join(sandbox, 'load-calls');
    const result = runSync(holder('pre-commit', 'echo acquired'), {
      MB_HEAVY_MAX_LOAD: '4',
      MB_HEAVY_LOAD_CMD: `n=$(cat "${counter}" 2>/dev/null || echo 0); echo $((n + 1)) > "${counter}"; if [ "$n" -lt 2 ]; then echo 99.5; else echo 1.2; fi`,
    });

    expect(result.status).toBe(0);
    expect(result.stderr).toContain('Machine overloaded (load 99.5 > 4)');
    expect(result.stderr).not.toContain('WARNING');
    expect(readFileSync(counter, 'utf8').trim()).toBe('3');
  });

  it('starts anyway, with a warning, when the machine stays overloaded past the bounded wait', () => {
    const result = runSync(holder('pre-commit', 'echo acquired'), {
      MB_HEAVY_MAX_LOAD: '4',
      MB_HEAVY_LOAD_CMD: 'echo 99',
      MB_HEAVY_LOAD_WAIT: '1',
    });

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('acquired');
    expect(result.stderr).toContain('WARNING: machine still overloaded (load 99 > 4) after 1s');
  });

  it.each([
    ['in CI', { CI: 'true' }],
    ['inside a holder', { MB_HEAVY_LOCK_HELD: '1' }],
  ])('does nothing %s', (_name, extra) => {
    const result = runSync(holder('nested', `test ! -e "${lockDir}" && echo free`), extra);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('free');
  });

  it('is taken by every heavy local entry point before its first check', () => {
    const entries: Array<[string, string]> = [
      ['.husky/pre-commit', './scripts/secrets-scan.sh'],
      ['.husky/pre-push', 'npm run i18n:check'],
      ['scripts/ci-summary.sh', 'case "$MODE" in'],
    ];
    for (const [file, firstCheck] of entries) {
      const source = readFileSync(join(repository, file), 'utf8');
      const acquired = source.indexOf('acquire_heavy_lock');
      expect(source, file).toContain('lib/heavy-lock.sh');
      expect(acquired, file).toBeGreaterThan(-1);
      expect(acquired, file).toBeLessThan(source.indexOf(firstCheck));
    }
  });
});
