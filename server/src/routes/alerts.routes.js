import express from 'express';
import { z } from 'zod';
import prisma from '../config/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { sendMailSafe } from '../config/mailer.js';
import { env } from '../config/env.js';

const router = express.Router();

const sosSchema = z.object({
  bookingId: z.coerce.number().int().positive().optional().nullable(),
  category: z.enum(['MEDICAL', 'SECURITY', 'FIRE_SAFETY', 'URGENT_ASSISTANCE']).default('URGENT_ASSISTANCE'),
  message: z.string().min(5, 'Please briefly describe your emergency').max(500),
});

// POST /api/alerts/sos - Guest emergency SOS button
router.post('/sos', authenticate, validateBody(sosSchema), async (req, res, next) => {
  try {
    const { bookingId, category, message } = req.validated;
    let roomInfo = null;
    let bookingCode = null;
    let roomId = null;

    if (bookingId) {
      const booking = await prisma.booking.findUnique({
        where: { id: bookingId },
        include: { room: true },
      });
      if (booking && booking.userId === req.user.id) {
        roomInfo = `Room ${booking.room.roomNumber}`;
        roomId = booking.roomId;
        bookingCode = booking.bookingCode;
      }
    }

    const title = `SOS ${category.replace(/_/g, ' ')}${roomInfo ? ` — ${roomInfo}` : ''}`;
    const fullMsg = `Guest ${req.user.name} (${req.user.customerId}${bookingCode ? ` · ${bookingCode}` : ''}) triggered an emergency alert: "${message.trim()}"`;

    const notification = await prisma.notification.create({
      data: {
        recipientRole: 'ALL_STAFF',
        type: 'SOS_ALERT',
        severity: 'CRITICAL',
        title,
        message: fullMsg,
        bookingId: bookingId || null,
        roomId,
      },
    });

    await sendMailSafe({
      to: env.ADMIN_ALERT_EMAIL,
      subject: `[CRITICAL SOS] ${title}`,
      html: `<h2 style="color:#991B1B">${title}</h2><p>${fullMsg}</p>`,
      text: `${title}: ${fullMsg}`,
      category: 'SOS_ALERT',
    });

    res.status(201).json({
      message: 'Emergency SOS alert dispatched immediately to our Security & Front Desk teams.',
      notification,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/alerts/active - Live polling for Admin & Receptionist
router.get(
  '/active',
  authenticate,
  authorize('ADMIN', 'RECEPTIONIST'),
  async (_req, res, next) => {
    try {
      const alerts = await prisma.notification.findMany({
        where: { severity: 'CRITICAL', resolvedAt: null },
        include: {
          room: { select: { roomNumber: true } },
          booking: { select: { bookingCode: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      });
      res.json({ alerts, count: alerts.length });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
