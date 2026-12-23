/**
 * Brevo Email API smoke test script
 * Usage: node testEmail.js your-email@gmail.com
 */
import dotenv from 'dotenv';
dotenv.config();

import { sendMailSafe } from './src/config/mailer.js';

const recipient = process.argv[2];
if (!recipient || !recipient.includes('@')) {
  console.error('Usage: node testEmail.js recipient@example.com');
  process.exit(1);
}

const result = await sendMailSafe({
  to: recipient,
  subject: 'Grand Royal — Brevo Transactional Email Test',
  html: `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #C5A46D;padding:24px;background:#FBF9F4;">
      <h2 style="color:#102820;margin-top:0;">Grand Royal Concierge</h2>
      <p style="color:#1A2420;">Your Brevo HTTP API transactional email integration is working over port 443.</p>
      <p style="color:#5D6661;font-size:12px;">Sent at: ${new Date().toISOString()}</p>
    </div>
  `,
  text: `Grand Royal — Brevo HTTP API test succeeded at ${new Date().toISOString()}.`,
  category: 'TEST_EMAIL',
});

console.log('Result:', result);
process.exit(result.sent ? 0 : 1);
