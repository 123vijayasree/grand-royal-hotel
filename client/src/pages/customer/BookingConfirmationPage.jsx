import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, KeyRound, MailCheck, ShieldCheck } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatCurrency, formatDate } from '../../utils/format.js';

export default function BookingConfirmationPage() {
  const { bookingId } = useParams();
  const toast = useToast();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/bookings/${bookingId}`)
      .then(({ data }) => setBooking(data.booking))
      .catch((err) => toast.error(getApiError(err)))
      .finally(() => setLoading(false));
  }, [bookingId, toast]);

  if (loading) {
    return (
      <div className="pt-28 min-h-screen bg-royal-cream">
        <LoadingSpinner label="Retrieving confirmation..." />
      </div>
    );
  }
  if (!booking) return null;

  return (
    <div className="pt-28 pb-20 min-h-screen bg-royal-cream">
      <div className="max-w-3xl mx-auto px-5 sm:px-8">
        <div className="bg-white border border-royal-gold/50 shadow-luxury overflow-hidden">
          <div className="bg-royal-green text-white p-10 text-center border-b-2 border-royal-gold">
            <CheckCircle2 className="w-12 h-12 text-royal-gold mx-auto mb-4" strokeWidth={1.5} />
            <p className="eyebrow">Reservation Confirmed</p>
            <h1 className="text-3xl font-light tracking-wide mt-2">
              We Await Your Arrival, {booking.user?.name}
            </h1>
            <div className="gold-divider-center mt-5" />
          </div>

          <div className="p-8 sm:p-10 space-y-8">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-royal-cream border border-royal-sand p-5">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-royal-muted">
                  Customer ID
                </p>
                <p className="text-xs font-semibold text-royal-green mt-1">
                  {booking.user?.customerId}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-royal-muted">
                  Booking ID
                </p>
                <p className="text-xs font-semibold text-royal-green mt-1">
                  {booking.bookingCode}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-royal-muted">Suite</p>
                <p className="text-xs font-semibold text-royal-green mt-1">
                  Room {booking.room?.roomNumber}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-royal-muted">
                  Total Paid
                </p>
                <p className="text-xs font-semibold text-royal-green mt-1">
                  {formatCurrency(booking.totalAmount)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="flex justify-between border-b border-royal-sand pb-3">
                <span className="text-royal-muted">Suite Name</span>
                <span className="font-medium text-royal-green">{booking.room?.name}</span>
              </div>
              <div className="flex justify-between border-b border-royal-sand pb-3">
                <span className="text-royal-muted">Payment Ref</span>
                <span className="font-medium text-royal-green">
                  {booking.payment?.transactionRef || '—'}
                </span>
              </div>
              <div className="flex justify-between border-b border-royal-sand pb-3">
                <span className="text-royal-muted">Check-In</span>
                <span className="font-medium text-royal-green">
                  {formatDate(booking.checkInDate)} (from 2:00 PM)
                </span>
              </div>
              <div className="flex justify-between border-b border-royal-sand pb-3">
                <span className="text-royal-muted">Check-Out</span>
                <span className="font-medium text-royal-green">
                  {formatDate(booking.checkOutDate)} (by 12:00 PM)
                </span>
              </div>
            </div>

            {/* Smart Lock Security Callout - NEVER shows PIN */}
            <div className="bg-royal-green text-white p-6 border border-royal-gold/40 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <MailCheck className="w-6 h-6 text-royal-gold shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-medium text-royal-goldLight">
                      Smart Digital Lock PIN Dispatched Privately
                    </h3>
                    <p className="text-xs text-white/75 leading-relaxed mt-1">
                      For your protection, your 6-digit PIN is{' '}
                      <strong className="text-white">never displayed on any screen</strong> and is
                      stored solely as a cryptographic hash. It has been dispatched to{' '}
                      <strong className="text-white">{booking.user?.email}</strong>.
                    </p>
                  </div>
                </div>
                <StatusBadge status={booking.smartLock?.pinDeliveryStatus || 'PENDING'} />
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-3 border-t border-royal-gold/20 text-[11px] uppercase tracking-[0.16em]">
                <span className="flex items-center gap-1.5 text-royal-goldLight">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Lock Status: {booking.smartLock?.status || 'INACTIVE'}
                </span>
                <span className="text-white/70">
                  Activates after check-in verification · Expires at check-out
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <Link to="/my-bookings" className="btn-primary">
                Go to My Bookings
              </Link>
              <Link
                to={`/door-simulator?bookingCode=${encodeURIComponent(booking.bookingCode)}`}
                className="btn-gold"
              >
                <KeyRound className="w-3.5 h-3.5" />
                Open Door Simulator
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
