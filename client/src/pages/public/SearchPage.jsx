import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, Search, Users } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import RoomCard from '../../components/RoomCard.jsx';
import SectionHeading from '../../components/SectionHeading.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { toDateInput } from '../../utils/format.js';
import { useToast } from '../../context/ToastContext.jsx';

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || toDateInput(2));
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || toDateInput(5));
  const [guests, setGuests] = useState(Number(searchParams.get('guests') || 2));
  const [category, setCategory] = useState(searchParams.get('category') || 'ALL');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [rooms, setRooms] = useState([]);
  const [nights, setNights] = useState(0);
  const [loading, setLoading] = useState(true);

  const runSearch = useCallback(
    async (paramsObj) => {
      if (paramsObj.checkOut <= paramsObj.checkIn) {
        toast.error('Check-out date must be after check-in date.');
        return;
      }
      setLoading(true);
      try {
        const qs = new URLSearchParams({
          checkIn: paramsObj.checkIn,
          checkOut: paramsObj.checkOut,
          guests: String(paramsObj.guests),
          category: paramsObj.category,
        });
        if (paramsObj.maxPrice) qs.set('maxPrice', paramsObj.maxPrice);
        const { data } = await api.get(`/rooms?${qs.toString()}`);
        setRooms(data.rooms);
        setNights(data.nights || 0);
      } catch (err) {
        toast.error(getApiError(err));
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    runSearch({ checkIn, checkOut, guests, category, maxPrice });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    const qs = new URLSearchParams({
      checkIn,
      checkOut,
      guests: String(guests),
      category,
    });
    if (maxPrice) qs.set('maxPrice', maxPrice);
    setSearchParams(qs);
    runSearch({ checkIn, checkOut, guests, category, maxPrice });
  };

  const queryForCards = `?checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(
    checkOut
  )}&guests=${guests}`;

  return (
    <div className="pt-20 min-h-screen bg-royal-cream">
      <section className="bg-royal-green text-white py-16 border-b border-royal-gold/30">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <SectionHeading
            light
            eyebrow="Real-Time Availability"
            title="Search Your Ideal Suite"
            subtitle="Guaranteed double-booking protection — only rooms genuinely open across your entire stay are displayed."
          />

          <form
            onSubmit={handleSubmit}
            className="mt-10 bg-white text-royal-ink border border-royal-gold/40 p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 shadow-luxury"
          >
            <div>
              <label className="label-luxury flex items-center gap-1">
                <Calendar className="w-3 h-3 text-royal-gold" /> Check-In
              </label>
              <input
                type="date"
                required
                min={toDateInput(0)}
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="input-luxury py-2.5 text-xs"
              />
            </div>
            <div>
              <label className="label-luxury flex items-center gap-1">
                <Calendar className="w-3 h-3 text-royal-gold" /> Check-Out
              </label>
              <input
                type="date"
                required
                min={checkIn}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="input-luxury py-2.5 text-xs"
              />
            </div>
            <div>
              <label className="label-luxury flex items-center gap-1">
                <Users className="w-3 h-3 text-royal-gold" /> Guests
              </label>
              <select
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="input-luxury py-2.5 text-xs"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'Guest' : 'Guests'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-luxury">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-luxury py-2.5 text-xs"
              >
                <option value="ALL">All Types</option>
                <option value="DELUXE">Deluxe Room</option>
                <option value="PREMIUM">Premium Room</option>
                <option value="LUXURY_SUITE">Luxury Suite</option>
              </select>
            </div>
            <div>
              <label className="label-luxury">Max Price / Night</label>
              <input
                type="number"
                min="100"
                step="50"
                placeholder="Any"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="input-luxury py-2.5 text-xs"
              />
            </div>
            <div className="flex items-end">
              <button type="submit" className="btn-gold w-full py-3">
                <Search className="w-3.5 h-3.5" />
                Search
              </button>
            </div>
          </form>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12">
        <div className="flex items-center justify-between mb-8 border-b border-royal-sand pb-4">
          <p className="text-sm text-royal-green">
            <span className="font-semibold">{rooms.length}</span> available accommodation
            {rooms.length !== 1 ? 's' : ''}
            {nights > 0 ? ` for ${nights} night${nights > 1 ? 's' : ''}` : ''}
          </p>
          <p className="text-xs text-royal-muted">
            {checkIn} → {checkOut} · {guests} guest{guests > 1 ? 's' : ''}
          </p>
        </div>

        {loading ? (
          <LoadingSpinner label="Checking suite availability..." />
        ) : rooms.length === 0 ? (
          <div className="card-luxury p-16 text-center">
            <p className="text-lg font-light text-royal-green mb-2">
              No rooms match your dates and filters.
            </p>
            <p className="text-xs text-royal-muted">
              Try adjusting your dates, guest count, or selecting All Types.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {rooms.map((room) => (
              <RoomCard key={room.id} room={room} queryString={queryForCards} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
