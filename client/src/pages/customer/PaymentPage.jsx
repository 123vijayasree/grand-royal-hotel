import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CreditCard, Landmark, Lock, ShieldCheck, Smartphone } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { formatCurrency, formatDate } from '../../utils/format.js';

export default function PaymentPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState('CARD');
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardHolder, setCardHolder] = useState('');
  const [expiry, setExpiry] = useState('09/28');
  const [cvv, setCvv] = useState('842');
  const [upiId, setUpiId] = useState('');
  const [bankName, setBankName] = useState('Royal Sovereign Bank');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/bookings/${bookingId}`)
      .then(({ data }) => {
        setBooking(data.booking);
        setCardHolder(data.booking.user?.name || '');
        if (data.booking.status !== 'PENDING_PAYMENT') {
          navigate(`/booking-confirmation/${data.booking.id}`, { replace: true });
        }
      })
      .catch((err) => toast.error(getApiError(err)))
      .finally(() => setLoading(false));
  }, [bookingId, navigate, toast]);

  const handlePay = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post(`/bookings/${bookingId}/pay`, {
        method,
        cardNumber,
        cardHolder,
        expiry,
        cvv,
        upiId,
        bankName,
      });
      toast.success(data.message);
      navigate(`/booking-confirmation/${bookingId}`);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="pt-28 min-h-screen bg-royal-cream">
        <LoadingSpinner label="Opening secure checkout..." />
      </div>
    );
  }
  if (!booking) return null;

  return (
    <div className="pt-28 pb-20 min-h-screen bg-royal-cream">
      <div className="max-w-5xl mx-auto px-5 sm:px-8">
        <div className="flex items-center gap-4 mb-10 text-[11px] uppercase tracking-[0.18em]">
          <span className="text-royal-muted">1. Reservation Details</span>
          <span className="h-px w-8 bg-royal-gold/50" />
          <span className="bg-royal-green text-royal-gold px-4 py-1.5 border border-royal-gold/40">
            2. Simulated Payment
          </span>
          <span className="h-px w-8 bg-royal-sand" />
          <span className="text-royal-muted">3. Confirmation &amp; Digital Key</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form onSubmit={handlePay} className="lg:col-span-7 card-luxury p-8 space-y-6">
            <div>
              <p className="eyebrow">Demo Payment Gateway</p>
              <h1 className="text-2xl font-light text-royal-green mt-1">
                Complete Payment &amp; Issue Key
              </h1>
              <div className="gold-divider mt-3" />
              <p className="text-xs text-royal-muted mt-3">
                Simulated checkout for Grand Royal — no real charge is processed.
              </p>
            </div>

            {error && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {error}
              </div>
            )}

            {/* Method Selector */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: 'CARD', label: 'Card', icon: CreditCard },
                { key: 'UPI', label: 'UPI', icon: Smartphone },
                { key: 'NET_BANKING', label: 'Net Banking', icon: Landmark },
              ].map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMethod(key)}
                  className={`flex flex-col items-center gap-2 py-4 px-2 border text-xs uppercase tracking-[0.16em] transition-all ${
                    method === key
                      ? 'bg-royal-green text-royal-gold border-royal-green'
                      : 'bg-white text-royal-green border-royal-sand hover:border-royal-gold'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {label}
                </button>
              ))}
            </div>

            {method === 'CARD' && (
              <div className="space-y-4">
                <div>
                  <label className="label-luxury">Cardholder Name *</label>
                  <input
                    required
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    className="input-luxury"
                  />
                </div>
                <div>
                  <label className="label-luxury">Card Number (Dummy Test Card) *</label>
                  <input
                    required
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="4242 4242 4242 4242"
                    className="input-luxury tracking-widest"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label-luxury">Expiry (MM/YY) *</label>
                    <input
                      required
                      value={expiry}
                      onChange={(e) => setExpiry(e.target.value)}
                      placeholder="09/28"
                      className="input-luxury"
                    />
                  </div>
                  <div>
                    <label className="label-luxury">CVV *</label>
                    <input
                      required
                      maxLength={4}
                      value={cvv}
                      onChange={(e) => setCvv(e.target.value)}
                      placeholder="123"
                      className="input-luxury"
                    />
                  </div>
                </div>
              </div>
            )}

            {method === 'UPI' && (
              <div>
                <label className="label-luxury">UPI ID *</label>
                <input
                  required
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="guest@royalupi"
                  className="input-luxury"
                />
              </div>
            )}

            {method === 'NET_BANKING' && (
              <div>
                <label className="label-luxury">Select Bank *</label>
                <select
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="input-luxury"
                >
                  <option>Royal Sovereign Bank</option>
                  <option>Global Heritage Bank</option>
                  <option>Private Reserve National</option>
                  <option>First Meridian Trust</option>
                </select>
              </div>
            )}

            <div className="flex items-start gap-3 p-4 bg-royal-cream border border-royal-sand text-xs text-royal-muted">
              <ShieldCheck className="w-5 h-5 text-royal-gold shrink-0 mt-0.5" />
              <p>
                Upon payment, Grand Royal automatically generates your unique 6-digit Smart Digital
                Lock PIN, stores only its bcrypt hash, and emails it privately to{' '}
                <strong className="text-royal-green">{booking.user?.email}</strong>.
              </p>
            </div>

            <button type="submit" disabled={submitting} className="btn-gold w-full">
              <Lock className="w-3.5 h-3.5" />
              {submitting
                ? 'Processing & Generating PIN...'
                : `Pay ${formatCurrency(booking.totalAmount)} & Confirm`}
            </button>
          </form>

          <div className="lg:col-span-5">
            <div className="card-luxury p-7 space-y-4">
              <p className="eyebrow">Booking Summary</p>
              <h3 className="text-lg font-medium text-royal-green">{booking.room?.name}</h3>
              <p className="text-xs text-royal-muted">
                Booking ID: <strong className="text-royal-green">{booking.bookingCode}</strong>
              </p>
              <div className="h-px bg-royal-sand" />
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-royal-muted">Room</span>
                  <span className="font-medium">Suite {booking.room?.roomNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-royal-muted">Check-In</span>
                  <span>{formatDate(booking.checkInDate)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-royal-muted">Check-Out</span>
                  <span>{formatDate(booking.checkOutDate)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-royal-muted">Guests</span>
                  <span>{booking.guests}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-royal-muted">Subtotal ({booking.nights} nights)</span>
                  <span>{formatCurrency(booking.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-royal-muted">Hospitality Tax (12%)</span>
                  <span>{formatCurrency(booking.taxes)}</span>
                </div>
                <div className="h-px bg-royal-gold/40 my-2" />
                <div className="flex justify-between text-base font-semibold text-royal-green">
                  <span>Total Payable</span>
                  <span>{formatCurrency(booking.totalAmount)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
