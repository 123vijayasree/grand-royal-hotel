import nodemailer from 'nodemailer';
import { env, isBrevoConfigured, isSmtpConfigured } from './env.js';

const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';
let cachedTransporter = null;

export function getTransporter() {
  if (!isSmtpConfigured()) return null;
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: env.EMAIL_USER,
        pass: env.EMAIL_PASS,
      },
    });
  }
  return cachedTransporter;
}

export async function verifyEmailTransport() {
  if (isSmtpConfigured()) {
    try {
      await getTransporter().verify();
      console.log(`✦ SMTP Login Verified (${env.SMTP_HOST} as ${env.EMAIL_USER})`);
      return { ok: true, provider: 'SMTP' };
    } catch (err) {
      console.error('✗ SMTP Verify FAILED:', {
        code: err.code || null,
        response: err.response || null,
        message: err.message,
      });
      return { ok: false, provider: 'SMTP', error: err };
    }
  }
  if (isBrevoConfigured()) {
    console.log(`✦ Brevo HTTP API Configured (${env.BREVO_SENDER_EMAIL})`);
    return { ok: true, provider: 'BREVO' };
  }
  console.warn(
    '✗ Email NOT configured: set EMAIL_USER & EMAIL_PASS (Gmail App Password) or BREVO_API_KEY in server/.env'
  );
  return { ok: false, provider: 'NONE' };
}

/**
 * Sends transactional email via Nodemailer SMTP (local/Gmail) or Brevo HTTP API (Render/prod).
 * Never logs or returns email body contents (such as plaintext PINs).
 */
export async function sendMailSafe({ to, subject, html, text, category = 'GENERAL' }) {
  if (isSmtpConfigured()) {
    try {
      const info = await getTransporter().sendMail({
        from: env.SMTP_FROM,
        to,
        subject,
        html,
        text,
      });
      console.log(`[Mailer] Sent ${category} email to ${to} via SMTP (messageId: ${info.messageId})`);
      return {
        sent: true,
        mode: 'SMTP',
        note: `Delivered via SMTP (${env.SMTP_HOST})`,
        sentAt: new Date(),
      };
    } catch (err) {
      console.error(`[Mailer] ${category} SMTP FAILED to ${to}:`, {
        code: err.code || null,
        response: err.response || null,
        message: err.message,
      });
      const detail = [err.code, err.response, err.message].filter(Boolean).join(' | ');
      return {
        sent: false,
        mode: 'SMTP_ERROR',
        note: detail || 'SMTP send failed',
        sentAt: null,
      };
    }
  }

  if (isBrevoConfigured()) {
    try {
      const response = await fetch(BREVO_ENDPOINT, {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          'api-key': env.BREVO_API_KEY,
        },
        body: JSON.stringify({
          sender: { name: env.BREVO_SENDER_NAME, email: env.BREVO_SENDER_EMAIL },
          to: [{ email: to }],
          subject,
          htmlContent: html,
          textContent: text,
        }),
      });
      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        const reason = `Brevo ${response.status}: ${errBody.slice(0, 240) || response.statusText}`;
        console.error(`[Mailer] ${category} Brevo FAILED to ${to}:`, reason);
        return { sent: false, mode: 'BREVO_ERROR', note: reason, sentAt: null };
      }
      const data = await response.json().catch(() => ({}));
      console.log(`[Mailer] Sent ${category} email to ${to} via Brevo (messageId: ${data.messageId || 'ok'})`);
      return {
        sent: true,
        mode: 'BREVO',
        note: `Delivered via Brevo API${data.messageId ? ` (${data.messageId})` : ''}`,
        sentAt: new Date(),
      };
    } catch (err) {
      console.error(`[Mailer] ${category} Brevo FAILED to ${to}:`, {
        code: err.code || null,
        response: err.response || null,
        message: err.message,
      });
      return { sent: false, mode: 'BREVO_ERROR', note: err.message, sentAt: null };
    }
  }

  const note =
    'Email not sent: EMAIL_USER / EMAIL_PASS (or BREVO_API_KEY) is not set in server/.env.';
  console.error(`[Mailer] ${category} FAILED to ${to}: ${note}`);
  return { sent: false, mode: 'NOT_CONFIGURED', note, sentAt: null };
}
