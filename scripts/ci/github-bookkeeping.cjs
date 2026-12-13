'use strict';
// Best-effort GitHub API bookkeeping for deploy workflows (deployment records,
// reminder-issue housekeeping). A GitHub API outage must never fail or block
// the production path, so every failure here becomes a warning.

const RETRY_DELAYS_MS = [1000, 3000, 8000];

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function isTransient(error) {
  const status = error && error.status;
  if (status === undefined || status === null) return true; // network error
  return status >= 500 || status === 429;
}

function describeError(error) {
  const status = error && error.status;
  return status ? `HTTP ${status}` : 'network error';
}

async function withRetry(task, { sleep = defaultSleep, onRetry } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await task();
    } catch (error) {
      if (!isTransient(error) || attempt >= RETRY_DELAYS_MS.length) throw error;
      if (onRetry) await onRetry(error, attempt);
      await sleep(RETRY_DELAYS_MS[attempt]);
    }
  }
}

async function runBestEffort(core, label, task, { sleep } = {}) {
  try {
    await withRetry(task, { sleep });
  } catch (error) {
    core.warning(`${label} skipped (${describeError(error)}); production path unaffected.`);
  }
}

async function findExistingDeployment(github, repoRef, sha, environment) {
  const { data } = await github.rest.repos.listDeployments({
    ...repoRef,
    sha,
    environment,
    per_page: 1,
  });
  return data && data.length > 0 ? data[0] : null;
}

async function recordDeployment(
  { github, context, core },
  { environment, environmentUrl, description, statusDescription, sleep },
) {
  const repoRef = { owner: context.repo.owner, repo: context.repo.repo };
  const label = `${environment} deployment record`;
  try {
    // A 5xx can hide a create that actually succeeded: reuse that record on retry.
    const deployment = await withRetry(
      async () => {
        const existing = await findExistingDeployment(
          github,
          repoRef,
          context.sha,
          environment,
        ).catch(() => null);
        if (existing) return existing;
        const { data } = await github.rest.repos.createDeployment({
          ...repoRef,
          ref: context.sha,
          environment,
          auto_merge: false,
          required_contexts: [],
          description,
        });
        return data;
      },
      { sleep },
    );
    await withRetry(
      () =>
        github.rest.repos.createDeploymentStatus({
          ...repoRef,
          deployment_id: deployment.id,
          state: 'success',
          environment_url: environmentUrl,
          description: statusDescription,
        }),
      { sleep },
    );
  } catch (error) {
    core.warning(`${label} skipped (${describeError(error)}); production path unaffected.`);
  }
}

async function closeReminderIssues({ github, context, core }, { comment, sleep }) {
  const label = 'staging-pending-promotion';
  const repoRef = { owner: context.repo.owner, repo: context.repo.repo };
  await runBestEffort(
    core,
    'Staging reminder issue cleanup',
    async () => {
      const open = await github.rest.issues.listForRepo({
        ...repoRef,
        labels: label,
        state: 'open',
      });
      for (const issue of open.data) {
        await github.rest.issues.update({
          ...repoRef,
          issue_number: issue.number,
          state: 'closed',
          state_reason: 'completed',
        });
        await github.rest.issues.createComment({
          ...repoRef,
          issue_number: issue.number,
          body: comment,
        });
      }
    },
    { sleep },
  );
}

module.exports = { recordDeployment, closeReminderIssues, runBestEffort, withRetry };
