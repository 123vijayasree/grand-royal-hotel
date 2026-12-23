import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Calendar, ShieldCheck, Users } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import {
  CATEGORY_LABELS,
  calculateNightsClient,
  formatCurrency,
  toDateInput,
} from '../../utils/format.js';

export default function BookingPage() {
  const { roomId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || toDateInput(2));
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || toDateInput(5));
  const [guests, setGuests] = useState(Number(searchParams.get('guests') || 2));
  const [specialRequests, setSpecialRequests] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/rooms/${roomId}`)
      .then(({ data }) => {
        setRoom(data.room);
        if (guests > data.room.capacity) setGuests(data.room.capacity);
      })
      .catch((err) => toast.error(getApiError(err, 'Room not found.')))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (checkOut <= checkIn) {
      setError('Check-out date must be after check-in date.');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/bookings', {
        roomId: Number(roomId),
        checkIn,
        checkOut,
        guests,
        specialRequests,
      });
      toast.success('Reservation held! Complete payment to confirm.');
      navigate(`/payment/${data.booking.id}`);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="pt-28 min-h-screen bg-royal-cream">
        <LoadingSpinner label="Preparing reservation..." />
      </div>
    );
  }
  if (!room) {
    return (
      <div className="pt-32 min-h-screen bg-royal-cream text-center">
        <p className="text-royal-green text-xl font-light">Suite not found.</p>
        <Link to="/rooms" className="btn-primary mt-6">
          Browse Rooms
        </Link>
      </div>
    );
  }

  const nights = calculateNightsClient(checkIn, checkOut);
  const subtotal = nights * room.pricePerNight;
  const taxes = subtotal * 0.12;
  const total = subtotal + taxes;

  return (
    <div className="pt-28 pb-20 min-h-screen bg-royal-cream">
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <Link
          to={`/rooms/${room.id}`}
          className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-royal-green/75 hover:text-royal-goldDark mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Suite
        </Link>

        {/* Step Indicator */}
        <div className="flex items-center gap-4 mb-10 text-[11px] uppercase tracking-[0.18em]">
          <span className="bg-royal-green text-royal-gold px-4 py-1.5 border border-royal-gold/40">
            1. Reservation Details
          </span>
          <span className="h-px w-8 bg-royal-gold/50" />
          <span className="text-royal-muted">2. Payment</span>
          <span className="h-px w-8 bg-royal-sand" />
          <span className="text-royal-muted">3. Confirmation &amp; Digital Key</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form onSubmit={handleSubmit} className="lg:col-span-7 card-luxury p-8 space-y-6">
            <div>
              <p className="eyebrow">Step 01</p>
              <h1 className="text-2xl font-light text-royal-green mt-1">
                Complete Your Reservation
              </h1>
              <div className="gold-divider mt-3" />
            </div>

            {error && (
              <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {error}
              </div>
            )}

            {/* Guest Snapshot */}
            <div className="bg-royal-cream border border-royal-sand p-5 text-xs grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-royal-muted">Guest</p>
                <p className="font-medium text-royal-green mt-1">{user?.name}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-royal-muted">
                  Customer ID
                </p>
                <p className="font-semibold text-royal-green mt-1">{user?.customerId}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-royal-muted">
                  Private PIN Email
                </p>
                <p className="font-medium text-royal-green mt-1 truncate">{user?.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="label-luxury flex items-center gap-1.5">
                  <Calendar className="w-3 h-3 text-royal-gold" /> Check-In Date *
                </label>
                <input
                  type="date"
                  required
                  min={toDateInput(0)}
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div>
                <label className="label-luxury flex items-center gap-1.5">
                  <Calendar className="w-3 h-3 text-royal-gold" /> Check-Out Date *
                </label>
                <input
                  type="date"
                  required
                  min={checkIn}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="input-luxury"
                />
              </div>
            </div>

            <div>
              <label className="label-luxury flex items-center gap-1.5">
                <Users className="w-3 h-3 text-royal-gold" /> Number of Guests *
              </label>
              <select
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="input-luxury"
              >
                {Array.from({ length: room.capacity }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'Guest' : 'Guests'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-luxury">Special Requests (Optional)</label>
              <textarea
                rows={4}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Airport transfer time, pillow preference, celebration setup, dietary notes..."
                className="input-luxury"
              />
            </div>

            <div className="flex items-start gap-3 p-4 bg-royal-green/5 border border-royal-gold/30 text-xs text-royal-green">
              <ShieldCheck className="w-5 h-5 text-royal-gold shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Dates are atomically checked against live reservations to guarantee zero double
                bookings. After payment, your unique 6-digit Smart Digital Lock PIN will be emailed
                exclusively to <strong>{user?.email}</strong>.
              </p>
            </div>

            <button type="submit" disabled={submitting || nights < 1} className="btn-gold w-full">
              {submitting ? 'Holding Suite...' : 'Continue to Payment'}
            </button>
          </form>

          {/* Summary Sidebar */}
          <div className="lg:col-span-5">
            <div className="card-luxury overflow-hidden sticky top-28">
              <img
                src={room.images?.[0]}
                alt={room.name}
                className="w-full h-52 object-cover"
              />
              <div className="p-6 space-y-4">
                <div>
                  <p className="eyebrow">{CATEGORY_LABELS[room.category]}</p>
                  <h3 className="text-xl font-medium text-royal-green mt-1">{room.name}</h3>
                  <p className="text-xs text-royal-muted">Suite {room.roomNumber} · {room.viewType}</p>
                </div>

                <div className="h-px bg-royal-sand" />

                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-royal-muted">Nightly Rate</span>
                    <span className="font-medium text-royal-green">
                      {formatCurrency(room.pricePerNight)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-royal-muted">Stay Duration</span>
                    <span className="font-medium text-royal-green">
                      {nights} night{nights !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-royal-muted">Subtotal</span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-royal-muted">Taxes &amp; Levies (12%)</span>
                    <span>{formatCurrency(taxes)}</span>
                  </div>
                  <div className="h-px bg-royal-gold/40 my-2" />
                  <div className="flex justify-between text-base font-semibold text-royal-green">
                    <span>Total Due</span>
                    <span>{formatCurrency(total)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
