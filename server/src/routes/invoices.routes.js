import express from 'express';
import PDFDocument from 'pdfkit';
import prisma from '../config/db.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// GET /api/invoices/:bookingId/pdf - Branded luxury PDF invoice (ZERO PIN exposure)
router.get('/:bookingId/pdf', authenticate, async (req, res, next) => {
  try {
    const bookingId = Number(req.params.bookingId);
    if (!Number.isInteger(bookingId)) {
      return res.status(400).json({ error: 'Invalid booking ID.' });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        room: true,
        user: true,
        payment: true,
      },
    });

    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (req.user.role === 'CUSTOMER' && booking.userId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const diningOrders = await prisma.roomServiceOrder.findMany({
      where: { bookingId: booking.id, status: { not: 'CANCELLED' } },
      include: { items: true },
      orderBy: { createdAt: 'asc' },
    });

    const diningTotal = diningOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const grandTotal = booking.totalAmount + diningTotal;

    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Grand-Royal-Invoice-${booking.bookingCode}.pdf"`
    );
    doc.pipe(res);

    // Header band (#102820 + #C5A46D border)
    doc.rect(0, 0, doc.page.width, 118).fill('#102820');
    doc.rect(0, 116, doc.page.width, 3).fill('#C5A46D');

    doc
      .fillColor('#C5A46D')
      .fontSize(9)
      .text('FIVE-STAR HOTEL & RESORT', 50, 32, { characterSpacing: 3 });
    doc
      .fillColor('#FFFFFF')
      .fontSize(26)
      .text('GRAND ROYAL', 50, 48, { characterSpacing: 3 });
    doc
      .fillColor('#D8BE8F')
      .fontSize(9)
      .text('1 Royal Sovereign Boulevard · concierge@grandroyal.com', 50, 82);

    doc
      .fillColor('#C5A46D')
      .fontSize(10)
      .text('TAX INVOICE', 400, 42, { align: 'right', width: 145 });
    doc
      .fillColor('#FFFFFF')
      .fontSize(12)
      .text(booking.bookingCode, 400, 58, { align: 'right', width: 145 });
    doc
      .fillColor('#D8BE8F')
      .fontSize(9)
      .text(`Issued: ${new Date().toISOString().slice(0, 10)}`, 400, 76, {
        align: 'right',
        width: 145,
      });

    // Guest & Stay Details
    let y = 148;
    doc.fillColor('#C5A46D').fontSize(8).text('BILLED TO', 50, y);
    doc.fillColor('#C5A46D').fontSize(8).text('RESERVATION SUMMARY', 320, y);
    y += 14;

    doc.fillColor('#102820').fontSize(11).text(booking.user.name, 50, y);
    doc.fillColor('#5D6661').fontSize(9);
    doc.text(`Customer ID: ${booking.user.customerId}`, 50, y + 16);
    doc.text(booking.user.email, 50, y + 30);
    if (booking.user.phone) doc.text(booking.user.phone, 50, y + 44);

    doc.fillColor('#102820').fontSize(10).text(`Suite ${booking.room.roomNumber} — ${booking.room.name}`, 320, y);
    doc.fillColor('#5D6661').fontSize(9);
    doc.text(`Check-In: ${new Date(booking.checkInDate).toISOString().slice(0, 10)}`, 320, y + 16);
    doc.text(`Check-Out: ${new Date(booking.checkOutDate).toISOString().slice(0, 10)}`, 320, y + 30);
    doc.text(`Guests: ${booking.guests} · Status: ${booking.status}`, 320, y + 44);

    // Line items table
    y += 80;
    doc.rect(50, y, 495, 24).fill('#F4EFE4');
    doc.fillColor('#102820').fontSize(8);
    doc.text('DESCRIPTION', 62, y + 8);
    doc.text('QTY', 330, y + 8, { width: 50, align: 'right' });
    doc.text('UNIT RATE', 390, y + 8, { width: 70, align: 'right' });
    doc.text('AMOUNT', 465, y + 8, { width: 70, align: 'right' });
    y += 32;

    const addRow = (desc, qty, unit, amount) => {
      doc.fillColor('#1A2420').fontSize(9).text(desc, 62, y, { width: 260 });
      doc.text(String(qty), 330, y, { width: 50, align: 'right' });
      doc.text(`$${Number(unit).toFixed(2)}`, 390, y, { width: 70, align: 'right' });
      doc.text(`$${Number(amount).toFixed(2)}`, 465, y, { width: 70, align: 'right' });
      y += 22;
      doc.moveTo(50, y - 4).lineTo(545, y - 4).strokeColor('#E8DFCF').lineWidth(0.5).stroke();
    };

    addRow(
      `${booking.room.name} (Room ${booking.room.roomNumber}) — Accommodation`,
      `${booking.nights} night(s)`,
      booking.pricePerNight,
      booking.subtotal
    );
    addRow('Luxury Hospitality Tax (12%)', '1', booking.taxes, booking.taxes);

    for (const order of diningOrders) {
      addRow(
        `In-Room Dining (${order.orderCode})`,
        order.items.reduce((s, i) => s + i.quantity, 0),
        order.totalAmount,
        order.totalAmount
      );
    }

    // Totals Box
    y += 18;
    doc.rect(325, y, 220, 62).fill('#FBF9F4').strokeColor('#C5A46D').lineWidth(1).stroke();
    doc.fillColor('#5D6661').fontSize(9).text('Payment Method', 340, y + 12);
    doc
      .fillColor('#102820')
      .text(booking.payment?.method || 'PENDING', 440, y + 12, { width: 92, align: 'right' });
    doc.fillColor('#102820').fontSize(12).text('GRAND TOTAL', 340, y + 34);
    doc
      .fillColor('#102820')
      .fontSize(13)
      .text(`$${grandTotal.toFixed(2)}`, 440, y + 33, { width: 92, align: 'right' });

    if (booking.payment?.transactionRef) {
      doc
        .fillColor('#5D6661')
        .fontSize(8)
        .text(`Transaction Ref: ${booking.payment.transactionRef} (${booking.payment.status})`, 50, y + 20);
    }

    // Security & Privacy Footer Note
    doc
      .fillColor('#5D6661')
      .fontSize(8)
      .text(
        'Note: For guest privacy and security, Smart Digital Lock PINs are never printed on invoices or displayed on screens.',
        50,
        doc.page.height - 80,
        { align: 'center', width: 495 }
      );
    doc
      .fillColor('#C5A46D')
      .fontSize(8)
      .text('THANK YOU FOR STAYING WITH GRAND ROYAL HOTEL & RESORT', 50, doc.page.height - 62, {
        align: 'center',
        width: 495,
      });

    doc.end();
  } catch (err) {
    next(err);
  }
});

export default router;
