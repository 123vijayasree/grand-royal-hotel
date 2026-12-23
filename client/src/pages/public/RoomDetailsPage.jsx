import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BedDouble,
  Calendar,
  CheckCircle2,
  Compass,
  Eye,
  Layers,
  Maximize2,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import PanoramaViewer from '../../components/PanoramaViewer.jsx';
import {
  CATEGORY_LABELS,
  calculateNightsClient,
  formatCurrency,
  toDateInput,
} from '../../utils/format.js';
import { useToast } from '../../context/ToastContext.jsx';

export default function RoomDetailsPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [room, setRoom] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [showPanorama, setShowPanorama] = useState(false);

  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || toDateInput(2));
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || toDateInput(5));
  const [guests, setGuests] = useState(Number(searchParams.get('guests') || 2));
  const [availability, setAvailability] = useState(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/rooms/${id}`)
      .then(({ data }) => {
        setRoom(data.room);
        setReviews(data.reviews || []);
        setActiveImage(0);
      })
      .catch((err) => toast.error(getApiError(err, 'Room not found.')))
      .finally(() => setLoading(false));
  }, [id, toast]);

  const checkAvailability = async () => {
    setChecking(true);
    try {
      const { data } = await api.get(
        `/rooms/${id}/availability?checkIn=${checkIn}&checkOut=${checkOut}`
      );
      setAvailability(data);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setChecking(false);
    }
  };

  const handleBookNow = () => {
    const params = new URLSearchParams({
      checkIn,
      checkOut,
      guests: String(guests),
    });
    navigate(`/book/${room.id}?${params.toString()}`);
  };

  if (loading) {
    return (
      <div className="pt-28 min-h-screen bg-royal-cream">
        <LoadingSpinner label="Loading suite details..." />
      </div>
    );
  }

  if (!room) {
    return (
      <div className="pt-32 min-h-screen bg-royal-cream text-center px-5">
        <h2 className="text-2xl font-light text-royal-green">Suite Not Found</h2>
        <Link to="/rooms" className="btn-primary mt-6">
          Back to Rooms
        </Link>
      </div>
    );
  }

  const nights = calculateNightsClient(checkIn, checkOut);
  const estSubtotal = nights * room.pricePerNight;
  const estTaxes = estSubtotal * 0.12;
  const estTotal = estSubtotal + estTaxes;

  return (
    <div className="pt-24 pb-20 bg-royal-cream min-h-screen">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <Link
          to="/rooms"
          className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-royal-green/75 hover:text-royal-goldDark mb-6 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to All Suites
        </Link>

        {/* Title Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="eyebrow">{CATEGORY_LABELS[room.category]}</span>
              <span className="text-royal-sand">|</span>
              <span className="text-xs uppercase tracking-[0.18em] text-royal-muted">
                Suite {room.roomNumber}
              </span>
              <StatusBadge status={room.status} />
            </div>
            <h1 className="text-3xl sm:text-4xl font-light text-royal-green tracking-wide">
              {room.name}
            </h1>
            {room.tagline && <p className="text-sm text-royal-muted mt-2">{room.tagline}</p>}
          </div>
          <div className="text-left md:text-right">
            <p className="text-[10px] uppercase tracking-[0.2em] text-royal-muted">From</p>
            <p className="text-3xl font-medium text-royal-green">
              {formatCurrency(room.pricePerNight)}
              <span className="text-xs font-light text-royal-muted"> / night</span>
            </p>
          </div>
        </div>

        {/* Gallery / 360° Virtual Tour Switcher */}
        <div className="flex items-center gap-2 mb-4">
          <button
            type="button"
            onClick={() => setShowPanorama(false)}
            className={`px-4 py-2 text-[10px] font-medium uppercase tracking-[0.18em] border transition-colors ${
              !showPanorama
                ? 'bg-royal-green text-royal-gold border-royal-green'
                : 'bg-white text-royal-green border-royal-sand hover:border-royal-gold'
            }`}
          >
            Photo Gallery
          </button>
          <button
            type="button"
            onClick={() => setShowPanorama(true)}
            className={`flex items-center gap-1.5 px-4 py-2 text-[10px] font-medium uppercase tracking-[0.18em] border transition-colors ${
              showPanorama
                ? 'bg-royal-green text-royal-gold border-royal-green'
                : 'bg-white text-royal-green border-royal-sand hover:border-royal-gold'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            360° Virtual Tour
          </button>
        </div>

        {showPanorama ? (
          <div className="mb-12">
            <PanoramaViewer
              imageUrl={room.panoramaUrl || 'https://pannellum.org/images/alma.jpg'}
              title={`${room.name} — 360° Tour`}
            />
          </div>
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-12">
          <div className="lg:col-span-9 aspect-[16/10] bg-royal-deep overflow-hidden border border-royal-gold/30">
            <img
              src={room.images?.[activeImage] || room.images?.[0]}
              alt={room.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-3 flex lg:flex-col gap-3 overflow-x-auto lg:overflow-visible">
            {(room.images || []).map((img, i) => (
              <button
                key={img + i}
                type="button"
                onClick={() => setActiveImage(i)}
                className={`relative shrink-0 w-36 lg:w-full h-24 lg:h-[calc((100%-1.5rem)/3)] overflow-hidden border-2 transition-all ${
                  activeImage === i ? 'border-royal-gold' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img src={img} alt={`${room.name} view ${i + 1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
        )}

        {/* Details + Booking Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-10">
            {/* Specs bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-white border border-royal-sand p-6">
              <div>
                <Users className="w-4 h-4 text-royal-gold mb-2" />
                <p className="text-[10px] uppercase tracking-[0.18em] text-royal-muted">Guests</p>
                <p className="text-sm font-medium text-royal-green">Up to {room.capacity}</p>
              </div>
              <div>
                <Maximize2 className="w-4 h-4 text-royal-gold mb-2" />
                <p className="text-[10px] uppercase tracking-[0.18em] text-royal-muted">Area</p>
                <p className="text-sm font-medium text-royal-green">{room.sizeSqFt} sq ft</p>
              </div>
              <div>
                <BedDouble className="w-4 h-4 text-royal-gold mb-2" />
                <p className="text-[10px] uppercase tracking-[0.18em] text-royal-muted">Bedding</p>
                <p className="text-sm font-medium text-royal-green">{room.bedType}</p>
              </div>
              <div>
                <Layers className="w-4 h-4 text-royal-gold mb-2" />
                <p className="text-[10px] uppercase tracking-[0.18em] text-royal-muted">Floor</p>
                <p className="text-sm font-medium text-royal-green">Level {room.floor}</p>
              </div>
            </div>

            <div>
              <h2 className="eyebrow mb-3">Suite Overview</h2>
              <div className="gold-divider mb-5" />
              <p className="text-sm leading-8 text-royal-ink/85 font-light">{room.description}</p>
              <p className="flex items-center gap-2 text-xs text-royal-goldDark mt-4 font-medium">
                <Eye className="w-4 h-4" />
                {room.viewType}
              </p>
            </div>

            <div>
              <h2 className="eyebrow mb-3">Curated Amenities</h2>
              <div className="gold-divider mb-5" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {(room.amenities || []).map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 bg-white border border-royal-sand px-4 py-3 text-xs text-royal-green"
                  >
                    <CheckCircle2 className="w-4 h-4 text-royal-gold shrink-0" />
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-royal-green text-white p-6 border border-royal-gold/40 flex items-start gap-4">
              <ShieldCheck className="w-7 h-7 text-royal-gold shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-medium tracking-wide text-royal-goldLight">
                  Smart Digital Lock Included
                </h3>
                <p className="text-xs text-white/75 leading-relaxed mt-1">
                  Upon confirmed payment, a unique 6-digit PIN is hashed and emailed privately to
                  you. It activates immediately after check-in verification and expires at
                  check-out.
                </p>
              </div>
            </div>

            {reviews.length > 0 && (
              <div>
                <h2 className="eyebrow mb-3">Guest Reflections</h2>
                <div className="gold-divider mb-5" />
                <div className="space-y-4">
                  {reviews.slice(0, 3).map((r) => (
                    <div key={r.id} className="bg-white border border-royal-sand p-5">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex gap-1 text-royal-gold">
                          {Array.from({ length: r.rating }).map((_, i) => (
                            <Star key={i} className="w-3 h-3 fill-royal-gold" />
                          ))}
                        </div>
                        <span className="text-[11px] font-medium text-royal-green">
                          {r.user?.name}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-royal-green mb-1">{r.title}</p>
                      <p className="text-xs text-royal-muted leading-relaxed">{r.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sticky Booking Card */}
          <div className="lg:col-span-5">
            <div className="card-luxury p-7 sticky top-28 border-royal-gold/40">
              <p className="eyebrow mb-1">Reserve This Suite</p>
              <h3 className="text-xl font-medium text-royal-green mb-5">{room.name}</h3>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label-luxury flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-royal-gold" /> Check-In
                    </label>
                    <input
                      type="date"
                      min={toDateInput(0)}
                      value={checkIn}
                      onChange={(e) => {
                        setCheckIn(e.target.value);
                        setAvailability(null);
                      }}
                      className="input-luxury py-2.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="label-luxury flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-royal-gold" /> Check-Out
                    </label>
                    <input
                      type="date"
                      min={checkIn}
                      value={checkOut}
                      onChange={(e) => {
                        setCheckOut(e.target.value);
                        setAvailability(null);
                      }}
                      className="input-luxury py-2.5 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="label-luxury">Number of Guests</label>
                  <select
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                    className="input-luxury py-2.5 text-xs"
                  >
                    {Array.from({ length: room.capacity }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'Guest' : 'Guests'}
                      </option>
                    ))}
                  </select>
                </div>

                {nights > 0 && (
                  <div className="bg-royal-cream border border-royal-sand p-4 space-y-2 text-xs">
                    <div className="flex justify-between text-royal-muted">
                      <span>
                        {formatCurrency(room.pricePerNight)} × {nights} night{nights > 1 ? 's' : ''}
                      </span>
                      <span>{formatCurrency(estSubtotal)}</span>
                    </div>
                    <div className="flex justify-between text-royal-muted">
                      <span>Luxury Hospitality Tax (12%)</span>
                      <span>{formatCurrency(estTaxes)}</span>
                    </div>
                    <div className="h-px bg-royal-sand my-1" />
                    <div className="flex justify-between font-semibold text-royal-green text-sm">
                      <span>Estimated Total</span>
                      <span>{formatCurrency(estTotal)}</span>
                    </div>
                  </div>
                )}

                {availability && (
                  <div
                    className={`p-3 text-xs border ${
                      availability.available
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {availability.available
                      ? `Available for your ${availability.nights}-night stay!`
                      : availability.reason}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={checkAvailability}
                    disabled={checking || nights < 1}
                    className="btn-outline-dark py-3"
                  >
                    {checking ? 'Checking...' : 'Check Dates'}
                  </button>
                  <button
                    type="button"
                    onClick={handleBookNow}
                    disabled={nights < 1 || room.status === 'MAINTENANCE'}
                    className="btn-gold py-3"
                  >
                    Proceed to Book
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
