import { sendMailSafe } from '../config/mailer.js';
import { env } from '../config/env.js';
import { formatCurrency } from '../utils/helpers.js';

function luxuryLayout({ eyebrow, title, bodyHtml }) {
  return `
  <!doctype html>
  <html>
    <body style="margin:0;padding:0;background:#FBF9F4;font-family:'Poppins',Arial,sans-serif;color:#1A2420;">
      <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#FFFFFF;border:1px solid #E8DFCF;">
              <tr>
                <td style="background:#102820;padding:28px 36px;text-align:center;border-bottom:2px solid #C5A46D;">
                  <div style="font-size:11px;letter-spacing:4px;color:#C5A46D;text-transform:uppercase;">${eyebrow}</div>
                  <div style="font-size:26px;font-weight:500;letter-spacing:3px;color:#FFFFFF;margin-top:6px;">GRAND ROYAL</div>
                  <div style="width:48px;height:1px;background:#C5A46D;margin:10px auto 0;"></div>
                </td>
              </tr>
              <tr>
                <td style="padding:36px;">
                  <h2 style="margin:0 0 16px;font-size:20px;font-weight:500;color:#102820;">${title}</h2>
                  ${bodyHtml}
                </td>
              </tr>
              <tr>
                <td style="background:#F4EFE4;padding:20px 36px;text-align:center;font-size:12px;color:#5D6661;border-top:1px solid #E8DFCF;">
                  Grand Royal Hotel &amp; Resort · 1 Royal Sovereign Boulevard<br/>
                  24/7 Concierge: +1 (800) 555-0199 · concierge@grandroyal.com
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>`;
}

export async function sendSmartLockPinEmail({ user, booking, room, pin, isReset = false }) {
  const checkIn = new Date(booking.checkInDate).toISOString().slice(0, 10);
  const checkOut = new Date(booking.checkOutDate).toISOString().slice(0, 10);
  const subject = isReset
    ? `Grand Royal — Your New Smart Lock PIN (${booking.bookingCode})`
    : `Grand Royal — Booking Confirmed & Private Smart Lock PIN (${booking.bookingCode})`;

  const html = luxuryLayout({
    eyebrow: isReset ? 'Security Key Update' : 'Reservation Confirmed',
    title: isReset ? 'Your New Digital Room Key' : `Welcome to Grand Royal, ${user.name}`,
    bodyHtml: `
      <p style="font-size:14px;line-height:1.7;color:#3E4742;">
        ${
          isReset
            ? 'Our concierge security team has issued a new private 6-digit Smart Digital Lock PIN for your stay. Your previous PIN has been permanently revoked.'
            : 'Thank you for choosing Grand Royal. Your reservation is confirmed and your private Smart Digital Lock PIN has been generated exclusively for your stay.'
        }
      </p>
      <table width="100%" cellpadding="10" cellspacing="0" style="background:#FBF9F4;border:1px solid #E8DFCF;margin:20px 0;font-size:13px;">
        <tr><td style="color:#5D6661;">Customer ID</td><td align="right" style="font-weight:600;color:#102820;">${user.customerId}</td></tr>
        <tr><td style="color:#5D6661;">Booking ID</td><td align="right" style="font-weight:600;color:#102820;">${booking.bookingCode}</td></tr>
        <tr><td style="color:#5D6661;">Suite / Room</td><td align="right" style="font-weight:600;color:#102820;">Room ${room.roomNumber} — ${room.name}</td></tr>
        <tr><td style="color:#5D6661;">Check-In</td><td align="right" style="font-weight:500;">${checkIn} (from 2:00 PM)</td></tr>
        <tr><td style="color:#5D6661;">Check-Out</td><td align="right" style="font-weight:500;">${checkOut} (by 12:00 PM)</td></tr>
        <tr><td style="color:#5D6661;">Total Paid</td><td align="right" style="font-weight:600;color:#102820;">${formatCurrency(booking.totalAmount)}</td></tr>
      </table>
      <div style="background:#102820;border:1px solid #C5A46D;padding:22px;text-align:center;margin:24px 0;">
        <div style="font-size:11px;letter-spacing:3px;color:#C5A46D;text-transform:uppercase;">Confidential Smart Door PIN</div>
        <div style="font-size:32px;letter-spacing:10px;font-weight:600;color:#FFFFFF;margin-top:8px;">${pin}</div>
        <div style="font-size:11px;color:#D8BE8F;margin-top:10px;">
          Do not share this PIN. For your protection, we never store or display this PIN on any screen.
        </div>
      </div>
      <p style="font-size:13px;line-height:1.7;color:#5D6661;">
        <strong>Important Security Notice:</strong> Your PIN activates only after check-in verification by our Reception or Admin team, and expires automatically upon check-out. Three consecutive incorrect attempts will lock the door and alert our security desk.
      </p>
      <div style="text-align:center;margin:22px 0 4px;">
        <a href="${env.CLIENT_URL}/my-bookings" style="display:inline-block;background:#102820;color:#C5A46D;text-decoration:none;padding:12px 24px;font-size:12px;letter-spacing:2px;text-transform:uppercase;border:1px solid #C5A46D;">
          View My Bookings
        </a>
      </div>
    `,
  });

  const text = `Grand Royal — Booking ${booking.bookingCode}\nCustomer ID: ${user.customerId}\nRoom: ${room.roomNumber} (${room.name})\nCheck-In: ${checkIn}\nCheck-Out: ${checkOut}\nYour private Smart Lock PIN: ${pin}\nView reservation: ${env.CLIENT_URL}/my-bookings\nThis PIN activates only after check-in verification and expires at check-out.`;

  return sendMailSafe({
    to: user.email,
    subject,
    html,
    text,
    category: isReset ? 'SMART_LOCK_PIN_RESET' : 'SMART_LOCK_PIN',
  });
}

export async function sendEmergencyLockoutEmail({ booking, room, user }) {
  const html = luxuryLayout({
    eyebrow: 'CRITICAL SECURITY ALERT',
    title: `Door Locked Out — Room ${room.roomNumber}`,
    bodyHtml: `
      <p style="font-size:14px;line-height:1.7;color:#7F1D1D;">
        <strong>3 consecutive failed PIN attempts</strong> were detected on the Smart Digital Lock for <strong>Room ${room.roomNumber}</strong> (${room.name}). The door has been placed into emergency lockout mode.
      </p>
      <table width="100%" cellpadding="8" cellspacing="0" style="background:#FEF2F2;border:1px solid #FECACA;margin:16px 0;font-size:13px;">
        <tr><td>Booking ID</td><td align="right"><strong>${booking?.bookingCode || 'N/A'}</strong></td></tr>
        <tr><td>Guest</td><td align="right"><strong>${user?.name || 'Unknown'} (${user?.customerId || 'N/A'})</strong></td></tr>
        <tr><td>Timestamp</td><td align="right">${new Date().toISOString()}</td></tr>
      </table>
      <p style="font-size:13px;color:#3E4742;">
        Please review the Access Logs and Smart Digital Locks console in the Grand Royal Admin Dashboard to verify guest identity and unlock or reissue a new PIN.
      </p>
    `,
  });

  return sendMailSafe({
    to: env.ADMIN_ALERT_EMAIL,
    subject: `[EMERGENCY] Smart Lock Lockout — Room ${room.roomNumber} (${booking?.bookingCode || ''})`,
    html,
    text: `EMERGENCY: Room ${room.roomNumber} locked out after 3 failed PIN attempts. Booking: ${booking?.bookingCode || 'N/A'}.`,
    category: 'EMERGENCY_LOCKOUT',
  });
}

export async function sendPasswordResetEmail({ user, resetToken }) {
  const resetUrl = `${env.CLIENT_URL}/reset-password?token=${encodeURIComponent(resetToken)}&email=${encodeURIComponent(user.email)}`;
  const html = luxuryLayout({
    eyebrow: 'Account Security',
    title: 'Reset Your Grand Royal Password',
    bodyHtml: `
      <p style="font-size:14px;line-height:1.7;color:#3E4742;">
        We received a request to reset the password for <strong>${user.email}</strong>. Click the button below within 30 minutes to choose a new password.
      </p>
      <div style="text-align:center;margin:28px 0;">
        <a href="${resetUrl}" style="display:inline-block;background:#102820;color:#C5A46D;text-decoration:none;padding:14px 32px;font-size:13px;letter-spacing:2px;text-transform:uppercase;border:1px solid #C5A46D;">
          Reset Password
        </a>
      </div>
      <p style="font-size:12px;color:#5D6661;">
        If you did not request this, you may safely ignore this email. Your password will remain unchanged.
      </p>
    `,
  });

  return sendMailSafe({
    to: user.email,
    subject: 'Grand Royal — Password Reset Request',
    html,
    text: `Reset your Grand Royal password: ${resetUrl} (valid for 30 minutes).`,
    category: 'PASSWORD_RESET',
  });
}

export async function sendCancellationEmail({ user, booking, room, cancellation }) {
  const html = luxuryLayout({
    eyebrow: 'Reservation Update',
    title: `Booking Cancelled — ${booking.bookingCode}`,
    bodyHtml: `
      <p style="font-size:14px;line-height:1.7;color:#3E4742;">
        Your reservation for <strong>Room ${room.roomNumber} (${room.name})</strong> has been cancelled and its Smart Digital Lock PIN has been permanently revoked.
      </p>
      <table width="100%" cellpadding="8" cellspacing="0" style="background:#FBF9F4;border:1px solid #E8DFCF;margin:18px 0;font-size:13px;">
        <tr><td>Booking ID</td><td align="right"><strong>${booking.bookingCode}</strong></td></tr>
        <tr><td>Refund Percentage</td><td align="right">${cancellation.refundPercent}%</td></tr>
        <tr><td>Refund Amount</td><td align="right"><strong>${formatCurrency(cancellation.refundAmount)}</strong></td></tr>
        <tr><td>Status</td><td align="right">${cancellation.status}</td></tr>
      </table>
    `,
  });

  return sendMailSafe({
    to: user.email,
    subject: `Grand Royal — Booking Cancelled (${booking.bookingCode})`,
    html,
    text: `Your Grand Royal booking ${booking.bookingCode} has been cancelled. Refund amount: ${formatCurrency(cancellation.refundAmount)} (${cancellation.refundPercent}%).`,
    category: 'CANCELLATION',
  });
}

export async function sendContactReplyEmail({ inquiry }) {
  const html = luxuryLayout({
    eyebrow: 'Concierge Received',
    title: 'Thank You for Contacting Grand Royal',
    bodyHtml: `
      <p style="font-size:14px;line-height:1.7;color:#3E4742;">
        Dear ${inquiry.name}, our concierge team has received your inquiry regarding <strong>"${inquiry.subject}"</strong> and will respond personally shortly.
      </p>
      <p style="font-size:13px;color:#5D6661;background:#FBF9F4;border-left:2px solid #C5A46D;padding:12px 16px;">
        ${inquiry.message}
      </p>
    `,
  });

  return sendMailSafe({
    to: inquiry.email,
    subject: `Grand Royal Concierge — We received your message`,
    html,
    text: `Thank you ${inquiry.name}, we received your inquiry: ${inquiry.subject}.`,
    category: 'CONTACT_ACK',
  });
}
