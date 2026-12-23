import express from 'express';
import { z } from 'zod';
import prisma from '../config/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  activateSmartLockForCheckIn,
  createOrRegenerateSmartLock,
  expireSmartLockForCheckOut,
} from '../services/smartLock.service.js';
import { findRoomConflict } from '../services/booking.service.js';
import {
  generateTransactionRef,
  parseDateOnly,
  serializeBooking,
  serializeRoom,
  serializeUser,
} from '../utils/helpers.js';

const router = express.Router();

// Protect all receptionist routes (Receptionist & Admin allowed)
router.use(authenticate, authorize('RECEPTIONIST', 'ADMIN'));

const verifyCheckInSchema = z.object({
  idProofType: z.string().min(2).max(40).optional(),
  idProofNumber: z.string().min(3).max(50).optional(),
});

const allocateRoomSchema = z.object({
  newRoomId: z.coerce.number().int().positive(),
});

const collectPaymentSchema = z.object({
  method: z.enum(['FRONT_DESK', 'CARD', 'UPI', 'NET_BANKING']).default('FRONT_DESK'),
});

const assistUpdateSchema = z.object({
  status: z.enum(['NEW', 'IN_PROGRESS', 'RESOLVED']),
  staffNote: z.string().max(500).optional().or(z.literal('')),
});

function getTodayUtcRange() {
  const start = parseDateOnly(new Date());
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}

// GET /api/receptionist/overview
router.get('/overview', async (_req, res, next) => {
  try {
    const { start, end } = getTodayUtcRange();
    const [
      todaysArrivals,
      todaysDepartures,
      checkedInCount,
      rooms,
      pendingPayments,
      openInquiries,
      criticalAlerts,
    ] = await Promise.all([
      prisma.booking.count({
        where: {
          status: 'CONFIRMED',
          checkInDate: { gte: start, lt: end },
        },
      }),
      prisma.booking.count({
        where: {
          status: 'CHECKED_IN',
          checkOutDate: { gte: start, lt: end },
        },
      }),
      prisma.booking.count({ where: { status: 'CHECKED_IN' } }),
      prisma.room.findMany({ select: { status: true } }),
      prisma.booking.count({ where: { status: 'PENDING_PAYMENT' } }),
      prisma.contactInquiry.count({ where: { status: { in: ['NEW', 'IN_PROGRESS'] } } }),
      prisma.notification.count({ where: { severity: 'CRITICAL', resolvedAt: null } }),
    ]);

    const upcomingArrivals = await prisma.booking.findMany({
      where: { status: 'CONFIRMED' },
      include: { room: true, user: true, payment: true, smartLock: true },
      orderBy: { checkInDate: 'asc' },
      take: 6,
    });

    const activeStays = await prisma.booking.findMany({
      where: { status: 'CHECKED_IN' },
      include: { room: true, user: true, payment: true, smartLock: true },
      orderBy: { checkOutDate: 'asc' },
      take: 6,
    });

    res.json({
      stats: {
        todaysArrivals,
        todaysDepartures,
        checkedInCount,
        availableRooms: rooms.filter((r) => r.status === 'AVAILABLE').length,
        totalRooms: rooms.length,
        pendingPayments,
        openInquiries,
        criticalAlerts,
      },
      upcomingArrivals: upcomingArrivals.map(serializeBooking),
      activeStays: activeStays.map(serializeBooking),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/receptionist/bookings?scope=ALL|ARRIVALS|DEPARTURES|PENDING_PAYMENT
router.get('/bookings', async (req, res, next) => {
  try {
    const scope = String(req.query.scope || 'ALL').toUpperCase();
    const { start, end } = getTodayUtcRange();

    let where = {};
    if (scope === 'ARRIVALS') where = { status: 'CONFIRMED' };
    else if (scope === 'TODAY_ARRIVALS')
      where = { status: 'CONFIRMED', checkInDate: { gte: start, lt: end } };
    else if (scope === 'DEPARTURES') where = { status: 'CHECKED_IN' };
    else if (scope === 'TODAY_DEPARTURES')
      where = { status: 'CHECKED_IN', checkOutDate: { gte: start, lt: end } };
    else if (scope === 'PENDING_PAYMENT') where = { status: 'PENDING_PAYMENT' };

    const bookings = await prisma.booking.findMany({
      where,
      include: {
        room: true,
        user: true,
        verifiedBy: true,
        payment: true,
        smartLock: true,
      },
      orderBy: { checkInDate: 'asc' },
    });

    res.json({ bookings: bookings.map(serializeBooking) });
  } catch (err) {
    next(err);
  }
});

// GET /api/receptionist/rooms
router.get('/rooms', async (_req, res, next) => {
  try {
    const rooms = await prisma.room.findMany({ orderBy: { roomNumber: 'asc' } });
    res.json({ rooms: rooms.map(serializeRoom) });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/receptionist/rooms/:id/status
router.patch('/rooms/:id/status', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const status = String(req.body?.status || '').toUpperCase();
    if (!['AVAILABLE', 'CLEANING', 'MAINTENANCE'].includes(status)) {
      return res.status(400).json({ error: 'Allowed front-desk statuses: AVAILABLE, CLEANING, MAINTENANCE.' });
    }
    const updated = await prisma.room.update({ where: { id }, data: { status } });
    res.json({ message: `Room ${updated.roomNumber} marked as ${status}.`, room: serializeRoom(updated) });
  } catch (err) {
    next(err);
  }
});

// GET /api/receptionist/available-rooms/:bookingId - Conflict-free rooms for allocation/reassignment
router.get('/available-rooms/:bookingId', async (req, res, next) => {
  try {
    const bookingId = Number(req.params.bookingId);
    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    const rooms = await prisma.room.findMany({
      where: { status: { not: 'MAINTENANCE' }, capacity: { gte: booking.guests } },
      orderBy: { roomNumber: 'asc' },
    });

    const conflicts = await prisma.booking.findMany({
      where: {
        id: { not: booking.id },
        status: { in: ['PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN'] },
        AND: [
          { checkInDate: { lt: booking.checkOutDate } },
          { checkOutDate: { gt: booking.checkInDate } },
        ],
      },
      select: { roomId: true },
    });
    const busySet = new Set(conflicts.map((c) => c.roomId));

    const available = rooms
      .filter((r) => !busySet.has(r.id) && r.id !== booking.roomId)
      .map(serializeRoom);

    res.json({ rooms: available });
  } catch (err) {
    next(err);
  }
});

// POST /api/receptionist/bookings/:id/verify-checkin
router.post(
  '/bookings/:id/verify-checkin',
  validateBody(verifyCheckInSchema),
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const { idProofType, idProofNumber } = req.validated;

      const booking = await prisma.booking.findUnique({
        where: { id },
        include: { room: true, user: true, smartLock: true },
      });
      if (!booking) return res.status(404).json({ error: 'Booking not found.' });
      if (booking.status !== 'CONFIRMED') {
        return res.status(400).json({ error: 'Only confirmed reservations can be checked in.' });
      }

      await prisma.$transaction(async (tx) => {
        if (idProofType || idProofNumber) {
          await tx.user.update({
            where: { id: booking.userId },
            data: {
              ...(idProofType ? { idProofType } : {}),
              ...(idProofNumber ? { idProofNumber } : {}),
            },
          });
        }
        await tx.booking.update({
          where: { id },
          data: {
            status: 'CHECKED_IN',
            idVerified: true,
            verifiedById: req.user.id,
            verifiedAt: new Date(),
            checkedInAt: new Date(),
          },
        });
        await tx.room.update({
          where: { id: booking.roomId },
          data: { status: 'OCCUPIED' },
        });
      });

      const smartLock = await activateSmartLockForCheckIn({ bookingId: id, actor: req.user });

      res.json({
        message: `${booking.user.name} verified and checked in to Room ${booking.room.roomNumber}. Smart Digital Lock PIN activated.`,
        smartLock,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/receptionist/bookings/:id/check-out
router.post('/bookings/:id/check-out', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const markCleaning = req.body?.markCleaning !== false;
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { room: true, user: true },
    });
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (booking.status !== 'CHECKED_IN') {
      return res.status(400).json({ error: 'Only checked-in guests can be checked out.' });
    }

    await prisma.$transaction([
      prisma.booking.update({
        where: { id },
        data: { status: 'CHECKED_OUT', checkedOutAt: new Date() },
      }),
      prisma.room.update({
        where: { id: booking.roomId },
        data: { status: markCleaning ? 'CLEANING' : 'AVAILABLE' },
      }),
    ]);

    const smartLock = await expireSmartLockForCheckOut({ bookingId: id, actor: req.user });

    res.json({
      message: `${booking.user.name} checked out of Room ${booking.room.roomNumber}. PIN expired.`,
      smartLock,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/receptionist/bookings/:id/allocate-room - Atomic overlap-safe room reassignment
router.post(
  '/bookings/:id/allocate-room',
  validateBody(allocateRoomSchema),
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const { newRoomId } = req.validated;

      const updated = await prisma.$transaction(async (tx) => {
        const booking = await tx.booking.findUnique({
          where: { id },
          include: { room: true, smartLock: true, user: true },
        });
        if (!booking) {
          const e = new Error('Booking not found.');
          e.statusCode = 404;
          throw e;
        }
        if (!['PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN'].includes(booking.status)) {
          const e = new Error('Cannot reassign room for a completed or cancelled booking.');
          e.statusCode = 400;
          throw e;
        }

        const newRoom = await tx.room.findUnique({ where: { id: newRoomId } });
        if (!newRoom || newRoom.status === 'MAINTENANCE') {
          const e = new Error('Target room is unavailable.');
          e.statusCode = 400;
          throw e;
        }
        if (newRoom.capacity < booking.guests) {
          const e = new Error(`Room ${newRoom.roomNumber} accommodates only ${newRoom.capacity} guest(s).`);
          e.statusCode = 400;
          throw e;
        }

        const conflict = await findRoomConflict(tx, {
          roomId: newRoomId,
          checkInDate: booking.checkInDate,
          checkOutDate: booking.checkOutDate,
          excludeBookingId: booking.id,
        });
        if (conflict) {
          const e = new Error(
            `Room ${newRoom.roomNumber} conflicts with reservation ${conflict.bookingCode}.`
          );
          e.statusCode = 409;
          throw e;
        }

        const oldRoomNumber = booking.room.roomNumber;

        await tx.booking.update({
          where: { id: booking.id },
          data: { roomId: newRoomId },
        });

        await tx.room.update({
          where: { id: booking.roomId },
          data: { status: booking.status === 'CHECKED_IN' ? 'CLEANING' : 'AVAILABLE' },
        });
        await tx.room.update({
          where: { id: newRoomId },
          data: { status: booking.status === 'CHECKED_IN' ? 'OCCUPIED' : 'BOOKED' },
        });

        if (booking.smartLock) {
          await tx.smartLock.update({
            where: { id: booking.smartLock.id },
            data: { roomId: newRoomId },
          });
          await tx.lockAccessLog.create({
            data: {
              smartLockId: booking.smartLock.id,
              bookingId: booking.id,
              roomId: newRoomId,
              eventType: 'ADMIN_RESET',
              actorRole: req.user.role,
              actorEmail: req.user.email,
              details: `Front desk reallocated guest from Room ${oldRoomNumber} to Room ${newRoom.roomNumber}.`,
            },
          });
        }

        return { oldRoomNumber, newRoom, booking };
      });

      res.json({
        message: `Reallocated ${updated.booking.bookingCode} from Room ${updated.oldRoomNumber} to Room ${updated.newRoom.roomNumber}.`,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/receptionist/bookings/:id/collect-payment
router.post(
  '/bookings/:id/collect-payment',
  validateBody(collectPaymentSchema),
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const { method } = req.validated;
      const booking = await prisma.booking.findUnique({
        where: { id },
        include: { room: true, user: true, smartLock: true },
      });
      if (!booking) return res.status(404).json({ error: 'Booking not found.' });
      if (booking.status !== 'PENDING_PAYMENT') {
        return res.status(400).json({ error: 'Payment has already been processed.' });
      }

      const confirmed = await prisma.$transaction(async (tx) => {
        await tx.payment.upsert({
          where: { bookingId: id },
          update: { method, amount: booking.totalAmount, status: 'PAID', paidAt: new Date() },
          create: {
            bookingId: id,
            transactionRef: generateTransactionRef(),
            method,
            amount: booking.totalAmount,
            status: 'PAID',
            paidAt: new Date(),
          },
        });
        const b = await tx.booking.update({
          where: { id },
          data: { status: 'CONFIRMED' },
          include: { room: true, user: true },
        });
        if (booking.room.status === 'AVAILABLE') {
          await tx.room.update({ where: { id: booking.roomId }, data: { status: 'BOOKED' } });
        }
        return b;
      });

      await createOrRegenerateSmartLock({
        booking: confirmed,
        room: confirmed.room,
        user: confirmed.user,
        actor: req.user,
      });

      res.json({
        message: `Front-desk payment recorded for ${booking.bookingCode}. Smart Lock PIN dispatched privately to guest email.`,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/receptionist/bookings/:id/resend-pin
router.post('/bookings/:id/resend-pin', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { room: true, user: true, smartLock: true },
    });
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (!['CONFIRMED', 'CHECKED_IN'].includes(booking.status)) {
      return res.status(400).json({ error: 'PIN can only be reissued for active or confirmed bookings.' });
    }

    await createOrRegenerateSmartLock({
      booking,
      room: booking.room,
      user: booking.user,
      isReset: true,
      actor: req.user,
      activateIfCheckedIn: true,
    });

    res.json({
      message: `A new 6-digit PIN has been hashed and emailed privately to ${booking.user.email}.`,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/receptionist/guests?q=...
router.get('/guests', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const guests = await prisma.user.findMany({
      where: {
        role: 'CUSTOMER',
        ...(q
          ? {
              OR: [
                { name: { contains: q } },
                { email: { contains: q } },
                { customerId: { contains: q } },
                { phone: { contains: q } },
              ],
            }
          : {}),
      },
      include: {
        bookings: {
          include: { room: { select: { roomNumber: true, name: true } }, payment: true, smartLock: { select: { status: true, pinDeliveryStatus: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      guests: guests.map((g) => ({
        ...serializeUser(g),
        bookings: g.bookings,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/receptionist/assistance
router.get('/assistance', async (_req, res, next) => {
  try {
    const [inquiries, notifications] = await Promise.all([
      prisma.contactInquiry.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
      prisma.notification.findMany({
        include: { room: { select: { roomNumber: true } }, booking: { select: { bookingCode: true } } },
        orderBy: { createdAt: 'desc' },
        take: 40,
      }),
    ]);
    res.json({ inquiries, notifications });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/receptionist/assistance/:id
router.patch('/assistance/:id', validateBody(assistUpdateSchema), async (req, res, next) => {
  try {
    const updated = await prisma.contactInquiry.update({
      where: { id: Number(req.params.id) },
      data: {
        status: req.validated.status,
        staffNote: req.validated.staffNote || null,
      },
    });
    res.json({ message: 'Assistance ticket updated.', inquiry: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
