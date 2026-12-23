import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { formatCurrency, formatDate } from '../../utils/format.js';

export default function CancellationPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [booking, setBooking] = useState(null);
  const [refundPreview, setRefundPreview] = useState(null);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get(`/bookings/${bookingId}`)
      .then(({ data }) => {
        setBooking(data.booking);
        setRefundPreview(data.refundPreview);
      })
      .catch((err) => toast.error(getApiError(err)))
      .finally(() => setLoading(false));
  }, [bookingId, toast]);

  const handleCancel = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post(`/bookings/${bookingId}/cancel`, { reason });
      toast.success(data.message);
      navigate('/my-bookings');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="pt-28 min-h-screen bg-royal-cream">
        <LoadingSpinner label="Loading cancellation policy..." />
      </div>
    );
  }
  if (!booking) return null;

  return (
    <div className="pt-28 pb-20 min-h-screen bg-royal-cream">
      <div className="max-w-2xl mx-auto px-5 sm:px-8">
        <Link
          to="/my-bookings"
          className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-royal-green/75 hover:text-royal-goldDark mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to My Bookings
        </Link>

        <div className="card-luxury p-8 sm:p-10 space-y-6">
          <div className="flex items-start gap-4">
            <AlertTriangle className="w-8 h-8 text-rose-700 shrink-0 mt-1" />
            <div>
              <p className="eyebrow">Reservation Cancellation</p>
              <h1 className="text-2xl font-light text-royal-green mt-1">
                Cancel Booking {booking.bookingCode}
              </h1>
              <p className="text-xs text-royal-muted mt-1">
                {booking.room?.name} · Suite {booking.room?.roomNumber} ({formatDate(booking.checkInDate)} →{' '}
                {formatDate(booking.checkOutDate)})
              </p>
            </div>
          </div>

          <div className="bg-royal-cream border border-royal-sand p-5 space-y-2 text-xs">
            <p className="font-semibold uppercase tracking-[0.16em] text-royal-green mb-2">
              Estimated Refund Policy
            </p>
            <div className="flex justify-between">
              <span className="text-royal-muted">7+ days before check-in</span>
              <span>100% Refund</span>
            </div>
            <div className="flex justify-between">
              <span className="text-royal-muted">3–6 days before check-in</span>
              <span>75% Refund</span>
            </div>
            <div className="flex justify-between">
              <span className="text-royal-muted">1–2 days before check-in</span>
              <span>50% Refund</span>
            </div>
            <div className="h-px bg-royal-gold/40 my-2" />
            <div className="flex justify-between font-semibold text-sm text-royal-green">
              <span>Your Estimated Refund ({refundPreview?.refundPercent ?? 0}%)</span>
              <span>
                {formatCurrency(
                  booking.payment?.status === 'PAID' ? refundPreview?.refundAmount ?? 0 : 0
                )}
              </span>
            </div>
          </div>

          <form onSubmit={handleCancel} className="space-y-5">
            <div>
              <label className="label-luxury">Reason for Cancellation *</label>
              <textarea
                required
                minLength={5}
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Please share why you need to cancel this reservation..."
                className="input-luxury"
              />
            </div>

            <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 p-3">
              Confirming cancellation permanently revokes your Smart Digital Lock PIN and releases
              Suite {booking.room?.roomNumber} back to availability.
            </p>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="bg-rose-700 text-white hover:bg-rose-800 px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] transition-colors disabled:opacity-50"
              >
                {submitting ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
              <Link to="/my-bookings" className="btn-outline-dark">
                Keep Reservation
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
