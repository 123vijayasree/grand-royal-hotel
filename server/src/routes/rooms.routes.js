import express from 'express';
import prisma from '../config/db.js';
import { getAvailableRoomIds } from '../services/booking.service.js';
import { calculateNights, parseDateOnly, serializeRoom } from '../utils/helpers.js';

const router = express.Router();

// GET /api/rooms - Supports filtering by category, guests, checkIn, checkOut, featured, search
router.get('/', async (req, res, next) => {
  try {
    const { category, guests, checkIn, checkOut, featured, q, maxPrice } = req.query;

    const where = {};
    if (category && category !== 'ALL') {
      where.category = String(category).toUpperCase();
    }
    if (guests) {
      const numGuests = Number(guests);
      if (numGuests > 0) where.capacity = { gte: numGuests };
    }
    if (featured === 'true') {
      where.isFeatured = true;
    }
    if (maxPrice) {
      const price = Number(maxPrice);
      if (price > 0) where.pricePerNight = { lte: price };
    }
    if (q) {
      const term = String(q).trim();
      if (term) {
        where.OR = [
          { name: { contains: term } },
          { roomNumber: { contains: term } },
          { description: { contains: term } },
          { viewType: { contains: term } },
        ];
      }
    }

    const rooms = await prisma.room.findMany({
      where,
      orderBy: [{ pricePerNight: 'asc' }, { roomNumber: 'asc' }],
    });

    let unavailableSet = null;
    if (checkIn && checkOut) {
      const start = parseDateOnly(checkIn);
      const end = parseDateOnly(checkOut);
      if (start && end && end > start) {
        unavailableSet = await getAvailableRoomIds({ checkIn, checkOut });
      }
    }

    const serialized = rooms.map((r) => {
      const isDateAvailable =
        r.status === 'MAINTENANCE'
          ? false
          : unavailableSet
          ? !unavailableSet.has(r.id)
          : r.status !== 'MAINTENANCE';
      return {
        ...serializeRoom(r),
        isAvailableForDates: isDateAvailable,
      };
    });

    const filtered =
      checkIn && checkOut && req.query.onlyAvailable !== 'false'
        ? serialized.filter((r) => r.isAvailableForDates)
        : serialized;

    res.json({
      rooms: filtered,
      total: filtered.length,
      nights: checkIn && checkOut ? calculateNights(checkIn, checkOut) : null,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/rooms/:id - Room details + featured reviews
router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'Invalid room ID.' });
    }

    const room = await prisma.room.findUnique({ where: { id } });
    if (!room) {
      return res.status(404).json({ error: 'Room not found.' });
    }

    const reviews = await prisma.feedback.findMany({
      where: {
        OR: [{ booking: { roomId: id } }, { isFeatured: true }],
      },
      include: {
        user: { select: { name: true, customerId: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 6,
    });

    res.json({
      room: serializeRoom(room),
      reviews,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/rooms/:id/availability?checkIn=...&checkOut=...
router.get('/:id/availability', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { checkIn, checkOut } = req.query;
    const room = await prisma.room.findUnique({ where: { id } });
    if (!room) {
      return res.status(404).json({ error: 'Room not found.' });
    }

    if (!checkIn || !checkOut) {
      return res.status(400).json({ error: 'checkIn and checkOut dates are required.' });
    }

    const start = parseDateOnly(checkIn);
    const end = parseDateOnly(checkOut);
    if (!start || !end || end <= start) {
      return res.status(400).json({ error: 'Check-out date must be after check-in date.' });
    }

    if (room.status === 'MAINTENANCE') {
      return res.json({ available: false, reason: 'Room is under maintenance.' });
    }

    const unavailableSet = await getAvailableRoomIds({ checkIn, checkOut });
    const available = !unavailableSet.has(room.id);
    res.json({
      available,
      nights: calculateNights(start, end),
      reason: available ? null : 'Room is already reserved for the selected dates.',
    });
  } catch (err) {
    next(err);
  }
});

export default router;
