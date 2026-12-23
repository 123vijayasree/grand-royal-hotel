import express from 'express';
import { z } from 'zod';
import prisma from '../config/db.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = express.Router();

const feedbackSchema = z.object({
  bookingId: z.coerce.number().int().positive().optional().nullable(),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().min(3, 'Please add a short headline').max(100),
  comment: z.string().min(10, 'Please share at least 10 characters of feedback').max(1000),
});

// GET /api/feedback/featured - Public testimonials for Home page
router.get('/featured', async (_req, res, next) => {
  try {
    const feedbacks = await prisma.feedback.findMany({
      where: { isFeatured: true },
      include: {
        user: { select: { name: true, customerId: true } },
        booking: { select: { room: { select: { name: true, category: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 6,
    });
    res.json({ feedbacks });
  } catch (err) {
    next(err);
  }
});

// GET /api/feedback/my
router.get('/my', authenticate, async (req, res, next) => {
  try {
    const feedbacks = await prisma.feedback.findMany({
      where: { userId: req.user.id },
      include: {
        booking: { select: { bookingCode: true, room: { select: { name: true, roomNumber: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ feedbacks });
  } catch (err) {
    next(err);
  }
});

// POST /api/feedback
router.post('/', authenticate, validateBody(feedbackSchema), async (req, res, next) => {
  try {
    const { bookingId, rating, title, comment } = req.validated;

    if (bookingId) {
      const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
      if (!booking || booking.userId !== req.user.id) {
        return res.status(403).json({ error: 'Selected booking does not belong to your account.' });
      }
    }

    const feedback = await prisma.feedback.create({
      data: {
        userId: req.user.id,
        bookingId: bookingId || null,
        rating,
        title: title.trim(),
        comment: comment.trim(),
        isFeatured: false,
      },
    });

    res.status(201).json({
      message: 'Thank you for sharing your Grand Royal experience.',
      feedback,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
