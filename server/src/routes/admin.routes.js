import express from 'express';
import { z } from 'zod';
import prisma from '../config/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  activateSmartLockForCheckIn,
  createOrRegenerateSmartLock,
  expireSmartLockForCheckOut,
  revokeSmartLockForCancellation,
} from '../services/smartLock.service.js';
import {
  csvEscape,
  serializeBooking,
  serializeRoom,
  serializeSmartLock,
  serializeUser,
} from '../utils/helpers.js';

const router = express.Router();

// Protect all admin routes
router.use(authenticate, authorize('ADMIN'));

const roomSchema = z.object({
  roomNumber: z.string().min(1).max(16),
  name: z.string().min(3).max(100),
  category: z.enum(['DELUXE', 'PREMIUM', 'LUXURY_SUITE']),
  tagline: z.string().max(160).optional().or(z.literal('')),
  description: z.string().min(15).max(2000),
  pricePerNight: z.coerce.number().positive(),
  capacity: z.coerce.number().int().min(1).max(10),
  sizeSqFt: z.coerce.number().int().min(150).max(10000),
  bedType: z.string().min(2).max(60),
  viewType: z.string().min(2).max(60),
  floor: z.coerce.number().int().min(1).max(100),
  amenities: z.array(z.string()).default([]),
  images: z.array(z.string()).min(1, 'At least one image URL is required'),
  panoramaUrl: z.string().optional().or(z.literal('')),
  status: z.enum(['AVAILABLE', 'BOOKED', 'OCCUPIED', 'CLEANING', 'MAINTENANCE']).default('AVAILABLE'),
  isFeatured: z.boolean().default(false),
});

// GET /api/admin/overview
router.get('/overview', async (_req, res, next) => {
  try {
    const now = new Date();
    const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

    const [
      totalCustomers,
      rooms,
      allBookings,
      paidPayments,
      pendingCancellations,
      unreadNotifications,
      criticalAlerts,
      recentAlerts,
      recentAccessLogs,
      lockedOutCount,
      todaysCheckIns,
      todaysCheckOuts,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.room.findMany({ select: { status: true, category: true } }),
      prisma.booking.findMany({
        include: { room: { select: { category: true, roomNumber: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.payment.findMany({
        where: { status: 'PAID' },
        select: { amount: true, paidAt: true, createdAt: true },
      }),
      prisma.cancellation.count({ where: { status: 'REQUESTED' } }),
      prisma.notification.count({ where: { isRead: false } }),
      prisma.notification.count({ where: { severity: 'CRITICAL', resolvedAt: null } }),
      prisma.notification.findMany({
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
      prisma.lockAccessLog.findMany({
        include: {
          room: { select: { roomNumber: true } },
          booking: { select: { bookingCode: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
      prisma.smartLock.count({ where: { status: 'LOCKED_OUT' } }),
      prisma.booking.count({
        where: {
          checkInDate: { gte: todayStart, lt: todayEnd },
          status: { in: ['CONFIRMED', 'CHECKED_IN'] },
        },
      }),
      prisma.booking.count({
        where: {
          checkOutDate: { gte: todayStart, lt: todayEnd },
          status: { in: ['CHECKED_IN', 'CHECKED_OUT'] },
        },
      }),
    ]);

    const roomStats = {
      total: rooms.length,
      available: rooms.filter((r) => r.status === 'AVAILABLE').length,
      booked: rooms.filter((r) => r.status === 'BOOKED').length,
      occupied: rooms.filter((r) => r.status === 'OCCUPIED').length,
      cleaning: rooms.filter((r) => r.status === 'CLEANING').length,
      maintenance: rooms.filter((r) => r.status === 'MAINTENANCE').length,
    };

    const totalRevenue = paidPayments.reduce((sum, p) => sum + p.amount, 0);
    const totalBookings = allBookings.length;
    const checkedInCount = allBookings.filter((b) => b.status === 'CHECKED_IN').length;
    const confirmedCount = allBookings.filter((b) => b.status === 'CONFIRMED').length;

    const revByMonth = {};
    for (const p of paidPayments) {
      const d = new Date(p.paidAt || p.createdAt);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      revByMonth[key] = (revByMonth[key] || 0) + p.amount;
    }

    const bkByMonth = {};
    const statusMap = { CONFIRMED: 0, CHECKED_IN: 0, CHECKED_OUT: 0, CANCELLED: 0 };
    const catMap = { DELUXE: 0, PREMIUM: 0, LUXURY_SUITE: 0 };
    for (const b of allBookings) {
      const d = new Date(b.createdAt);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      bkByMonth[key] = (bkByMonth[key] || 0) + 1;
      if (b.status in statusMap) statusMap[b.status] += 1;
      if (b.room?.category && b.room.category in catMap) catMap[b.room.category] += 1;
    }

    const monthlyRevenue = Object.keys(revByMonth)
      .sort()
      .map((month) => ({ month, revenue: Math.round(revByMonth[month] * 100) / 100 }));
    const bookingsPerMonth = Object.keys(bkByMonth)
      .sort()
      .map((month) => ({ month, bookings: bkByMonth[month] }));

    const bookingStatus = [
      { name: 'Confirmed', value: statusMap.CONFIRMED },
      { name: 'Checked-in', value: statusMap.CHECKED_IN },
      { name: 'Checked-out', value: statusMap.CHECKED_OUT },
      { name: 'Cancelled', value: statusMap.CANCELLED },
    ];
    const roomOccupancy = [
      { name: 'Available', value: roomStats.available },
      { name: 'Booked', value: roomStats.booked },
      { name: 'Occupied', value: roomStats.occupied },
    ];
    const bookingsByCategory = [
      { name: 'Deluxe', value: catMap.DELUXE },
      { name: 'Premium', value: catMap.PREMIUM },
      { name: 'Luxury Suite', value: catMap.LUXURY_SUITE },
    ];

    res.json({
      stats: {
        totalCustomers,
        roomStats,
        totalBookings,
        checkedInCount,
        confirmedCount,
        totalRevenue,
        pendingCancellations,
        unreadNotifications,
        criticalAlerts,
        lockedOutCount,
        todaysCheckIns,
        todaysCheckOuts,
      },
      charts: {
        monthlyRevenue,
        bookingsPerMonth,
        bookingStatus,
        roomOccupancy,
        bookingsByCategory,
      },
      recentAlerts,
      recentAccessLogs,
    });
  } catch (err) {
    next(err);
  }
});

// ---- ROOMS CRUD ----
router.get('/rooms', async (_req, res, next) => {
  try {
    const rooms = await prisma.room.findMany({ orderBy: { roomNumber: 'asc' } });
    res.json({ rooms: rooms.map(serializeRoom) });
  } catch (err) {
    next(err);
  }
});

router.post('/rooms', validateBody(roomSchema), async (req, res, next) => {
  try {
    const data = req.validated;
    const room = await prisma.room.create({
      data: {
        ...data,
        tagline: data.tagline || null,
        panoramaUrl: data.panoramaUrl || null,
        amenities: JSON.stringify(data.amenities),
        images: JSON.stringify(data.images),
      },
    });
    res.status(201).json({ message: 'Room added successfully.', room: serializeRoom(room) });
  } catch (err) {
    next(err);
  }
});

router.put('/rooms/:id', validateBody(roomSchema), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const data = req.validated;
    const room = await prisma.room.update({
      where: { id },
      data: {
        ...data,
        tagline: data.tagline || null,
        panoramaUrl: data.panoramaUrl || null,
        amenities: JSON.stringify(data.amenities),
        images: JSON.stringify(data.images),
      },
    });
    res.json({ message: 'Room updated successfully.', room: serializeRoom(room) });
  } catch (err) {
    next(err);
  }
});

router.delete('/rooms/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const activeBooking = await prisma.booking.findFirst({
      where: {
        roomId: id,
        status: { in: ['PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN'] },
      },
    });
    if (activeBooking) {
      return res.status(400).json({
        error: 'Cannot delete a room that has active or upcoming bookings.',
      });
    }
    await prisma.booking.deleteMany({ where: { roomId: id } });
    await prisma.room.delete({ where: { id } });
    res.json({ message: 'Room deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

// ---- CUSTOMERS ----
router.get('/customers', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const customers = await prisma.user.findMany({
      where: {
        role: 'CUSTOMER',
        ...(q
          ? {
              OR: [
                { name: { contains: q } },
                { email: { contains: q } },
                { customerId: { contains: q } },
              ],
            }
          : {}),
      },
      include: {
        bookings: {
          select: { id: true, totalAmount: true, status: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      customers: customers.map((c) => ({
        ...serializeUser(c),
        totalBookings: c.bookings.length,
        totalSpent: c.bookings
          .filter((b) => b.status !== 'CANCELLED' && b.status !== 'PENDING_PAYMENT')
          .reduce((s, b) => s + b.totalAmount, 0),
      })),
    });
  } catch (err) {
    next(err);
  }
});

// ---- BOOKINGS ----
router.get('/bookings', async (req, res, next) => {
  try {
    const { status } = req.query;
    const bookings = await prisma.booking.findMany({
      where: status && status !== 'ALL' ? { status: String(status) } : undefined,
      include: {
        room: true,
        user: true,
        verifiedBy: true,
        payment: true,
        cancellation: true,
        smartLock: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ bookings: bookings.map(serializeBooking) });
  } catch (err) {
    next(err);
  }
});

router.get('/bookings/:id/access-logs', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const logs = await prisma.lockAccessLog.findMany({
      where: { bookingId: id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

// Helper: recalculate room status strictly from active CONFIRMED / CHECKED_IN bookings
async function recalculateRoomStatuses(roomIds = null) {
  const rooms = await prisma.room.findMany({
    where: roomIds ? { id: { in: roomIds } } : undefined,
    select: { id: true, status: true },
  });

  let updated = 0;
  for (const r of rooms) {
    if (r.status === 'MAINTENANCE') continue;
    const active = await prisma.booking.findMany({
      where: { roomId: r.id, status: { in: ['CONFIRMED', 'CHECKED_IN'] } },
      select: { status: true },
    });
    const nextStatus = active.some((b) => b.status === 'CHECKED_IN')
      ? 'OCCUPIED'
      : active.length > 0
      ? 'BOOKED'
      : 'AVAILABLE';
    if (nextStatus !== r.status) {
      await prisma.room.update({ where: { id: r.id }, data: { status: nextStatus } });
      updated += 1;
    }
  }
  return updated;
}

// Helper: delete a list of booking IDs along with lock logs & related records, then free rooms
async function deleteBookingsByIds(ids) {
  const validIds = ids.map(Number).filter(Number.isInteger);
  if (validIds.length === 0) return 0;

  const targetBookings = await prisma.booking.findMany({
    where: { id: { in: validIds } },
    select: { id: true, roomId: true },
  });
  const roomIds = [...new Set(targetBookings.map((b) => b.roomId))];

  await prisma.$transaction([
    prisma.lockAccessLog.deleteMany({ where: { bookingId: { in: validIds } } }),
    prisma.notification.deleteMany({ where: { bookingId: { in: validIds } } }),
    prisma.feedback.deleteMany({ where: { bookingId: { in: validIds } } }),
    prisma.booking.deleteMany({ where: { id: { in: validIds } } }),
  ]);

  await recalculateRoomStatuses(roomIds);
  return targetBookings.length;
}

// POST /api/admin/rooms/reset-statuses
router.post('/rooms/reset-statuses', async (_req, res, next) => {
  try {
    const updated = await recalculateRoomStatuses();
    res.json({ message: `Room statuses recalculated successfully (${updated} updated).` });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/bookings/:id
router.delete('/bookings/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const count = await deleteBookingsByIds([id]);
    if (count === 0) return res.status(404).json({ error: 'Booking not found.' });
    res.json({ message: 'Booking and its lock logs deleted successfully. Room availability updated.' });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/bookings/bulk-delete
router.post('/bookings/bulk-delete', async (req, res, next) => {
  try {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
    if (ids.length === 0) return res.status(400).json({ error: 'Select at least one booking to delete.' });
    const count = await deleteBookingsByIds(ids);
    res.json({ message: `${count} booking(s) deleted successfully. Room statuses updated.` });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/bookings/delete-test
router.post('/bookings/delete-test', async (_req, res, next) => {
  try {
    const testBookings = await prisma.booking.findMany({
      where: {
        OR: [
          { payment: { transactionRef: { startsWith: 'GR-TXN-SEED' } } },
          { user: { email: { endsWith: '@example.com' } } },
          { status: { in: ['PENDING_PAYMENT', 'CANCELLED', 'NO_SHOW'] } },
        ],
      },
      select: { id: true },
    });
    if (testBookings.length === 0) {
      return res.json({ message: 'No test bookings found to remove.' });
    }
    const count = await deleteBookingsByIds(testBookings.map((b) => b.id));
    res.json({ message: `Deleted ${count} test booking(s) and recalculated room statuses.` });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/customers/:id
router.delete('/customers/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const customer = await prisma.user.findUnique({
      where: { id },
      include: { bookings: { select: { id: true, status: true } } },
    });
    if (!customer || customer.role !== 'CUSTOMER') {
      return res.status(404).json({ error: 'Customer not found.' });
    }

    const activeCount = customer.bookings.filter((b) =>
      ['CONFIRMED', 'CHECKED_IN'].includes(b.status)
    ).length;
    if (activeCount > 0) {
      return res.status(400).json({
        error: `This customer has ${activeCount} active booking(s). Please cancel them before deleting the customer.`,
      });
    }

    const bkIds = customer.bookings.map((b) => b.id);
    if (bkIds.length > 0) {
      await deleteBookingsByIds(bkIds);
    }
    await prisma.$transaction([
      prisma.feedback.deleteMany({ where: { userId: id } }),
      prisma.cancellation.deleteMany({ where: { requestedById: id } }),
      prisma.user.delete({ where: { id } }),
    ]);

    res.json({ message: `Customer ${customer.name} deleted successfully.` });
  } catch (err) {
    next(err);
  }
});

router.post('/bookings/:id/check-in', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { room: true, user: true, smartLock: true },
    });
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (booking.status !== 'CONFIRMED') {
      return res.status(400).json({ error: 'Only confirmed bookings can be checked in.' });
    }

    await prisma.$transaction([
      prisma.booking.update({
        where: { id },
        data: {
          status: 'CHECKED_IN',
          idVerified: true,
          verifiedById: req.user.id,
          verifiedAt: new Date(),
          checkedInAt: new Date(),
        },
      }),
      prisma.room.update({
        where: { id: booking.roomId },
        data: { status: 'OCCUPIED' },
      }),
    ]);

    const smartLock = await activateSmartLockForCheckIn({ bookingId: id, actor: req.user });

    res.json({
      message: `Checked in ${booking.user.name} to Room ${booking.room.roomNumber}. Smart Digital Lock PIN is now ACTIVE.`,
      smartLock,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/bookings/:id/check-out', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { room: true, user: true },
    });
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (booking.status !== 'CHECKED_IN') {
      return res.status(400).json({ error: 'Only checked-in bookings can be checked out.' });
    }

    await prisma.$transaction([
      prisma.booking.update({
        where: { id },
        data: { status: 'CHECKED_OUT', checkedOutAt: new Date() },
      }),
    ]);
    await recalculateRoomStatuses([booking.roomId]);

    const smartLock = await expireSmartLockForCheckOut({ bookingId: id, actor: req.user });

    res.json({
      message: `Checked out ${booking.user.name} from Room ${booking.room.roomNumber}. Smart Lock PIN expired.`,
      smartLock,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/bookings/:id/cancel', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { room: true, payment: true },
    });
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    await prisma.$transaction([
      prisma.booking.update({ where: { id }, data: { status: 'CANCELLED' } }),
      prisma.cancellation.upsert({
        where: { bookingId: id },
        update: { status: 'APPROVED', processedAt: new Date() },
        create: {
          bookingId: id,
          requestedById: req.user.id,
          reason: req.body?.reason || 'Cancelled by Administration',
          refundPercent: 100,
          refundAmount: booking.payment?.status === 'PAID' ? booking.payment.amount : 0,
          status: 'APPROVED',
          processedAt: new Date(),
        },
      }),
    ]);
    await recalculateRoomStatuses([booking.roomId]);

    await revokeSmartLockForCancellation({ bookingId: id, actor: req.user });
    res.json({ message: 'Booking cancelled and Smart Lock PIN revoked.' });
  } catch (err) {
    next(err);
  }
});

router.post('/bookings/:id/resend-pin', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { room: true, user: true, smartLock: true },
    });
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (!['CONFIRMED', 'CHECKED_IN'].includes(booking.status)) {
      return res.status(400).json({ error: 'PIN can only be resent for Confirmed or Checked-In bookings.' });
    }

    const smartLock = await createOrRegenerateSmartLock({
      booking,
      room: booking.room,
      user: booking.user,
      isReset: true,
      actor: req.user,
      activateIfCheckedIn: true,
    });

    if (smartLock.pinDeliveryStatus !== 'SENT') {
      return res.status(502).json({
        error: `PIN email failed: ${smartLock.pinDeliveryNote || 'Check server logs.'}`,
        smartLock,
      });
    }

    res.json({
      message: `New 6-digit PIN generated and emailed privately to ${booking.user.email}.`,
      smartLock,
    });
  } catch (err) {
    next(err);
  }
});

// ---- PAYMENTS ----
router.get('/payments', async (_req, res, next) => {
  try {
    const payments = await prisma.payment.findMany({
      include: {
        booking: {
          include: {
            user: { select: { name: true, email: true, customerId: true } },
            room: { select: { roomNumber: true, name: true, category: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ payments });
  } catch (err) {
    next(err);
  }
});

// ---- CANCELLATIONS ----
router.get('/cancellations', async (_req, res, next) => {
  try {
    const cancellations = await prisma.cancellation.findMany({
      include: {
        booking: {
          include: {
            user: { select: { name: true, email: true, customerId: true } },
            room: { select: { roomNumber: true, name: true } },
            payment: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ cancellations });
  } catch (err) {
    next(err);
  }
});

router.post('/cancellations/:id/refund', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cancellation = await prisma.cancellation.findUnique({
      where: { id },
      include: { booking: { include: { payment: true } } },
    });
    if (!cancellation) return res.status(404).json({ error: 'Cancellation not found.' });

    await prisma.$transaction([
      prisma.cancellation.update({
        where: { id },
        data: { status: 'REFUNDED', processedAt: new Date() },
      }),
      ...(cancellation.booking.payment
        ? [
            prisma.payment.update({
              where: { id: cancellation.booking.payment.id },
              data: { status: 'REFUNDED' },
            }),
          ]
        : []),
    ]);

    res.json({ message: 'Refund marked as completed.' });
  } catch (err) {
    next(err);
  }
});

// ---- FEEDBACK ----
router.get('/feedback', async (_req, res, next) => {
  try {
    const feedbacks = await prisma.feedback.findMany({
      include: {
        user: { select: { name: true, email: true, customerId: true } },
        booking: { select: { bookingCode: true, room: { select: { roomNumber: true, name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ feedbacks });
  } catch (err) {
    next(err);
  }
});

router.patch('/feedback/:id/toggle-featured', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.feedback.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Feedback not found.' });
    const updated = await prisma.feedback.update({
      where: { id },
      data: { isFeatured: !existing.isFeatured },
    });
    res.json({
      message: updated.isFeatured ? 'Feedback featured on Home page.' : 'Removed from featured.',
      feedback: updated,
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/feedback/:id', async (req, res, next) => {
  try {
    await prisma.feedback.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: 'Feedback removed.' });
  } catch (err) {
    next(err);
  }
});

// ---- SMART DIGITAL LOCKS ----
router.get('/locks', async (_req, res, next) => {
  try {
    const locks = await prisma.smartLock.findMany({
      include: {
        room: true,
        booking: { include: { user: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
    res.json({
      locks: locks.map((l) => ({
        ...serializeSmartLock(l),
        room: serializeRoom(l.room),
        booking: serializeBooking(l.booking),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/locks/:id/reset-lockout', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const lock = await prisma.smartLock.findUnique({
      where: { id },
      include: { booking: true, room: true },
    });
    if (!lock) return res.status(404).json({ error: 'Smart lock not found.' });

    const nextStatus = lock.booking.status === 'CHECKED_IN' ? 'ACTIVE' : 'INACTIVE';
    const updated = await prisma.smartLock.update({
      where: { id },
      data: {
        status: nextStatus,
        failedAttempts: 0,
        lockedOutAt: null,
        doorState: 'LOCKED',
      },
    });

    await prisma.lockAccessLog.create({
      data: {
        smartLockId: lock.id,
        bookingId: lock.bookingId,
        roomId: lock.roomId,
        eventType: 'ADMIN_RESET',
        actorRole: req.user.role,
        actorEmail: req.user.email,
        details: `Admin cleared lockout state on Room ${lock.room.roomNumber}. Lock status restored to ${nextStatus}.`,
      },
    });

    await prisma.notification.updateMany({
      where: { roomId: lock.roomId, type: 'EMERGENCY_LOCKOUT', resolvedAt: null },
      data: { isRead: true, resolvedAt: new Date() },
    });

    res.json({ message: 'Lockout cleared successfully.', smartLock: serializeSmartLock(updated) });
  } catch (err) {
    next(err);
  }
});

router.post('/locks/:id/override-unlock', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const lock = await prisma.smartLock.findUnique({
      where: { id },
      include: { room: true },
    });
    if (!lock) return res.status(404).json({ error: 'Smart lock not found.' });

    const nextDoorState = lock.doorState === 'LOCKED' ? 'UNLOCKED' : 'LOCKED';
    const updated = await prisma.smartLock.update({
      where: { id },
      data: { doorState: nextDoorState },
    });

    await prisma.lockAccessLog.create({
      data: {
        smartLockId: lock.id,
        bookingId: lock.bookingId,
        roomId: lock.roomId,
        eventType: nextDoorState === 'UNLOCKED' ? 'ADMIN_UNLOCK' : 'DOOR_LOCKED',
        actorRole: req.user.role,
        actorEmail: req.user.email,
        details: `Admin override: Room ${lock.room.roomNumber} set to ${nextDoorState}.`,
      },
    });

    res.json({
      message: `Room ${lock.room.roomNumber} is now ${nextDoorState}.`,
      smartLock: serializeSmartLock(updated),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/locks/:id/regenerate-pin', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const lock = await prisma.smartLock.findUnique({
      where: { id },
      include: { booking: { include: { user: true } }, room: true },
    });
    if (!lock) return res.status(404).json({ error: 'Smart lock not found.' });

    const updatedLock = await createOrRegenerateSmartLock({
      booking: lock.booking,
      room: lock.room,
      user: lock.booking.user,
      isReset: true,
      actor: req.user,
      activateIfCheckedIn: true,
    });

    res.json({
      message: 'New 6-digit PIN generated, hashed, and emailed privately to the guest.',
      smartLock: updatedLock,
    });
  } catch (err) {
    next(err);
  }
});

// ---- ACCESS LOGS ----
router.get('/access-logs', async (req, res, next) => {
  try {
    const eventType = String(req.query.eventType || '');
    const logs = await prisma.lockAccessLog.findMany({
      where: eventType && eventType !== 'ALL' ? { eventType } : undefined,
      include: {
        room: { select: { roomNumber: true, name: true } },
        booking: { select: { bookingCode: true, user: { select: { name: true, customerId: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

// ---- NOTIFICATIONS & INQUIRIES ----
router.get('/notifications', async (_req, res, next) => {
  try {
    const [notifications, inquiries] = await Promise.all([
      prisma.notification.findMany({
        include: {
          room: { select: { roomNumber: true } },
          booking: { select: { bookingCode: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.contactInquiry.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);
    res.json({ notifications, inquiries });
  } catch (err) {
    next(err);
  }
});

router.patch('/notifications/:id/read', async (req, res, next) => {
  try {
    const updated = await prisma.notification.update({
      where: { id: Number(req.params.id) },
      data: { isRead: true },
    });
    res.json({ notification: updated });
  } catch (err) {
    next(err);
  }
});

router.patch('/notifications/:id/resolve', async (req, res, next) => {
  try {
    const updated = await prisma.notification.update({
      where: { id: Number(req.params.id) },
      data: { isRead: true, resolvedAt: new Date() },
    });
    res.json({ notification: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/notifications/mark-all-read', async (_req, res, next) => {
  try {
    await prisma.notification.updateMany({ where: { isRead: false }, data: { isRead: true } });
    res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
});

router.patch('/inquiries/:id', async (req, res, next) => {
  try {
    const updated = await prisma.contactInquiry.update({
      where: { id: Number(req.params.id) },
      data: {
        status: req.body.status || 'RESOLVED',
        staffNote: req.body.staffNote || null,
      },
    });
    res.json({ inquiry: updated });
  } catch (err) {
    next(err);
  }
});

// ---- REVENUE REPORTS ----
router.get('/reports/revenue', async (_req, res, next) => {
  try {
    const [payments, bookings] = await Promise.all([
      prisma.payment.findMany({
        include: { booking: { include: { room: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.booking.findMany({
        include: { room: true },
      }),
    ]);

    const paid = payments.filter((p) => p.status === 'PAID');
    const refunded = payments.filter((p) => p.status === 'REFUNDED');
    const grossRevenue = paid.reduce((s, p) => s + p.amount, 0);
    const totalRefunded = refunded.reduce((s, p) => s + p.amount, 0);

    const byCategory = {};
    for (const p of paid) {
      const cat = p.booking?.room?.category || 'OTHER';
      if (!byCategory[cat]) byCategory[cat] = { category: cat, revenue: 0, bookings: 0 };
      byCategory[cat].revenue += p.amount;
      byCategory[cat].bookings += 1;
    }

    const byMonth = {};
    for (const p of paid) {
      const d = new Date(p.paidAt || p.createdAt);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      if (!byMonth[key]) byMonth[key] = { month: key, revenue: 0, bookings: 0 };
      byMonth[key].revenue += p.amount;
      byMonth[key].bookings += 1;
    }

    res.json({
      summary: {
        grossRevenue,
        totalRefunded,
        netRevenue: Math.max(0, grossRevenue - totalRefunded),
        paidTransactions: paid.length,
        totalBookings: bookings.length,
        averageBookingValue: paid.length > 0 ? grossRevenue / paid.length : 0,
      },
      byCategory: Object.values(byCategory),
      byMonth: Object.values(byMonth).sort((a, b) => a.month.localeCompare(b.month)),
      transactions: payments.map((p) => ({
        id: p.id,
        transactionRef: p.transactionRef,
        bookingCode: p.booking?.bookingCode,
        roomNumber: p.booking?.room?.roomNumber,
        category: p.booking?.room?.category,
        method: p.method,
        amount: p.amount,
        status: p.status,
        paidAt: p.paidAt || p.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/reports/revenue/export', async (_req, res, next) => {
  try {
    const payments = await prisma.payment.findMany({
      include: { booking: { include: { room: true, user: true } } },
      orderBy: { createdAt: 'desc' },
    });

    const header = [
      'Transaction Ref',
      'Booking Code',
      'Customer ID',
      'Guest Name',
      'Room Number',
      'Category',
      'Method',
      'Amount USD',
      'Status',
      'Date',
    ].join(',');

    const rows = payments.map((p) =>
      [
        p.transactionRef,
        p.booking?.bookingCode,
        p.booking?.user?.customerId,
        p.booking?.user?.name,
        p.booking?.room?.roomNumber,
        p.booking?.room?.category,
        p.method,
        p.amount.toFixed(2),
        p.status,
        new Date(p.paidAt || p.createdAt).toISOString().slice(0, 10),
      ]
        .map(csvEscape)
        .join(',')
    );

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="grand-royal-revenue-report.csv"');
    res.send([header, ...rows].join('\n'));
  } catch (err) {
    next(err);
  }
});

export default router;
