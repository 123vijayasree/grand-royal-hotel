import express from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import prisma from '../config/db.js';
import { authenticate, signToken } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { formatCustomerId, serializeUser } from '../utils/helpers.js';
import { sendPasswordResetEmail } from '../services/email.service.js';

const router = express.Router();

const registerSchema = z.object({
  name: z.string().min(2, 'Full name must be at least 2 characters').max(80),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().min(7, 'Please enter a valid phone number').max(20).optional().or(z.literal('')),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  idProofType: z.string().max(40).optional().or(z.literal('')),
  idProofNumber: z.string().max(50).optional().or(z.literal('')),
  address: z.string().max(200).optional().or(z.literal('')),
});

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  expectedRole: z.enum(['CUSTOMER', 'RECEPTIONIST', 'ADMIN']).optional(),
});

const forgotSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

const resetSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  token: z.string().min(10, 'Invalid reset token'),
  newPassword: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

const profileSchema = z.object({
  name: z.string().min(2).max(80),
  phone: z.string().max(20).optional().or(z.literal('')),
  idProofType: z.string().max(40).optional().or(z.literal('')),
  idProofNumber: z.string().max(50).optional().or(z.literal('')),
  address: z.string().max(200).optional().or(z.literal('')),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters').max(100),
});

router.post('/register', validateBody(registerSchema), async (req, res, next) => {
  try {
    const { name, email, phone, password, idProofType, idProofNumber, address } = req.validated;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return res.status(409).json({ error: 'This email is already registered, please log in' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const totalUsers = await prisma.user.count();
    let customerId = formatCustomerId(totalUsers + 1);
    let suffix = 1;
    while (await prisma.user.findUnique({ where: { customerId } })) {
      suffix += 1;
      customerId = formatCustomerId(totalUsers + suffix);
    }

    const user = await prisma.user.create({
      data: {
        customerId,
        name: name.trim(),
        email: normalizedEmail,
        phone: phone?.trim() || null,
        passwordHash,
        role: 'CUSTOMER',
        idProofType: idProofType?.trim() || null,
        idProofNumber: idProofNumber?.trim() || null,
        address: address?.trim() || null,
      },
    });

    const token = signToken(user);
    res.status(201).json({
      message: 'Welcome to Grand Royal. Your account has been created.',
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password, expectedRole } = req.validated;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (expectedRole && user.role !== expectedRole) {
      const portalMap = {
        CUSTOMER: 'Customer',
        RECEPTIONIST: 'Receptionist',
        ADMIN: 'Admin',
      };
      return res.status(403).json({
        error: `This portal is reserved for ${portalMap[expectedRole]} accounts. Please use the ${portalMap[user.role]} Login page.`,
      });
    }

    const token = signToken(user);
    res.json({
      message: `Welcome back, ${user.name}.`,
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, async (req, res) => {
  res.json({ user: serializeUser(req.user) });
});

router.put('/profile', authenticate, validateBody(profileSchema), async (req, res, next) => {
  try {
    const { name, phone, idProofType, idProofNumber, address } = req.validated;
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        name: name.trim(),
        phone: phone?.trim() || null,
        idProofType: idProofType?.trim() || null,
        idProofNumber: idProofNumber?.trim() || null,
        address: address?.trim() || null,
      },
    });
    res.json({ message: 'Profile updated successfully.', user: serializeUser(updated) });
  } catch (err) {
    next(err);
  }
});

router.put('/change-password', authenticate, validateBody(changePasswordSchema), async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.validated;
    const valid = await bcrypt.compare(currentPassword, req.user.passwordHash);
    if (!valid) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: req.user.id },
      data: { passwordHash },
    });
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password', validateBody(forgotSchema), async (req, res, next) => {
  try {
    const normalizedEmail = req.validated.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

    // Always return generic success message to prevent email enumeration
    if (user) {
      const resetToken = crypto.randomBytes(24).toString('hex');
      const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
      const resetTokenExpiry = new Date(Date.now() + 30 * 60 * 1000);

      await prisma.user.update({
        where: { id: user.id },
        data: { resetTokenHash, resetTokenExpiry },
      });

      await sendPasswordResetEmail({ user, resetToken });
    }

    res.json({
      message:
        'If an account exists with that email address, a password reset link has been sent.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', validateBody(resetSchema), async (req, res, next) => {
  try {
    const { email, token, newPassword } = req.validated;
    const normalizedEmail = email.trim().toLowerCase();
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const user = await prisma.user.findFirst({
      where: {
        email: normalizedEmail,
        resetTokenHash: tokenHash,
        resetTokenExpiry: { gt: new Date() },
      },
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired password reset link.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetTokenHash: null,
        resetTokenExpiry: null,
      },
    });

    res.json({ message: 'Your password has been reset successfully. You may now sign in.' });
  } catch (err) {
    next(err);
  }
});

export default router;
