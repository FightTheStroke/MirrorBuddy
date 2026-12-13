// @vitest-environment node
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const {
  recordDeployment,
  closeReminderIssues,
  runBestEffort,
} = require('../ci/github-bookkeeping.cjs');

const context = { repo: { owner: 'o', repo: 'r' }, sha: 'abcdef1234567' };
const opts = {
  environment: 'Staging',
  environmentUrl: 'https://x.example',
  description: 'd',
  statusDescription: 's',
  sleep: async () => {},
};
const httpError = (status: number) => Object.assign(new Error(`HTTP ${status}`), { status });

function fakeGithub(overrides: Record<string, unknown> = {}) {
  const createDeployment = vi.fn().mockResolvedValue({ data: { id: 1 } });
  const listDeployments = vi.fn().mockResolvedValue({ data: [] });
  const createDeploymentStatus = vi.fn().mockResolvedValue({ data: {} });
  const core = { warning: vi.fn(), info: vi.fn() };
  const github = {
    rest: { repos: { createDeployment, listDeployments, createDeploymentStatus }, issues: {} },
    ...overrides,
  };
  return { github, core, createDeployment, listDeployments, createDeploymentStatus };
}

describe('recordDeployment', () => {
  it('records and marks success on the happy path', async () => {
    const f = fakeGithub();
    await recordDeployment({ github: f.github, context, core: f.core }, opts);
    expect(f.createDeployment).toHaveBeenCalledTimes(1);
    expect(f.createDeploymentStatus).toHaveBeenCalledWith(
      expect.objectContaining({
        deployment_id: 1,
        state: 'success',
        environment_url: 'https://x.example',
      }),
    );
    expect(f.core.warning).not.toHaveBeenCalled();
  });

  it('retries a 500 then succeeds with a single record', async () => {
    const f = fakeGithub();
    f.createDeployment.mockRejectedValueOnce(httpError(500));
    f.listDeployments.mockResolvedValue({ data: [] });
    await recordDeployment({ github: f.github, context, core: f.core }, opts);
    expect(f.createDeployment).toHaveBeenCalledTimes(2);
    expect(f.createDeploymentStatus).toHaveBeenCalledTimes(1);
    expect(f.core.warning).not.toHaveBeenCalled();
  });

  it('reuses the existing record when a 500 hid a successful create', async () => {
    const f = fakeGithub();
    f.createDeployment.mockRejectedValue(httpError(500));
    f.listDeployments.mockResolvedValueOnce({ data: [] }).mockResolvedValue({ data: [{ id: 42 }] });
    await recordDeployment({ github: f.github, context, core: f.core }, opts);
    expect(f.createDeployment).toHaveBeenCalledTimes(1);
    expect(f.listDeployments).toHaveBeenCalledWith(
      expect.objectContaining({ sha: context.sha, environment: 'Staging' }),
    );
    expect(f.createDeploymentStatus).toHaveBeenCalledWith(
      expect.objectContaining({ deployment_id: 42 }),
    );
  });

  it('warns without throwing on a persistent 500', async () => {
    const f = fakeGithub();
    f.createDeployment.mockRejectedValue(httpError(500));
    await expect(
      recordDeployment({ github: f.github, context, core: f.core }, opts),
    ).resolves.toBeUndefined();
    expect(f.createDeploymentStatus).not.toHaveBeenCalled();
    expect(f.core.warning).toHaveBeenCalledWith(expect.stringContaining('500'));
  });

  it.each([403, 422])('does not retry %i and only warns', async (status) => {
    const f = fakeGithub();
    f.createDeployment.mockRejectedValue(httpError(status));
    await expect(
      recordDeployment({ github: f.github, context, core: f.core }, opts),
    ).resolves.toBeUndefined();
    expect(f.createDeployment).toHaveBeenCalledTimes(1);
    expect(f.core.warning).toHaveBeenCalledWith(expect.stringContaining(String(status)));
  });

  it('warns when the status call keeps failing', async () => {
    const f = fakeGithub();
    f.createDeploymentStatus.mockRejectedValue(httpError(502));
    await recordDeployment({ github: f.github, context, core: f.core }, opts);
    expect(f.core.warning).toHaveBeenCalledWith(expect.stringContaining('502'));
  });
});

describe('closeReminderIssues', () => {
  it('closes and comments on open reminder issues', async () => {
    const f = fakeGithub();
    const issues = {
      listForRepo: vi.fn().mockResolvedValue({ data: [{ number: 7 }] }),
      update: vi.fn().mockResolvedValue({}),
      createComment: vi.fn().mockResolvedValue({}),
    };
    await closeReminderIssues(
      { github: { rest: { issues } }, context, core: f.core },
      { comment: 'ok', sleep: async () => {} },
    );
    expect(issues.update).toHaveBeenCalledWith(
      expect.objectContaining({ issue_number: 7, state: 'closed' }),
    );
    expect(issues.createComment).toHaveBeenCalledWith(expect.objectContaining({ body: 'ok' }));
  });

  it('warns instead of throwing when the API keeps failing', async () => {
    const f = fakeGithub();
    const issues = { listForRepo: vi.fn().mockRejectedValue(httpError(500)) };
    await expect(
      closeReminderIssues(
        { github: { rest: { issues } }, context, core: f.core },
        { comment: 'ok', sleep: async () => {} },
      ),
    ).resolves.toBeUndefined();
    expect(f.core.warning).toHaveBeenCalledWith(expect.stringContaining('500'));
  });
});

describe('runBestEffort', () => {
  it('turns a failing task into a warning', async () => {
    const core = { warning: vi.fn() };
    await runBestEffort(
      core,
      'reminder',
      async () => {
        throw httpError(500);
      },
      { sleep: async () => {} },
    );
    expect(core.warning).toHaveBeenCalledWith(expect.stringContaining('reminder'));
  });
});

describe('deploy workflows', () => {
  const read = (f: string) =>
    readFileSync(resolve(__dirname, '../../.github/workflows', f), 'utf8');
  it.each(['ci.yml', 'promote-to-production.yml'])(
    '%s keeps deployment records and reminder cleanup out of the failure path',
    (file) => {
      const text = read(file);
      expect(text).toContain('scripts/ci/github-bookkeeping.cjs');
      expect(text).not.toContain('github.rest.repos.createDeployment(');
      expect(text).not.toMatch(/github\.rest\.issues\.listForRepo\([^)]*staging-pending/s);
    },
  );
});
