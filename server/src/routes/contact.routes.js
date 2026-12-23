import express from 'express';
import { z } from 'zod';
import prisma from '../config/db.js';
import { validateBody } from '../middleware/validate.js';
import { sendContactReplyEmail } from '../services/email.service.js';

const router = express.Router();

const contactSchema = z.object({
  name: z.string().min(2, 'Name is required').max(80),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().max(25).optional().or(z.literal('')),
  subject: z.string().min(3, 'Subject is required').max(120),
  message: z.string().min(10, 'Please enter at least 10 characters').max(1500),
});

router.post('/', validateBody(contactSchema), async (req, res, next) => {
  try {
    const { name, email, phone, subject, message } = req.validated;
    const inquiry = await prisma.contactInquiry.create({
      data: {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone?.trim() || null,
        subject: subject.trim(),
        message: message.trim(),
      },
    });

    await prisma.notification.create({
      data: {
        recipientRole: 'ALL_STAFF',
        type: 'CONTACT_INQUIRY',
        severity: 'INFO',
        title: `New Inquiry: ${subject.trim()}`,
        message: `From ${name.trim()} (${email.trim()}) — "${message.trim().slice(0, 120)}"`,
      },
    });

    await sendContactReplyEmail({ inquiry });

    res.status(201).json({
      message: 'Thank you for reaching out. Our concierge team will reply shortly.',
      inquiry,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
