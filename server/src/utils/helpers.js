import crypto from 'crypto';

export function formatCustomerId(seq) {
  return `GR-CUST-${String(seq).padStart(4, '0')}`;
}

export function formatBookingCode(seq, year = new Date().getFullYear()) {
  return `GR-BK-${year}-${String(seq).padStart(4, '0')}`;
}

export function generateTransactionRef() {
  const token = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `GR-TXN-${Date.now().toString().slice(-6)}-${token}`;
}

export function generateSixDigitPin() {
  return String(crypto.randomInt(100000, 1000000));
}

export function parseDateOnly(value) {
  if (value instanceof Date) {
    return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
  }
  const str = String(value).slice(0, 10);
  const [y, m, d] = str.split('-').map(Number);
  if (!y || !m || !d) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function calculateNights(checkIn, checkOut) {
  const start = parseDateOnly(checkIn);
  const end = parseDateOnly(checkOut);
  if (!start || !end) return 0;
  const diff = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
  return Math.round(diff);
}

export const TAX_RATE = 0.12; // 12% luxury hospitality tax

export function calculatePricing(pricePerNight, nights) {
  const subtotal = Math.round(pricePerNight * nights * 100) / 100;
  const taxes = Math.round(subtotal * TAX_RATE * 100) / 100;
  const totalAmount = Math.round((subtotal + taxes) * 100) / 100;
  return { subtotal, taxes, totalAmount };
}

export function calculateRefundPolicy(checkInDate, totalAmount) {
  const now = parseDateOnly(new Date());
  const checkIn = parseDateOnly(checkInDate);
  const daysUntil = Math.round((checkIn.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  let refundPercent = 0;
  if (daysUntil >= 7) refundPercent = 100;
  else if (daysUntil >= 3) refundPercent = 75;
  else if (daysUntil >= 1) refundPercent = 50;
  else refundPercent = 0;
  const refundAmount = Math.round(((totalAmount * refundPercent) / 100) * 100) / 100;
  return { daysUntil, refundPercent, refundAmount };
}

export function safeJsonParse(str, fallback = []) {
  if (!str) return fallback;
  if (Array.isArray(str)) return str;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

export function serializeUser(user) {
  if (!user) return null;
  const { passwordHash, resetTokenHash, resetTokenExpiry, ...rest } = user;
  return rest;
}

export function serializeRoom(room) {
  if (!room) return null;
  return {
    ...room,
    amenities: safeJsonParse(room.amenities, []),
    images: safeJsonParse(room.images, []),
  };
}

/**
 * STRICT ZERO-EXPOSURE SERIALIZER:
 * Never includes pinHash (and no plaintext PIN ever exists in the DB).
 */
export function serializeSmartLock(lock) {
  if (!lock) return null;
  const { pinHash, ...safe } = lock;
  return safe;
}

export function serializeBooking(booking) {
  if (!booking) return null;
  return {
    ...booking,
    user: booking.user ? serializeUser(booking.user) : undefined,
    verifiedBy: booking.verifiedBy ? serializeUser(booking.verifiedBy) : undefined,
    room: booking.room ? serializeRoom(booking.room) : undefined,
    smartLock: booking.smartLock ? serializeSmartLock(booking.smartLock) : undefined,
  };
}

export const ACTIVE_BOOKING_STATUSES = ['PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN'];

export const CATEGORY_LABELS = {
  DELUXE: 'Deluxe Room',
  PREMIUM: 'Premium Room',
  LUXURY_SUITE: 'Luxury Suite',
};

export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export function csvEscape(value) {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
