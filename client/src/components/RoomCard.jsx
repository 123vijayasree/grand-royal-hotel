import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Maximize2, Users } from 'lucide-react';
import { CATEGORY_LABELS, formatCurrency } from '../utils/format.js';

export default function RoomCard({ room, queryString = '' }) {
  const primaryImage =
    room.images?.[0] ||
    'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80';

  return (
    <article className="group bg-white border border-royal-sand/80 hover:border-royal-gold/70 transition-all duration-500 shadow-card hover:shadow-luxury flex flex-col overflow-hidden">
      <Link
        to={`/rooms/${room.id}${queryString}`}
        className="relative aspect-[4/3] overflow-hidden bg-royal-deep block"
      >
        <img
          src={primaryImage}
          alt={room.name}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-royal-deep/60 via-transparent to-transparent opacity-80" />
        <span className="absolute top-4 left-4 bg-royal-green/90 backdrop-blur-sm text-royal-gold border border-royal-gold/40 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.2em]">
          {CATEGORY_LABELS[room.category] || room.category}
        </span>
        <span className="absolute bottom-4 left-4 text-white text-[11px] tracking-[0.18em] uppercase font-medium">
          Suite {room.roomNumber}
        </span>
        <span className="absolute bottom-4 right-4 bg-white/95 text-royal-green px-3 py-1 text-xs font-semibold">
          {formatCurrency(room.pricePerNight)}
          <span className="font-normal text-[10px] text-royal-muted"> / night</span>
        </span>
      </Link>

      <div className="p-6 flex flex-col flex-1">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="text-lg font-medium text-royal-green group-hover:text-royal-goldDark transition-colors leading-snug">
            {room.name}
          </h3>
        </div>
        <p className="text-xs text-royal-muted leading-relaxed line-clamp-2 mb-5">
          {room.tagline || room.description}
        </p>

        <div className="flex items-center gap-5 text-[11px] text-royal-green/80 border-t border-royal-sand pt-4 mb-5 mt-auto">
          <span className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-royal-gold" />
            Up to {room.capacity} Guests
          </span>
          <span className="flex items-center gap-1.5">
            <Maximize2 className="w-3.5 h-3.5 text-royal-gold" />
            {room.sizeSqFt} sq ft
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <Link
            to={`/rooms/${room.id}${queryString}`}
            className="text-[11px] font-medium uppercase tracking-[0.18em] text-royal-green hover:text-royal-goldDark flex items-center gap-1.5 transition-colors"
          >
            View Details
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            to={`/book/${room.id}${queryString}`}
            className="bg-royal-green text-white hover:bg-royal-gold hover:text-royal-green px-4 py-2 text-[10px] font-medium uppercase tracking-[0.18em] transition-colors"
          >
            Book Now
          </Link>
        </div>
      </div>
    </article>
  );
}
