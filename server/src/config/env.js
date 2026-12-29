import dotenv from 'dotenv';
dotenv.config();

const clean = (val) =>
  String(val || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();

const cleanSecret = (val) => clean(val).replace(/\s+/g, '');
const normalizeUrl = (url) => clean(url).replace(/\/+$/, '');

const smtpUser = clean(process.env.EMAIL_USER || process.env.SMTP_USER);
const smtpPass = cleanSecret(process.env.EMAIL_PASS || process.env.SMTP_PASS);
const smtpHost =
  clean(process.env.SMTP_HOST) || (smtpUser ? 'smtp.gmail.com' : '');
const smtpPort = Number(clean(process.env.SMTP_PORT)) || 465;
const smtpSecure =
  process.env.SMTP_SECURE !== undefined && String(process.env.SMTP_SECURE).trim() !== ''
    ? clean(process.env.SMTP_SECURE).toLowerCase() === 'true'
    : smtpPort === 465;

export const env = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: clean(process.env.NODE_ENV) || 'development',
  FRONTEND_URL: normalizeUrl(process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173'),
  CLIENT_URL: normalizeUrl(process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173'),
  JWT_SECRET: clean(process.env.JWT_SECRET) || 'grand_royal_fallback_secret_change_me',
  JWT_EXPIRES_IN: clean(process.env.JWT_EXPIRES_IN) || '7d',
  SMTP_HOST: smtpHost,
  SMTP_PORT: smtpPort,
  SMTP_SECURE: smtpSecure,
  EMAIL_USER: smtpUser,
  EMAIL_PASS: smtpPass,
  SMTP_FROM:
    clean(process.env.SMTP_FROM) ||
    (smtpUser ? `Grand Royal Concierge <${smtpUser}>` : 'Grand Royal Concierge <concierge@grandroyal.com>'),
  BREVO_API_KEY: clean(process.env.BREVO_API_KEY),
  BREVO_SENDER_EMAIL: clean(process.env.BREVO_SENDER_EMAIL),
  BREVO_SENDER_NAME: clean(process.env.BREVO_SENDER_NAME) || 'Grand Royal Concierge',
  ADMIN_ALERT_EMAIL: clean(process.env.ADMIN_ALERT_EMAIL) || smtpUser || 'admin@grandroyal.com',
};

export const isSmtpConfigured = () => Boolean(env.SMTP_HOST && env.EMAIL_USER && env.EMAIL_PASS);
export const isBrevoConfigured = () => Boolean(env.BREVO_API_KEY && env.BREVO_SENDER_EMAIL);
