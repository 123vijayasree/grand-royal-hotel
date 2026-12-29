import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { env, isBrevoConfigured, isSmtpConfigured } from './config/env.js';
import { verifyEmailTransport } from './config/mailer.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import roomsRoutes from './routes/rooms.routes.js';
import bookingsRoutes from './routes/bookings.routes.js';
import locksRoutes from './routes/locks.routes.js';
import feedbackRoutes from './routes/feedback.routes.js';
import contactRoutes from './routes/contact.routes.js';
import adminRoutes from './routes/admin.routes.js';
import receptionistRoutes from './routes/receptionist.routes.js';
import diningRoutes from './routes/dining.routes.js';
import invoicesRoutes from './routes/invoices.routes.js';
import alertsRoutes from './routes/alerts.routes.js';
import prisma from './config/db.js';

const app = express();

const allowedOrigins = new Set(
  [
    env.FRONTEND_URL,
    ...(env.NODE_ENV !== 'production' ? ['http://localhost:5173', 'http://127.0.0.1:5173'] : []),
  ].filter(Boolean)
);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server / curl / health checks with no Origin header
      if (!origin) return callback(null, true);
      const clean = origin.replace(/\/+$/, '');
      if (allowedOrigins.has(clean)) return callback(null, true);
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

const healthPayload = () => ({
  status: 'ok',
  brand: 'Grand Royal Hotel & Resort',
  emailProvider: isSmtpConfigured() ? 'smtp' : isBrevoConfigured() ? 'brevo-http-api' : 'unconfigured',
  emailConfigured: isSmtpConfigured() || isBrevoConfigured(),
  timestamp: new Date().toISOString(),
});

app.get('/health', (_req, res) => res.json(healthPayload()));
app.get('/api/health', (_req, res) => res.json(healthPayload()));

app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomsRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/locks', locksRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/receptionist', receptionistRoutes);
app.use('/api/dining', diningRoutes);
app.use('/api/invoices', invoicesRoutes);
app.use('/api/alerts', alertsRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use(errorHandler);

// Automatic job: mark CONFIRMED bookings as NO_SHOW 24h after check-in date,
// expire their Smart Digital Lock PIN, and recalculate room status.
async function processNoShows() {
  try {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const overdue = await prisma.booking.findMany({
      where: {
        status: 'CONFIRMED',
        checkInDate: { lt: cutoff },
      },
      select: { id: true, roomId: true, bookingCode: true },
    });
    if (overdue.length === 0) return;

    const affectedRoomIds = [...new Set(overdue.map((b) => b.roomId))];
    for (const b of overdue) {
      await prisma.$transaction([
        prisma.booking.update({ where: { id: b.id }, data: { status: 'NO_SHOW' } }),
        prisma.smartLock.updateMany({
          where: { bookingId: b.id },
          data: { status: 'EXPIRED', doorState: 'LOCKED' },
        }),
      ]);
      console.log(`[NoShowJob] Marked ${b.bookingCode} as NO_SHOW and expired its PIN.`);
    }

    for (const roomId of affectedRoomIds) {
      const room = await prisma.room.findUnique({ where: { id: roomId }, select: { status: true } });
      if (!room || room.status === 'MAINTENANCE') continue;
      const active = await prisma.booking.findMany({
        where: { roomId, status: { in: ['CONFIRMED', 'CHECKED_IN'] } },
        select: { status: true },
      });
      const nextStatus = active.some((a) => a.status === 'CHECKED_IN')
        ? 'OCCUPIED'
        : active.length > 0
        ? 'BOOKED'
        : 'AVAILABLE';
      await prisma.room.update({ where: { id: roomId }, data: { status: nextStatus } });
    }
  } catch (err) {
    console.error('[NoShowJob] Error:', err.message);
  }
}

app.listen(env.PORT, () => {
  console.log(`\n✦ Grand Royal API listening on port ${env.PORT} (${env.NODE_ENV})`);
  console.log(`✦ Allowed FRONTEND_URL: ${env.FRONTEND_URL}`);
  verifyEmailTransport();
  // Run once on startup and then every hour
  setTimeout(processNoShows, 5000);
  setInterval(processNoShows, 60 * 60 * 1000);
});
