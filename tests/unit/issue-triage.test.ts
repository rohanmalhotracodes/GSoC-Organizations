import { createRequire } from 'node:module';
import { describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const { run: triage } = require('../../.github/scripts/issue-triage.cjs');
const { run: claim } = require('../../.github/scripts/issue-claim.cjs');

const contributor = { login: 'contributor', type: 'User', id: 123 };
const owner = { login: 'owner', type: 'User', id: 1 };
const label = { name: 'needs triage' };
const bot = { login: 'github-actions[bot]', type: 'Bot' };

function fixture(author = contributor) {
  const issue = {
    number: 17,
    state: 'open',
    user: author,
    labels: [] as { name: string }[],
    assignees: [] as (typeof contributor)[],
  };
  const events: {
    event: string;
    actor: typeof contributor;
    label: typeof label;
  }[] = [];
  const comments: { user: typeof bot; body: string }[] = [];
  const issues = {
    get: vi.fn(async () => ({ data: issue })),
    listEvents: vi.fn(),
    listComments: vi.fn(),
    listForRepo: vi.fn(),
    addLabels: vi.fn(async ({ labels }: { labels: string[] }) => {
      issue.labels.push(...labels.map((name) => ({ name })));
    }),
    removeLabel: vi.fn(),
    addAssignees: vi.fn(async () => {
      issue.assignees = [contributor];
      return { data: issue };
    }),
    removeAssignees: vi.fn(async () => {
      issue.assignees = [];
      return { data: issue };
    }),
    createComment: vi.fn(async ({ body }: { body: string }) => {
      comments.push({ user: bot, body });
    }),
  };
  const github = {
    rest: {
      issues,
      repos: {
        getCollaboratorPermissionLevel: vi.fn(async () => ({
          data: { permission: 'none' },
        })),
      },
    },
    paginate: vi.fn(async (method) => {
      if (method === issues.listEvents) return events;
      if (method === issues.listComments) return comments;
      return [];
    }),
  };
  const repo = { owner: 'owner', repo: 'repository' };
  const onIssue = (action = 'opened', sender = author) =>
    triage({ github, context: { repo, payload: { issue, action, sender } } });
  const onComment = (body = '/claim') =>
    claim({
      github,
      context: {
        repo,
        payload: { issue, comment: { body, user: contributor } },
      },
    });
  return { issue, issues, github, events, comments, onIssue, onComment };
}

describe('issue triage', () => {
  it('labels a new issue, clears its initial assignments and posts one notice on retries', async () => {
    const f = fixture();
    f.issue.assignees = [contributor, owner];
    await f.onIssue();
    await f.onIssue();
    expect(f.issue.labels).toEqual([label]);
    expect(f.issues.removeAssignees).toHaveBeenCalledWith(
      expect.objectContaining({ assignees: ['contributor', 'owner'] }),
    );
    expect(f.comments).toHaveLength(1);
    expect(f.comments[0].body).toContain('needs triage');
    expect(f.comments[0].body).toContain('maintainer');
  });

  it('blocks claims before the opening workflow starts and while the label is present', async () => {
    const f = fixture();
    await f.onComment();
    await f.onIssue();
    await f.onComment();
    expect(f.issues.addAssignees).not.toHaveBeenCalled();
    expect(f.comments[0].body).toContain('needs triage');
    expect(f.comments.at(-1)?.body).toContain('needs triage');
  });

  it('restores a label removed by a non-maintainer and blocks claims during the gap', async () => {
    const f = fixture();
    f.events.push({ event: 'unlabeled', actor: contributor, label });
    await f.onComment();
    await f.onIssue('unlabeled');
    expect(f.issues.addAssignees).not.toHaveBeenCalled();
    expect(f.issue.labels).toEqual([label]);
  });

  it('allows a claim after a maintainer removes the label, even if the opening event runs late', async () => {
    const f = fixture();
    f.events.push(
      { event: 'labeled', actor: contributor, label },
      { event: 'unlabeled', actor: owner, label },
    );
    await f.onIssue('unlabeled', owner);
    await f.onIssue();
    expect(f.issues.addAssignees).not.toHaveBeenCalled();
    await f.onComment();
    expect(f.issue.assignees).toEqual([contributor]);
    expect(f.issue.labels).toEqual([{ name: 'in progress' }]);
  });

  it('keeps owner and maintainer issues available, and skips bot openings', async () => {
    const f = fixture(owner);
    await f.onIssue();
    await f.onComment();
    expect(f.issue.assignees).toEqual([contributor]);

    const maintainer = fixture();
    maintainer.github.rest.repos.getCollaboratorPermissionLevel.mockResolvedValue(
      {
        data: { permission: 'write' },
      },
    );
    await maintainer.onIssue();
    expect(maintainer.issue.labels).toEqual([]);
    expect(maintainer.comments).toEqual([]);

    const automated = fixture({ ...bot, id: 5 });
    await automated.onIssue();
    expect(automated.issues.addLabels).not.toHaveBeenCalled();
  });

  it('clears manual assignments during review and leaves other labels intact', async () => {
    const f = fixture();
    f.issue.labels = [label, { name: 'bug' }];
    f.issue.assignees = [contributor];
    await f.onIssue('assigned');
    expect(f.issue.assignees).toEqual([]);
    expect(f.issues.removeLabel).not.toHaveBeenCalled();
    expect(f.comments).toEqual([]);
  });

  it('rolls back a claim if review starts during assignment', async () => {
    const f = fixture(owner);
    f.issues.addAssignees.mockImplementation(async () => {
      f.issue.labels = [label];
      f.issue.assignees = [contributor];
      return { data: f.issue };
    });
    await f.onComment();
    expect(f.issue.assignees).toEqual([]);
    expect(f.issues.addLabels).not.toHaveBeenCalled();
    expect(f.comments[0].body).toContain('needs triage');
  });

  it('still lets an assignee release a pending issue', async () => {
    const f = fixture();
    f.issue.labels = [label];
    f.issue.assignees = [contributor];
    await f.onComment('/unclaim');
    expect(f.issue.assignees).toEqual([]);
    expect(f.issues.removeLabel).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'in progress' }),
    );
  });
});
