import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import RoomCard from '../../components/RoomCard.jsx';
import SectionHeading from '../../components/SectionHeading.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { useToast } from '../../context/ToastContext.jsx';

const TABS = [
  { key: 'ALL', label: 'All Accommodations' },
  { key: 'DELUXE', label: 'Deluxe Rooms' },
  { key: 'PREMIUM', label: 'Premium Rooms' },
  { key: 'LUXURY_SUITE', label: 'Luxury Suites' },
];

export default function RoomsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = (searchParams.get('category') || 'ALL').toUpperCase();
  const [category, setCategory] = useState(initialCat);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    const paramCat = (searchParams.get('category') || 'ALL').toUpperCase();
    setCategory(paramCat);
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const query = category !== 'ALL' ? `?category=${category}` : '';
    api
      .get(`/rooms${query}`)
      .then(({ data }) => {
        if (active) setRooms(data.rooms);
      })
      .catch((err) => {
        if (active) toast.error(getApiError(err, 'Unable to load rooms.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, toast]);

  const handleSelectCategory = (key) => {
    setCategory(key);
    if (key === 'ALL') setSearchParams({});
    else setSearchParams({ category: key });
  };

  return (
    <div className="pt-20 min-h-screen bg-royal-cream">
      <section className="bg-royal-green text-white py-20 border-b border-royal-gold/30">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 text-center">
          <SectionHeading
            light
            eyebrow="Our Collection"
            title="Rooms &amp; Luxury Suites"
            subtitle="Every accommodation combines bespoke interiors, panoramic estate views, and private Smart Digital Lock access."
          />
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12">
        {/* Category Tabs + Search Shortcut */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-b border-royal-sand pb-6 mb-10">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => handleSelectCategory(t.key)}
                className={`px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.18em] border transition-all ${
                  category === t.key
                    ? 'bg-royal-green text-royal-gold border-royal-green'
                    : 'bg-white text-royal-green/80 border-royal-sand hover:border-royal-gold'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <Link
            to="/search"
            className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-royal-goldDark hover:text-royal-green transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filter by Dates &amp; Guests
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner label="Curating suites..." />
        ) : rooms.length === 0 ? (
          <div className="card-luxury p-16 text-center">
            <p className="text-royal-green text-lg font-light">
              No rooms found in this category.
            </p>
            <button
              type="button"
              onClick={() => handleSelectCategory('ALL')}
              className="btn-outline-dark mt-6"
            >
              Show All Suites
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {rooms.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
