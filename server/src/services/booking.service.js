import prisma from '../config/db.js';
import {
  ACTIVE_BOOKING_STATUSES,
  calculateNights,
  calculatePricing,
  formatBookingCode,
  parseDateOnly,
} from '../utils/helpers.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Checks whether a room has any conflicting active booking in [checkIn, checkOut).
 * Overlap rule: existing.checkInDate < requested.checkOutDate AND existing.checkOutDate > requested.checkInDate
 */
export async function findRoomConflict(tx, { roomId, checkInDate, checkOutDate, excludeBookingId = null }) {
  return tx.booking.findFirst({
    where: {
      roomId: Number(roomId),
      id: excludeBookingId ? { not: Number(excludeBookingId) } : undefined,
      status: { in: ACTIVE_BOOKING_STATUSES },
      AND: [
        { checkInDate: { lt: checkOutDate } },
        { checkOutDate: { gt: checkInDate } },
      ],
    },
    select: {
      id: true,
      bookingCode: true,
      checkInDate: true,
      checkOutDate: true,
      status: true,
    },
  });
}

export async function getAvailableRoomIds({ checkIn, checkOut, excludeBookingId = null }) {
  const start = parseDateOnly(checkIn);
  const end = parseDateOnly(checkOut);
  if (!start || !end || end <= start) return null;

  const conflicts = await prisma.booking.findMany({
    where: {
      id: excludeBookingId ? { not: Number(excludeBookingId) } : undefined,
      status: { in: ACTIVE_BOOKING_STATUSES },
      AND: [{ checkInDate: { lt: end } }, { checkOutDate: { gt: start } }],
    },
    select: { roomId: true },
  });

  return new Set(conflicts.map((c) => c.roomId));
}

export async function createBookingAtomic({ user, roomId, checkIn, checkOut, guests, specialRequests }) {
  const checkInDate = parseDateOnly(checkIn);
  const checkOutDate = parseDateOnly(checkOut);
  const today = parseDateOnly(new Date());

  if (!checkInDate || !checkOutDate) {
    throw new AppError('Please provide valid check-in and check-out dates.', 400);
  }
  if (checkInDate < today) {
    throw new AppError('Check-in date cannot be in the past.', 400);
  }
  if (checkOutDate <= checkInDate) {
    throw new AppError('Check-out date must be after check-in date.', 400);
  }

  const nights = calculateNights(checkInDate, checkOutDate);
  if (nights > 60) {
    throw new AppError('Maximum single online reservation is 60 nights. Please contact our concierge.', 400);
  }

  return prisma.$transaction(async (tx) => {
    const room = await tx.room.findUnique({ where: { id: Number(roomId) } });
    if (!room) {
      throw new AppError('Selected room could not be found.', 404);
    }
    if (room.status === 'MAINTENANCE') {
      throw new AppError('This suite is currently undergoing scheduled maintenance.', 400);
    }
    if (Number(guests) < 1 || Number(guests) > room.capacity) {
      throw new AppError(
        `Room ${room.roomNumber} accommodates up to ${room.capacity} guest(s).`,
        400
      );
    }

    const conflict = await findRoomConflict(tx, {
      roomId: room.id,
      checkInDate,
      checkOutDate,
    });
    if (conflict) {
      throw new AppError(
        `Room ${room.roomNumber} is already reserved for the selected dates. Please choose alternative dates or another suite.`,
        409
      );
    }

    // Prevent the same customer from holding two overlapping active bookings for the same dates
    const userOverlap = await tx.booking.findFirst({
      where: {
        userId: user.id,
        status: { in: ACTIVE_BOOKING_STATUSES },
        AND: [
          { checkInDate: { lt: checkOutDate } },
          { checkOutDate: { gt: checkInDate } },
        ],
      },
      select: { bookingCode: true },
    });
    if (userOverlap) {
      throw new AppError(
        `You already have an overlapping reservation (${userOverlap.bookingCode}) for these dates. Please choose different dates or cancel it first.`,
        409
      );
    }

    const pricing = calculatePricing(room.pricePerNight, nights);
    const totalCount = await tx.booking.count();
    const bookingCode = formatBookingCode(totalCount + 1 + Math.floor(Math.random() * 0));

    // Guard against deleted booking count collisions
    let finalCode = bookingCode;
    let attempt = 1;
    while (await tx.booking.findUnique({ where: { bookingCode: finalCode } })) {
      attempt += 1;
      finalCode = formatBookingCode(totalCount + attempt);
    }

    const booking = await tx.booking.create({
      data: {
        bookingCode: finalCode,
        userId: user.id,
        roomId: room.id,
        checkInDate,
        checkOutDate,
        guests: Number(guests),
        nights,
        pricePerNight: room.pricePerNight,
        subtotal: pricing.subtotal,
        taxes: pricing.taxes,
        totalAmount: pricing.totalAmount,
        specialRequests: specialRequests?.trim() || null,
        status: 'PENDING_PAYMENT',
      },
      include: {
        room: true,
        user: true,
        payment: true,
        smartLock: true,
      },
    });

    return booking;
  });
}
