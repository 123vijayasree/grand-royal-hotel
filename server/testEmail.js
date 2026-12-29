/**
 * Email transport & delivery test script
 * Usage: node testEmail.js your-email@gmail.com
 */
import 'dotenv/config';
import { sendMailSafe, verifyEmailTransport } from './src/config/mailer.js';

const recipient = process.argv[2];
if (!recipient || !recipient.includes('@')) {
  console.error('Usage: node testEmail.js recipient@example.com');
  process.exit(1);
}

console.log('--- Verifying email transport ---');
const verifyResult = await verifyEmailTransport();
console.log('Verify result:', verifyResult);

console.log(`--- Sending test email to ${recipient} ---`);
const result = await sendMailSafe({
  to: recipient,
  subject: 'Grand Royal — Email Delivery Test',
  html: `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #C5A46D;padding:24px;background:#FBF9F4;">
      <h2 style="color:#102820;margin-top:0;">Grand Royal Concierge</h2>
      <p style="color:#1A2420;">Your Grand Royal email configuration is working.</p>
      <p style="color:#5D6661;font-size:12px;">Sent at: ${new Date().toISOString()}</p>
    </div>
  `,
  text: `Grand Royal email test succeeded at ${new Date().toISOString()}.`,
  category: 'TEST_EMAIL',
});

console.log('Send result:', result);
process.exit(result.sent ? 0 : 1);
