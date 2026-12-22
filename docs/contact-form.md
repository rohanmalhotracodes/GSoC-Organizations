# Contact form setup

The contact page submits to the Cloudflare Pages Function at `/api/contact`.
The function verifies Turnstile and sends a plaintext email through Cloudflare
Email Sending. The submitter's address is used as the reply-to address.

1. In Cloudflare Email Service, enable Email Sending on
   `mail.gsocorganizations.xyz` and add and verify the receiving inbox under
   [Destination addresses](https://developers.cloudflare.com/email-service/configuration/destination-addresses/).
   Sending to verified addresses is free.
2. Create an account-scoped API token with Email Sending edit permission.
   Create a managed Turnstile widget for `gsocorganizations.xyz`.
3. Under Workers & Pages → gsoc-organizations → Settings → Variables and
   Secrets, configure the production environment:

   | Variable                       | Value                                |
   | ------------------------------ | ------------------------------------ |
   | `CONTACT_EMAIL_ACCOUNT_ID`     | Cloudflare account ID                |
   | `CONTACT_EMAIL_FROM`           | `contact@mail.gsocorganizations.xyz` |
   | `CONTACT_EMAIL_TO`             | Verified receiving inbox             |
   | `CONTACT_EMAIL_API_TOKEN`      | Email Sending API token (secret)     |
   | `CONTACT_TURNSTILE_SECRET_KEY` | Turnstile secret key (secret)        |

4. Add the widget's public site key to the GitHub Actions production environment
   variable `CONTACT_TURNSTILE_SITE_KEY`. The production workflow passes it to
   Astro as `PUBLIC_CONTACT_TURNSTILE_SITE_KEY`.
5. Deploy the production workflow. Submit a test message on the live contact page
   and confirm it arrives in the receiving inbox.

The public key can be set in the ignored `.env.local` file as
`PUBLIC_CONTACT_TURNSTILE_SITE_KEY` for local frontend development.
The API token, receiving address, and Turnstile secret are server-side settings.
