import dotenv from 'dotenv';
dotenv.config();

const normalizeUrl = (url) => String(url || '').trim().replace(/\/+$/, '');

export const env = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  FRONTEND_URL: normalizeUrl(process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173'),
  CLIENT_URL: normalizeUrl(process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173'),
  JWT_SECRET: process.env.JWT_SECRET || 'grand_royal_fallback_secret_change_me',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  BREVO_API_KEY: (process.env.BREVO_API_KEY || '').trim(),
  BREVO_SENDER_EMAIL: (process.env.BREVO_SENDER_EMAIL || '').trim(),
  BREVO_SENDER_NAME: (process.env.BREVO_SENDER_NAME || 'Grand Royal Concierge').trim(),
  ADMIN_ALERT_EMAIL: (process.env.ADMIN_ALERT_EMAIL || 'admin@grandroyal.com').trim(),
};

export const isBrevoConfigured = () =>
  Boolean(env.BREVO_API_KEY && env.BREVO_SENDER_EMAIL);
