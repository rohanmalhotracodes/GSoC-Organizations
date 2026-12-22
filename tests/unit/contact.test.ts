import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequest } from '../../functions/api/contact.js';

const origin = 'https://gsocorganizations.xyz';
const env = {
  CONTACT_EMAIL_ACCOUNT_ID: 'test-account',
  CONTACT_EMAIL_API_TOKEN: 'test-token',
  CONTACT_EMAIL_FROM: 'contact@mail.example.com',
  CONTACT_EMAIL_TO: 'maintainer@example.com',
  CONTACT_TURNSTILE_SECRET_KEY: 'test-secret',
};
const fields = {
  name: 'Contributor',
  email: 'contributor@example.com',
  message: 'I have a question about the directory.',
  'cf-turnstile-response': 'test-response',
};

function submission(body = fields, requestOrigin = origin) {
  return new Request(origin + '/api/contact', {
    method: 'POST',
    headers: { Origin: requestOrigin, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function verifiedChallenge() {
  return Response.json({
    success: true,
    hostname: 'gsocorganizations.xyz',
    action: 'contact',
  });
}

afterEach(() => vi.unstubAllGlobals());

describe('contact form endpoint', () => {
  it.each(['delivered', 'queued'])('confirms a %s email', async (status) => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(verifiedChallenge())
      .mockResolvedValueOnce(
        Response.json({
          success: true,
          result: { [status]: [env.CONTACT_EMAIL_TO] },
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const response = await onRequest({ request: submission(), env });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ success: true });
    const [url, options] = fetchMock.mock.calls[1];
    expect(url).toContain('/email/sending/send');
    expect(JSON.parse(options.body)).toMatchObject({
      from: env.CONTACT_EMAIL_FROM,
      to: env.CONTACT_EMAIL_TO,
      reply_to: fields.email,
      text: expect.stringContaining(fields.message),
    });
  });

  it('rejects cross-origin, invalid and missing challenge submissions before contacting Cloudflare', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    expect(
      (
        await onRequest({
          request: submission(fields, 'https://other.example'),
          env,
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await onRequest({
          request: submission({ ...fields, email: 'invalid' }),
          env,
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await onRequest({
          request: submission({ ...fields, 'cf-turnstile-response': '' }),
          env,
        })
      ).status,
    ).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('never sends email when the challenge hostname or action is wrong', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      Response.json({
        success: true,
        hostname: 'other.example',
        action: 'contact',
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    expect((await onRequest({ request: submission(), env })).status).toBe(403);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('reports a failed email instead of confirming success', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(verifiedChallenge())
      .mockResolvedValueOnce(
        Response.json({
          success: true,
          result: {
            delivered: [],
            queued: [],
            permanent_bounces: [env.CONTACT_EMAIL_TO],
          },
        }),
      );
    vi.stubGlobal('fetch', fetchMock);
    const response = await onRequest({ request: submission(), env });
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ success: false });
  });

  it('reports missing configuration without contacting Cloudflare', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    expect((await onRequest({ request: submission(), env: {} })).status).toBe(
      503,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
