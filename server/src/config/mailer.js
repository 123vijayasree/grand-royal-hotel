import { env, isBrevoConfigured } from './env.js';

const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';

/**
 * Sends transactional email via Brevo HTTP API (port 443).
 * Never logs or returns email body contents (such as plaintext PINs).
 * Returns { sent: true } ONLY on HTTP 2xx success from Brevo.
 */
export async function sendMailSafe({ to, subject, html, text, category = 'GENERAL' }) {
  if (!isBrevoConfigured()) {
    const note =
      'Email not sent: BREVO_API_KEY or BREVO_SENDER_EMAIL is missing in server environment.';
    console.error(`[Mailer] ${category} FAILED to ${to}: ${note}`);
    return {
      sent: false,
      mode: 'BREVO_NOT_CONFIGURED',
      note,
      sentAt: null,
    };
  }

  try {
    const response = await fetch(BREVO_ENDPOINT, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': env.BREVO_API_KEY,
      },
      body: JSON.stringify({
        sender: {
          name: env.BREVO_SENDER_NAME,
          email: env.BREVO_SENDER_EMAIL,
        },
        to: [{ email: to }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      const reason = `Brevo API error (${response.status}): ${errBody.slice(0, 240) || response.statusText}`;
      console.error(`[Mailer] ${category} FAILED to ${to}: ${reason}`);
      return {
        sent: false,
        mode: 'BREVO_ERROR',
        note: reason,
        sentAt: null,
      };
    }

    const data = await response.json().catch(() => ({}));
    console.log(
      `[Mailer] Sent ${category} email to ${to} via Brevo (messageId: ${data.messageId || 'ok'})`
    );
    return {
      sent: true,
      mode: 'BREVO',
      note: `Delivered via Brevo API${data.messageId ? ` (${data.messageId})` : ''}`,
      sentAt: new Date(),
    };
  } catch (err) {
    const reason = `Brevo request failed: ${err.message}`;
    console.error(`[Mailer] ${category} FAILED to ${to}: ${reason}`);
    return {
      sent: false,
      mode: 'BREVO_ERROR',
      note: reason,
      sentAt: null,
    };
  }
}
