const MAX_BODY_BYTES = 32 * 1024;
const SEND_ERROR =
  'We could not confirm your submission. Please try again later.';

function reply(status, message) {
  return Response.json(
    { success: status === 200, message },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

async function readBody(request) {
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let body = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new Error('Request too large');
    }
    body += decoder.decode(value, { stream: true });
  }
  return JSON.parse(body + decoder.decode());
}

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  }
  const url = new URL(request.url);
  if (request.headers.get('Origin') !== url.origin) {
    return reply(403, 'Please submit the form from the contact page.');
  }
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) {
    return reply(415, 'Invalid submission format.');
  }

  const {
    CONTACT_EMAIL_ACCOUNT_ID: accountId,
    CONTACT_EMAIL_API_TOKEN: apiToken,
    CONTACT_EMAIL_FROM: from,
    CONTACT_EMAIL_TO: to,
    CONTACT_TURNSTILE_SECRET_KEY: turnstileSecret,
  } = env;
  if (!accountId || !apiToken || !from || !to || !turnstileSecret) {
    return reply(503, 'The contact form is temporarily unavailable.');
  }

  let fields;
  try {
    fields = await readBody(request);
  } catch {
    return reply(400, 'Invalid submission.');
  }
  const name = typeof fields?.name === 'string' ? fields.name.trim() : '';
  const email = typeof fields?.email === 'string' ? fields.email.trim() : '';
  const message =
    typeof fields?.message === 'string' ? fields.message.trim() : '';
  const token = fields?.['cf-turnstile-response'];

  if (
    name.length > 100 ||
    email.length > 254 ||
    !/^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\]+$/.test(email) ||
    message.length < 10 ||
    message.length > 4000
  ) {
    return reply(
      400,
      'Please enter a valid email address and message (10–4000 characters).',
    );
  }
  if (typeof token !== 'string' || !token || token.length > 2048) {
    return reply(403, 'Please complete verification and try again.');
  }

  try {
    const verification = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        body: new URLSearchParams({ secret: turnstileSecret, response: token }),
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!verification.ok) return reply(503, SEND_ERROR);
    const challenge = await verification.json();
    if (
      !challenge.success ||
      challenge.hostname !== url.hostname ||
      challenge.action !== 'contact'
    ) {
      return reply(403, 'Verification expired or failed. Please try again.');
    }

    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/email/sending/send`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to,
          reply_to: email,
          subject: 'GSoC Organizations contact form',
          text: `Name: ${name || '(not provided)'}\nEmail: ${email}\n\n${message}`,
        }),
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!response.ok) return reply(502, SEND_ERROR);
    const { success, result } = await response.json();
    if (
      !success ||
      !(result?.delivered?.includes(to) || result?.queued?.includes(to))
    ) {
      return reply(502, SEND_ERROR);
    }
    return reply(200, 'Thanks, your message was submitted.');
  } catch {
    return reply(502, SEND_ERROR);
  }
}
