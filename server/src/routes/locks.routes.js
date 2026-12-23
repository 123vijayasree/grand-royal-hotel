import express from 'express';
import { z } from 'zod';
import prisma from '../config/db.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { verifyPinAttempt } from '../services/smartLock.service.js';
import { serializeBooking, serializeSmartLock } from '../utils/helpers.js';

const router = express.Router();

const verifySchema = z.object({
  bookingCode: z.string().optional(),
  roomNumber: z.string().optional(),
  pin: z.string().regex(/^\d{6}$/, 'Please enter a valid 6-digit numeric PIN.'),
});

const doorActionSchema = z.object({
  bookingCode: z.string().min(3),
});

// GET /api/locks/my - Customer's smart locks overview (NO pinHash ever exposed)
router.get('/my', authenticate, async (req, res, next) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: {
        userId: req.user.id,
        smartLock: { isNot: null },
      },
      include: {
        room: true,
        smartLock: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ locks: bookings.map(serializeBooking) });
  } catch (err) {
    next(err);
  }
});

// GET /api/locks/status/:bookingCode - Door simulator metadata (NO PIN ever exposed)
router.get('/status/:bookingCode', optionalAuth, async (req, res, next) => {
  try {
    const code = String(req.params.bookingCode).trim().toUpperCase();
    const booking = await prisma.booking.findUnique({
      where: { bookingCode: code },
      include: {
        room: { select: { id: true, roomNumber: true, name: true, category: true, floor: true } },
        user: { select: { id: true, name: true, customerId: true } },
        smartLock: true,
      },
    });

    if (!booking || !booking.smartLock) {
      return res.status(404).json({ error: 'Smart Digital Lock not found for this Booking ID.' });
    }

    if (req.user?.role === 'CUSTOMER' && booking.userId !== req.user.id) {
      return res.status(403).json({ error: 'You do not have access to this Smart Digital Lock.' });
    }

    res.json({
      booking: {
        id: booking.id,
        bookingCode: booking.bookingCode,
        status: booking.status,
        checkInDate: booking.checkInDate,
        checkOutDate: booking.checkOutDate,
        room: booking.room,
        guestName: booking.user.name,
        customerId: booking.user.customerId,
      },
      smartLock: serializeSmartLock(booking.smartLock),
      remainingAttempts: Math.max(0, 3 - booking.smartLock.failedAttempts),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/locks/verify - Door keypad PIN entry
router.post('/verify', optionalAuth, validateBody(verifySchema), async (req, res, next) => {
  try {
    const { bookingCode, roomNumber, pin } = req.validated;
    if (!bookingCode && !roomNumber) {
      return res.status(400).json({ error: 'Booking ID or room number is required.' });
    }

    const result = await verifyPinAttempt({
      bookingCode,
      roomNumber,
      pin,
      user: req.user || null,
    });

    res.status(result.granted ? 200 : 403).json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/locks/relock - Lock the door from the simulator keypad after unlocking
router.post('/relock', optionalAuth, validateBody(doorActionSchema), async (req, res, next) => {
  try {
    const code = req.validated.bookingCode.trim().toUpperCase();
    const booking = await prisma.booking.findUnique({
      where: { bookingCode: code },
      include: { smartLock: true, room: true },
    });

    if (!booking || !booking.smartLock) {
      return res.status(404).json({ error: 'Smart Digital Lock not found.' });
    }

    const updated = await prisma.smartLock.update({
      where: { id: booking.smartLock.id },
      data: { doorState: 'LOCKED' },
    });

    await prisma.lockAccessLog.create({
      data: {
        smartLockId: booking.smartLock.id,
        bookingId: booking.id,
        roomId: booking.roomId,
        eventType: 'DOOR_LOCKED',
        actorRole: req.user?.role || 'GUEST',
        actorEmail: req.user?.email || 'door-simulator@grandroyal.com',
        details: `Room ${booking.room.roomNumber} manually secured from the door panel.`,
      },
    });

    res.json({
      message: `Room ${booking.room.roomNumber} door is now locked.`,
      smartLock: serializeSmartLock(updated),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
