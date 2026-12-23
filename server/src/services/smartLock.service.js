import bcrypt from 'bcryptjs';
import prisma from '../config/db.js';
import { generateSixDigitPin, serializeSmartLock } from '../utils/helpers.js';
import { sendEmergencyLockoutEmail, sendSmartLockPinEmail } from './email.service.js';
import { AppError } from '../middleware/errorHandler.js';

const MAX_FAILED_ATTEMPTS = 3;

export async function createOrRegenerateSmartLock({
  booking,
  room,
  user,
  isReset = false,
  actor = null,
  activateIfCheckedIn = false,
}) {
  const plainPin = generateSixDigitPin();
  const pinHash = await bcrypt.hash(plainPin, 10);

  const shouldBeActive =
    activateIfCheckedIn && booking.status === 'CHECKED_IN';

  const existing = await prisma.smartLock.findUnique({
    where: { bookingId: booking.id },
  });

  const mailResult = await sendSmartLockPinEmail({
    user,
    booking,
    room,
    pin: plainPin,
    isReset,
  });

  const pinDeliveryStatus = mailResult.sent ? 'SENT' : 'FAILED';
  const nextStatus = existing
    ? shouldBeActive
      ? 'ACTIVE'
      : booking.status === 'CHECKED_IN'
      ? 'ACTIVE'
      : 'INACTIVE'
    : 'INACTIVE';

  const smartLock = existing
    ? await prisma.smartLock.update({
        where: { id: existing.id },
        data: {
          roomId: room.id,
          pinHash,
          pinDeliveryStatus,
          pinDeliveryNote: mailResult.note,
          pinSentAt: mailResult.sentAt,
          status: nextStatus,
          doorState: 'LOCKED',
          failedAttempts: 0,
          lockedOutAt: null,
        },
      })
    : await prisma.smartLock.create({
        data: {
          bookingId: booking.id,
          roomId: room.id,
          pinHash,
          pinDeliveryStatus,
          pinDeliveryNote: mailResult.note,
          pinSentAt: mailResult.sentAt,
          status: 'INACTIVE',
          doorState: 'LOCKED',
          failedAttempts: 0,
        },
      });

  await prisma.lockAccessLog.create({
    data: {
      smartLockId: smartLock.id,
      bookingId: booking.id,
      roomId: room.id,
      eventType: isReset ? 'ADMIN_RESET' : 'PIN_GENERATED',
      actorRole: actor?.role || 'SYSTEM',
      actorEmail: actor?.email || 'system@grandroyal.com',
      details: isReset
        ? 'Admin regenerated a new 6-digit PIN hash, reset lockout counter, and triggered private email delivery.'
        : 'Generated hashed 6-digit Smart Digital Lock PIN (activates after check-in verification).',
    },
  });

  await prisma.lockAccessLog.create({
    data: {
      smartLockId: smartLock.id,
      bookingId: booking.id,
      roomId: room.id,
      eventType: 'PIN_EMAILED',
      actorRole: 'SYSTEM',
      actorEmail: 'mailer@grandroyal.com',
      details: mailResult.sent
        ? `PIN delivery status: SENT (${mailResult.mode}) to ${user.email}`
        : `PIN delivery status: FAILED (${mailResult.note})`,
    },
  });

  return serializeSmartLock(smartLock);
}

export async function activateSmartLockForCheckIn({ bookingId, actor }) {
  const lock = await prisma.smartLock.findUnique({ where: { bookingId } });
  if (!lock) return null;

  const updated = await prisma.smartLock.update({
    where: { id: lock.id },
    data: {
      status: 'ACTIVE',
      doorState: 'LOCKED',
      failedAttempts: 0,
      lockedOutAt: null,
    },
  });

  await prisma.lockAccessLog.create({
    data: {
      smartLockId: lock.id,
      bookingId: lock.bookingId,
      roomId: lock.roomId,
      eventType: 'PIN_ACTIVATED',
      actorRole: actor?.role || 'ADMIN',
      actorEmail: actor?.email,
      details: 'Guest identity verified and checked in. Smart Digital Lock PIN is now active.',
    },
  });

  return serializeSmartLock(updated);
}

export async function expireSmartLockForCheckOut({ bookingId, actor }) {
  const lock = await prisma.smartLock.findUnique({ where: { bookingId } });
  if (!lock) return null;

  const updated = await prisma.smartLock.update({
    where: { id: lock.id },
    data: {
      status: 'EXPIRED',
      doorState: 'LOCKED',
    },
  });

  await prisma.lockAccessLog.create({
    data: {
      smartLockId: lock.id,
      bookingId: lock.bookingId,
      roomId: lock.roomId,
      eventType: 'PIN_EXPIRED',
      actorRole: actor?.role || 'ADMIN',
      actorEmail: actor?.email,
      details: 'Guest checked out. Smart Digital Lock PIN expired and door secured.',
    },
  });

  return serializeSmartLock(updated);
}

export async function revokeSmartLockForCancellation({ bookingId, actor }) {
  const lock = await prisma.smartLock.findUnique({ where: { bookingId } });
  if (!lock) return null;

  const updated = await prisma.smartLock.update({
    where: { id: lock.id },
    data: {
      status: 'REVOKED',
      doorState: 'LOCKED',
    },
  });

  await prisma.lockAccessLog.create({
    data: {
      smartLockId: lock.id,
      bookingId: lock.bookingId,
      roomId: lock.roomId,
      eventType: 'PIN_REVOKED',
      actorRole: actor?.role || 'CUSTOMER',
      actorEmail: actor?.email,
      details: 'Booking cancelled. Smart Digital Lock PIN permanently revoked.',
    },
  });

  return serializeSmartLock(updated);
}

export async function verifyPinAttempt({ bookingCode, roomNumber, pin, user }) {
  let booking = null;
  if (bookingCode) {
    booking = await prisma.booking.findUnique({
      where: { bookingCode: bookingCode.trim().toUpperCase() },
      include: { room: true, user: true, smartLock: true },
    });
  } else if (roomNumber) {
    booking = await prisma.booking.findFirst({
      where: {
        room: { roomNumber: String(roomNumber).trim() },
        status: { in: ['CHECKED_IN', 'CONFIRMED'] },
      },
      orderBy: { createdAt: 'desc' },
      include: { room: true, user: true, smartLock: true },
    });
  }

  if (!booking || !booking.smartLock) {
    throw new AppError('No Smart Digital Lock record found for that booking or room.', 404);
  }

  // Ownership check if signed in as customer
  if (user && user.role === 'CUSTOMER' && booking.userId !== user.id) {
    throw new AppError('You are not authorized to access this room lock.', 403);
  }

  const lock = booking.smartLock;
  const room = booking.room;

  if (lock.status === 'LOCKED_OUT') {
    await prisma.lockAccessLog.create({
      data: {
        smartLockId: lock.id,
        bookingId: booking.id,
        roomId: room.id,
        eventType: 'ACCESS_DENIED_LOCKED_OUT',
        actorRole: user?.role || 'GUEST',
        actorEmail: user?.email || booking.user.email,
        details: 'Attempt rejected — door is in emergency lockout mode awaiting Admin reset.',
      },
    });
    return {
      granted: false,
      code: 'LOCKED_OUT',
      message: 'Door is LOCKED OUT due to 3 failed attempts. Security Admin has been alerted.',
      smartLock: serializeSmartLock(lock),
      remainingAttempts: 0,
    };
  }

  if (lock.status === 'EXPIRED' || lock.status === 'REVOKED' || booking.status === 'CHECKED_OUT' || booking.status === 'CANCELLED') {
    await prisma.lockAccessLog.create({
      data: {
        smartLockId: lock.id,
        bookingId: booking.id,
        roomId: room.id,
        eventType: 'ACCESS_DENIED_EXPIRED',
        actorRole: user?.role || 'GUEST',
        actorEmail: user?.email || booking.user.email,
        details: `PIN entry rejected — lock status is ${lock.status} (booking: ${booking.status}).`,
      },
    });
    return {
      granted: false,
      code: 'EXPIRED',
      message: 'This Smart Digital Lock PIN has expired or been revoked.',
      smartLock: serializeSmartLock(lock),
      remainingAttempts: 0,
    };
  }

  if (lock.status === 'INACTIVE' || booking.status !== 'CHECKED_IN') {
    await prisma.lockAccessLog.create({
      data: {
        smartLockId: lock.id,
        bookingId: booking.id,
        roomId: room.id,
        eventType: 'ACCESS_DENIED_INACTIVE',
        actorRole: user?.role || 'GUEST',
        actorEmail: user?.email || booking.user.email,
        details: 'PIN entry rejected — awaiting Receptionist/Admin check-in verification.',
      },
    });
    return {
      granted: false,
      code: 'INACTIVE',
      message:
        'Your PIN is not active yet. Please complete check-in verification at Reception to activate room access.',
      smartLock: serializeSmartLock(lock),
      remainingAttempts: MAX_FAILED_ATTEMPTS - lock.failedAttempts,
    };
  }

  const isMatch = await bcrypt.compare(String(pin), lock.pinHash);

  if (isMatch) {
    const updated = await prisma.smartLock.update({
      where: { id: lock.id },
      data: {
        doorState: 'UNLOCKED',
        failedAttempts: 0,
        lastUnlockedAt: new Date(),
      },
    });

    await prisma.lockAccessLog.create({
      data: {
        smartLockId: lock.id,
        bookingId: booking.id,
        roomId: room.id,
        eventType: 'ACCESS_GRANTED',
        actorRole: user?.role || 'GUEST',
        actorEmail: user?.email || booking.user.email,
        details: `Room ${room.roomNumber} unlocked successfully via verified 6-digit PIN.`,
      },
    });

    return {
      granted: true,
      code: 'UNLOCKED',
      message: `Access Granted — Welcome to Room ${room.roomNumber}, ${booking.user.name}.`,
      smartLock: serializeSmartLock(updated),
      remainingAttempts: MAX_FAILED_ATTEMPTS,
    };
  }

  // Wrong PIN attempt
  const nextFailures = lock.failedAttempts + 1;
  const triggersLockout = nextFailures >= MAX_FAILED_ATTEMPTS;

  const updated = await prisma.smartLock.update({
    where: { id: lock.id },
    data: {
      failedAttempts: nextFailures,
      doorState: 'LOCKED',
      status: triggersLockout ? 'LOCKED_OUT' : lock.status,
      lockedOutAt: triggersLockout ? new Date() : lock.lockedOutAt,
    },
  });

  await prisma.lockAccessLog.create({
    data: {
      smartLockId: lock.id,
      bookingId: booking.id,
      roomId: room.id,
      eventType: triggersLockout ? 'LOCKED_OUT' : 'ACCESS_DENIED_WRONG_PIN',
      actorRole: user?.role || 'GUEST',
      actorEmail: user?.email || booking.user.email,
      details: triggersLockout
        ? `3 consecutive wrong PIN attempts on Room ${room.roomNumber}. Emergency lockout engaged and Admin notified.`
        : `Incorrect PIN attempt (${nextFailures}/${MAX_FAILED_ATTEMPTS}) on Room ${room.roomNumber}.`,
    },
  });

  if (triggersLockout) {
    await prisma.notification.create({
      data: {
        recipientRole: 'ADMIN',
        type: 'EMERGENCY_LOCKOUT',
        severity: 'CRITICAL',
        title: `Emergency Lockout — Room ${room.roomNumber}`,
        message: `3 failed PIN attempts detected on booking ${booking.bookingCode} (${booking.user.name}). Door is locked out awaiting verification.`,
        bookingId: booking.id,
        roomId: room.id,
      },
    });

    await sendEmergencyLockoutEmail({ booking, room, user: booking.user });

    return {
      granted: false,
      code: 'LOCKED_OUT',
      message:
        '3 incorrect attempts! Emergency Lockout engaged. The Grand Royal Security Admin has been alerted immediately.',
      smartLock: serializeSmartLock(updated),
      remainingAttempts: 0,
    };
  }

  return {
    granted: false,
    code: 'WRONG_PIN',
    message: `Incorrect PIN. ${MAX_FAILED_ATTEMPTS - nextFailures} attempt(s) remaining before emergency lockout.`,
    smartLock: serializeSmartLock(updated),
    remainingAttempts: MAX_FAILED_ATTEMPTS - nextFailures,
  };
}
