const LABEL = 'needs triage';
const NOTICE = '<!-- gsoc-organizations-issue-triage -->';

function hasTriageLabel(issue) {
  return issue.labels.some(({ name }) => name === LABEL);
}

async function isMaintainer(github, { owner, repo }, user) {
  if (!user || user.type === 'Bot' || user.login.endsWith('[bot]'))
    return false;
  if (user.login.toLowerCase() === owner.toLowerCase()) return true;
  try {
    const { data } = await github.rest.repos.getCollaboratorPermissionLevel({
      owner,
      repo,
      username: user.login,
    });
    return ['write', 'maintain', 'admin'].includes(data.permission);
  } catch (error) {
    if (error.status === 404) return false;
    throw error;
  }
}

async function needsTriage(github, params, issue) {
  if (hasTriageLabel(issue)) return true;

  // A claim can arrive before the opening workflow adds the label, or
  // immediately after a non-maintainer removes it. Check the actual review.
  const events = await github.paginate(github.rest.issues.listEvents, {
    ...params,
    per_page: 100,
  });
  const lastChange = events.findLast(
    (event) =>
      event.label?.name === LABEL &&
      ['labeled', 'unlabeled'].includes(event.event),
  );
  if (!lastChange) {
    return (
      issue.user.type !== 'Bot' &&
      !(await isMaintainer(github, params, issue.user))
    );
  }
  return (
    lastChange.event !== 'unlabeled' ||
    !(await isMaintainer(github, params, lastChange.actor))
  );
}

async function run({ github, context }) {
  const { action, issue: original, sender } = context.payload;
  if (original.pull_request) return;
  if (action === 'opened' && original.user.type === 'Bot') return;
  if (
    action === 'unlabeled' &&
    (await isMaintainer(github, context.repo, sender))
  ) {
    return;
  }

  const params = { ...context.repo, issue_number: original.number };
  const { issues } = github.rest;
  const { data: issue } = await issues.get(params);
  if (!(await needsTriage(github, params, issue))) return;

  if (!hasTriageLabel(issue)) {
    await issues.addLabels({ ...params, labels: [LABEL] });
  }
  if (issue.assignees.length) {
    await issues.removeAssignees({
      ...params,
      assignees: issue.assignees.map(({ login }) => login),
    });
    if (issue.labels.some(({ name }) => name === 'in progress')) {
      await issues.removeLabel({ ...params, name: 'in progress' });
    }
  }

  if (action !== 'opened') return;
  if (
    hasTriageLabel(issue) &&
    (await isMaintainer(github, params, issue.user))
  ) {
    return;
  }
  const comments = await github.paginate(issues.listComments, {
    ...params,
    per_page: 100,
  });
  if (
    comments.some(
      ({ user, body }) =>
        user?.login === 'github-actions[bot]' && body?.includes(NOTICE),
    )
  )
    return;

  await issues.createComment({
    ...params,
    body: `${NOTICE}\nThanks for opening this issue! A maintainer will review it and remove the \`needs triage\` label when it’s ready. Please wait until then to comment \`/claim\` or start work.`,
  });
}

module.exports = { run, hasTriageLabel, needsTriage };
