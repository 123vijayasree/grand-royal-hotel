import express from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import prisma from '../config/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = express.Router();

const orderSchema = z.object({
  bookingId: z.coerce.number().int().positive(),
  notes: z.string().max(400).optional().or(z.literal('')),
  items: z
    .array(
      z.object({
        menuItemId: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().min(1).max(20),
      })
    )
    .min(1, 'Please add at least one item to your order.'),
});

// GET /api/dining/menu - Public 5-star in-room dining menu
router.get('/menu', async (req, res, next) => {
  try {
    const category = String(req.query.category || 'ALL').toUpperCase();
    const items = await prisma.menuItem.findMany({
      where: {
        available: true,
        ...(category !== 'ALL' ? { category } : {}),
      },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

// POST /api/dining/orders - Place room service order tied to an active booking
router.post('/orders', authenticate, validateBody(orderSchema), async (req, res, next) => {
  try {
    const { bookingId, items, notes } = req.validated;
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { room: true, user: true },
    });
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (req.user.role === 'CUSTOMER' && booking.userId !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized booking.' });
    }
    if (!['CHECKED_IN', 'CONFIRMED'].includes(booking.status)) {
      return res.status(400).json({
        error: 'Room service ordering is available for active checked-in or confirmed stays.',
      });
    }

    const menuIds = items.map((i) => i.menuItemId);
    const dbItems = await prisma.menuItem.findMany({
      where: { id: { in: menuIds }, available: true },
    });
    const map = new Map(dbItems.map((m) => [m.id, m]));

    let totalAmount = 0;
    const orderItemsData = [];
    for (const reqItem of items) {
      const m = map.get(reqItem.menuItemId);
      if (!m) {
        return res.status(400).json({ error: 'One or more menu items are unavailable.' });
      }
      totalAmount += m.price * reqItem.quantity;
      orderItemsData.push({
        menuItemId: m.id,
        name: m.name,
        price: m.price,
        quantity: reqItem.quantity,
      });
    }

    const orderCode = `GR-RD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.roomServiceOrder.create({
        data: {
          orderCode,
          bookingId: booking.id,
          userId: booking.userId,
          roomId: booking.roomId,
          totalAmount: Math.round(totalAmount * 100) / 100,
          notes: notes?.trim() || null,
          items: { create: orderItemsData },
        },
        include: { items: true },
      });

      await tx.notification.create({
        data: {
          recipientRole: 'ALL_STAFF',
          type: 'ROOM_SERVICE',
          severity: 'INFO',
          title: `In-Room Dining — Room ${booking.room.roomNumber}`,
          message: `Order ${orderCode} placed by ${booking.user.name} ($${created.totalAmount.toFixed(2)}).`,
          bookingId: booking.id,
          roomId: booking.roomId,
        },
      });

      return created;
    });

    res.status(201).json({
      message: `Order ${order.orderCode} received! Our culinary team is preparing your selection.`,
      order,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/dining/orders/my - Customer's room service orders
router.get('/orders/my', authenticate, async (req, res, next) => {
  try {
    const orders = await prisma.roomServiceOrder.findMany({
      where: { userId: req.user.id },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

// GET /api/dining/orders/all - Staff view
router.get(
  '/orders/all',
  authenticate,
  authorize('ADMIN', 'RECEPTIONIST'),
  async (_req, res, next) => {
    try {
      const orders = await prisma.roomServiceOrder.findMany({
        include: { items: true },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });

      const bookingIds = [...new Set(orders.map((o) => o.bookingId))];
      const bookings = await prisma.booking.findMany({
        where: { id: { in: bookingIds } },
        select: {
          id: true,
          bookingCode: true,
          room: { select: { roomNumber: true, name: true } },
          user: { select: { name: true, customerId: true } },
        },
      });
      const bMap = new Map(bookings.map((b) => [b.id, b]));

      res.json({
        orders: orders.map((o) => ({
          ...o,
          booking: bMap.get(o.bookingId) || null,
        })),
      });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/dining/orders/:id/status
router.patch(
  '/orders/:id/status',
  authenticate,
  authorize('ADMIN', 'RECEPTIONIST'),
  async (req, res, next) => {
    try {
      const status = String(req.body?.status || '').toUpperCase();
      if (!['RECEIVED', 'PREPARING', 'ON_THE_WAY', 'DELIVERED', 'CANCELLED'].includes(status)) {
        return res.status(400).json({ error: 'Invalid order status.' });
      }
      const updated = await prisma.roomServiceOrder.update({
        where: { id: Number(req.params.id) },
        data: { status },
      });
      res.json({ message: `Order ${updated.orderCode} updated to ${status}.`, order: updated });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
