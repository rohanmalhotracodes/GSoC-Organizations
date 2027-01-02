const { hasTriageLabel, needsTriage } = require('./issue-triage.cjs');

async function run({ github, context }) {
  const { issue, comment } = context.payload;
  if (issue.pull_request || comment.user.type === 'Bot') return;
  const contributor = comment.user.login;
  const command = comment.body.trim().toLowerCase();
  if (command !== '/claim' && command !== '/unclaim') return;

  const params = { ...context.repo, issue_number: issue.number };
  const { issues } = github.rest;
  const reply = (body) => issues.createComment({ ...params, body });
  const { data: currentIssue } = await issues.get(params);

  if (command === '/unclaim') {
    if (!currentIssue.assignees.some(({ login }) => login === contributor)) {
      await reply(`@${contributor}, this issue is not assigned to you.`);
      return;
    }
    const { data: updated } = await issues.removeAssignees({
      ...params,
      assignees: [contributor],
    });
    if (updated.assignees.length === 0) {
      try {
        await issues.removeLabel({ ...params, name: 'in progress' });
      } catch (error) {
        if (error.status !== 404) throw error;
      }
    }
    await reply(
      `✅ @${contributor} released this issue for another contributor.`,
    );
    return;
  }

  if (currentIssue.state !== 'open') {
    await reply(`@${contributor}, closed issues cannot be claimed.`);
    return;
  }

  const waiting = `@${contributor}, please wait for a maintainer to remove the \`needs triage\` label before claiming this issue.`;
  if (await needsTriage(github, params, currentIssue)) {
    await reply(waiting);
    return;
  }

  if (currentIssue.assignees.some(({ login }) => login === contributor)) {
    await reply(`@${contributor}, this issue is already assigned to you.`);
    return;
  }
  if (currentIssue.assignees.length > 0) {
    await reply(`Sorry @${contributor}, this issue is already assigned.`);
    return;
  }

  // Use the account ID so the exception follows @bhushan4work across renames.
  const maxActiveClaims = comment.user.id === 210417517 ? 5 : 2;
  const assignedItems = await github.paginate(issues.listForRepo, {
    ...context.repo,
    state: 'open',
    assignee: contributor,
    per_page: 100,
  });
  const activeClaims = assignedItems.filter(
    ({ pull_request: pullRequest }) => !pullRequest,
  );

  if (activeClaims.length >= maxActiveClaims) {
    const claimedIssues = activeClaims
      .map(({ number }) => `#${number}`)
      .join(', ');
    await reply(
      `@${contributor}, you already have the maximum of ${maxActiveClaims} active issue assignments (${claimedIssues}). Finish or \`/unclaim\` one before claiming another.`,
    );
    return;
  }

  const assignmentFailed = `@${contributor}, GitHub could not assign this issue automatically. A maintainer will need to assign it manually.`;
  let assignedIssue;
  try {
    const { data } = await issues.addAssignees({
      ...params,
      assignees: [contributor],
    });
    assignedIssue = data;
  } catch (error) {
    if (error.status !== 422) throw error;
    await reply(assignmentFailed);
    return;
  }
  if (!assignedIssue.assignees.some(({ login }) => login === contributor)) {
    await reply(assignmentFailed);
    return;
  }

  // The label may have been applied while GitHub was processing the claim.
  if (hasTriageLabel(assignedIssue)) {
    await issues.removeAssignees({ ...params, assignees: [contributor] });
    await reply(waiting);
    return;
  }

  await issues.addLabels({ ...params, labels: ['in progress'] });
  const newClaimCount = activeClaims.length + 1;
  await reply(
    `✅ Assigned to @${contributor}. You now have ${newClaimCount} of ${maxActiveClaims} allowed active issue assignments. Please keep the issue updated and use \`/unclaim\` if you can no longer work on it.`,
  );
}

module.exports = { run };
