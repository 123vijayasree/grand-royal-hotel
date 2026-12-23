import express from 'express';
import { z } from 'zod';
import prisma from '../config/db.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createBookingAtomic } from '../services/booking.service.js';
import {
  createOrRegenerateSmartLock,
  revokeSmartLockForCancellation,
} from '../services/smartLock.service.js';
import { sendCancellationEmail } from '../services/email.service.js';
import {
  ACTIVE_BOOKING_STATUSES,
  calculateRefundPolicy,
  generateTransactionRef,
  serializeBooking,
} from '../utils/helpers.js';

const router = express.Router();

const createBookingSchema = z.object({
  roomId: z.coerce.number().int().positive(),
  checkIn: z.string().min(8, 'Check-in date is required'),
  checkOut: z.string().min(8, 'Check-out date is required'),
  guests: z.coerce.number().int().min(1).max(10),
  specialRequests: z.string().max(500).optional().or(z.literal('')),
});

const payBookingSchema = z.object({
  method: z.enum(['CARD', 'UPI', 'NET_BANKING']),
  cardNumber: z.string().optional(),
  cardHolder: z.string().optional(),
  expiry: z.string().optional(),
  cvv: z.string().optional(),
  upiId: z.string().optional(),
  bankName: z.string().optional(),
});

const cancelSchema = z.object({
  reason: z.string().min(5, 'Please provide a brief cancellation reason').max(400),
});

// POST /api/bookings - Create pending reservation (atomic overlap check)
router.post('/', authenticate, validateBody(createBookingSchema), async (req, res, next) => {
  try {
    const booking = await createBookingAtomic({
      user: req.user,
      ...req.validated,
    });
    res.status(201).json({
      message: 'Reservation held. Please complete payment to confirm and receive your Smart Lock PIN.',
      booking: serializeBooking(booking),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/bookings/my - Current customer's bookings
router.get('/my', authenticate, async (req, res, next) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: { userId: req.user.id },
      include: {
        room: true,
        user: true,
        payment: true,
        cancellation: true,
        smartLock: true,
        feedbacks: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ bookings: bookings.map(serializeBooking) });
  } catch (err) {
    next(err);
  }
});

// GET /api/bookings/:id
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'Invalid booking ID.' });
    }

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        room: true,
        user: true,
        verifiedBy: true,
        payment: true,
        cancellation: true,
        smartLock: true,
        feedbacks: true,
      },
    });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    if (req.user.role === 'CUSTOMER' && booking.userId !== req.user.id) {
      return res.status(403).json({ error: 'You do not have access to this reservation.' });
    }

    const refundPreview =
      booking.status === 'CONFIRMED' || booking.status === 'PENDING_PAYMENT'
        ? calculateRefundPolicy(booking.checkInDate, booking.totalAmount)
        : null;

    res.json({ booking: serializeBooking(booking), refundPreview });
  } catch (err) {
    next(err);
  }
});

// POST /api/bookings/:id/pay - Dummy payment gateway + Smart Lock PIN generation & email
router.post('/:id/pay', authenticate, validateBody(payBookingSchema), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { method, cardNumber, upiId, bankName } = req.validated;

    if (method === 'CARD') {
      const digits = String(cardNumber || '').replace(/\D/g, '');
      if (digits.length < 12 || digits.length > 19) {
        return res.status(400).json({ error: 'Please enter a valid 12–19 digit card number.' });
      }
    }
    if (method === 'UPI' && (!upiId || !upiId.includes('@'))) {
      return res.status(400).json({ error: 'Please enter a valid UPI ID (e.g., name@bank).' });
    }
    if (method === 'NET_BANKING' && !bankName) {
      return res.status(400).json({ error: 'Please select your bank.' });
    }

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { room: true, user: true, payment: true },
    });

    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (req.user.role === 'CUSTOMER' && booking.userId !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized payment attempt.' });
    }
    if (booking.status !== 'PENDING_PAYMENT') {
      return res.status(400).json({ error: `This booking is already ${booking.status}.` });
    }

    const digits = String(cardNumber || '').replace(/\D/g, '');
    const cardLast4 = method === 'CARD' ? digits.slice(-4) : null;

    const confirmed = await prisma.$transaction(async (tx) => {
      // Final double-booking safety check
      const conflict = await tx.booking.findFirst({
        where: {
          roomId: booking.roomId,
          id: { not: booking.id },
          status: { in: ACTIVE_BOOKING_STATUSES },
          AND: [
            { checkInDate: { lt: booking.checkOutDate } },
            { checkOutDate: { gt: booking.checkInDate } },
          ],
        },
      });
      if (conflict) {
        const err = new Error('This room is no longer available for your selected dates.');
        err.statusCode = 409;
        throw err;
      }

      await tx.payment.upsert({
        where: { bookingId: booking.id },
        update: {
          method,
          amount: booking.totalAmount,
          status: 'PAID',
          cardLast4,
          paidAt: new Date(),
        },
        create: {
          bookingId: booking.id,
          transactionRef: generateTransactionRef(),
          method,
          amount: booking.totalAmount,
          status: 'PAID',
          cardLast4,
          paidAt: new Date(),
        },
      });

      const updatedBooking = await tx.booking.update({
        where: { id: booking.id },
        data: { status: 'CONFIRMED' },
        include: { room: true, user: true, payment: true },
      });

      if (booking.room.status === 'AVAILABLE') {
        await tx.room.update({
          where: { id: booking.roomId },
          data: { status: 'BOOKED' },
        });
      }

      await tx.notification.create({
        data: {
          recipientRole: 'ALL_STAFF',
          type: 'NEW_BOOKING',
          severity: 'INFO',
          title: `New Reservation — ${booking.bookingCode}`,
          message: `${booking.user.name} (${booking.user.customerId}) confirmed Room ${booking.room.roomNumber} (${booking.nights} night(s)).`,
          bookingId: booking.id,
          roomId: booking.roomId,
        },
      });

      return updatedBooking;
    });

    // Generate hashed 6-digit PIN and email it exclusively to the customer's private inbox
    const smartLock = await createOrRegenerateSmartLock({
      booking: confirmed,
      room: confirmed.room,
      user: confirmed.user,
      isReset: false,
      actor: req.user,
    });

    const refreshed = await prisma.booking.findUnique({
      where: { id: confirmed.id },
      include: { room: true, user: true, payment: true, smartLock: true },
    });

    res.json({
      message:
        smartLock.pinDeliveryStatus === 'SENT'
          ? 'Payment successful! Your confidential 6-digit Smart Lock PIN has been dispatched to your email.'
          : 'Payment successful! Booking confirmed. PIN email delivery encountered an issue — please contact Reception.',
      booking: serializeBooking(refreshed),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/bookings/:id/cancel
router.post('/:id/cancel', authenticate, validateBody(cancelSchema), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { reason } = req.validated;

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { room: true, user: true, payment: true },
    });

    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (req.user.role === 'CUSTOMER' && booking.userId !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized cancellation attempt.' });
    }
    if (!['PENDING_PAYMENT', 'CONFIRMED'].includes(booking.status)) {
      return res.status(400).json({
        error: 'Only pending or upcoming confirmed reservations can be cancelled online.',
      });
    }

    const paidAmount = booking.payment?.status === 'PAID' ? booking.payment.amount : 0;
    const { refundPercent, refundAmount } = calculateRefundPolicy(
      booking.checkInDate,
      paidAmount
    );

    const cancellation = await prisma.$transaction(async (tx) => {
      await tx.booking.update({
        where: { id: booking.id },
        data: { status: 'CANCELLED' },
      });

      const otherActive = await tx.booking.findFirst({
        where: {
          roomId: booking.roomId,
          id: { not: booking.id },
          status: { in: ['CONFIRMED', 'CHECKED_IN'] },
        },
      });
      if (!otherActive && booking.room.status === 'BOOKED') {
        await tx.room.update({
          where: { id: booking.roomId },
          data: { status: 'AVAILABLE' },
        });
      }

      const createdCancel = await tx.cancellation.create({
        data: {
          bookingId: booking.id,
          requestedById: req.user.id,
          reason: reason.trim(),
          refundPercent: paidAmount > 0 ? refundPercent : 0,
          refundAmount: paidAmount > 0 ? refundAmount : 0,
          status: paidAmount > 0 ? 'APPROVED' : 'REFUNDED',
          processedAt: new Date(),
        },
      });

      await tx.notification.create({
        data: {
          recipientRole: 'ADMIN',
          type: 'CANCELLATION',
          severity: 'WARNING',
          title: `Booking Cancelled — ${booking.bookingCode}`,
          message: `${booking.user.name} cancelled Room ${booking.room.roomNumber}. Reason: ${reason.trim()}`,
          bookingId: booking.id,
          roomId: booking.roomId,
        },
      });

      return createdCancel;
    });

    await revokeSmartLockForCancellation({ bookingId: booking.id, actor: req.user });
    await sendCancellationEmail({ user: booking.user, booking, room: booking.room, cancellation });

    res.json({
      message: 'Your booking has been cancelled and your Smart Lock PIN has been revoked.',
      cancellation,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
