import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Calendar,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Utensils,
  Waves,
} from 'lucide-react';
import api from '../../api/client.js';
import RoomCard from '../../components/RoomCard.jsx';
import SectionHeading from '../../components/SectionHeading.jsx';
import { toDateInput } from '../../utils/format.js';

const OFFERS = [
  {
    badge: 'Seasonal Privilege',
    title: 'The Sovereign Escape',
    subtitle: 'Stay 3 nights in any Luxury Suite and receive a complimentary fourth night.',
    perk: 'Includes Chauffeur Transfer & Spa Credit',
    image:
      'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=85',
    link: '/rooms?category=LUXURY_SUITE',
  },
  {
    badge: 'Wellness Retreat',
    title: 'Emerald Sanctuary Ritual',
    subtitle: 'Two-night Premium stay paired with holistic aromatherapy and private dining.',
    perk: 'Complimentary Breakfast & Late Check-Out',
    image:
      'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=85',
    link: '/rooms?category=PREMIUM',
  },
  {
    badge: 'Members Offer',
    title: 'First Light Breakfast',
    subtitle: 'Reserve directly for artisan morning dining served on your private balcony.',
    perk: 'Priority Early Check-In & Digital Key',
    image:
      'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1200&q=85',
    link: '/search',
  },
];

const HIGHLIGHTS = [
  {
    icon: KeyRound,
    title: 'Encrypted Smart Access',
    desc: 'Zero-exposure hashed 6-digit PINs delivered exclusively to your private inbox.',
  },
  {
    icon: Waves,
    title: 'Heated Infinity Pools',
    desc: 'Mirror-still lagoon terraces framed by olive groves and quiet private cabanas.',
  },
  {
    icon: Utensils,
    title: 'Michelin-Caliber Dining',
    desc: 'Seasonal tasting menus, sommelier cellar pairings, and 24-hour suite dining.',
  },
  {
    icon: Award,
    title: '24/7 Private Butler',
    desc: 'Unobtrusive white-glove hospitality tailored quietly around every schedule.',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [featuredRooms, setFeaturedRooms] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [checkIn, setCheckIn] = useState(toDateInput(2));
  const [checkOut, setCheckOut] = useState(toDateInput(5));
  const [guests, setGuests] = useState(2);
  const [category, setCategory] = useState('ALL');

  useEffect(() => {
    api
      .get('/rooms?featured=true')
      .then(({ data }) => setFeaturedRooms(data.rooms.slice(0, 3)))
      .catch(() => {});
    api
      .get('/feedback/featured')
      .then(({ data }) => setReviews(data.feedbacks.slice(0, 3)))
      .catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams({
      checkIn,
      checkOut,
      guests: String(guests),
      category,
    });
    navigate(`/search?${params.toString()}`);
  };

  return (
    <div>
      {/* FULL-SCREEN LUXURY HERO */}
      <section className="relative min-h-screen flex flex-col justify-center bg-royal-deep overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=2000&q=85"
          alt="Grand Royal Five-Star Resort"
          className="absolute inset-0 w-full h-full object-cover scale-[1.02]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-royal-deep/80 via-royal-green/55 to-royal-deep/90" />

        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pt-28 pb-16 w-full text-center">
          <p className="eyebrow text-royal-goldLight mb-5 animate-fade-in">
            Five-Star Heritage Sanctuary
          </p>
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-light text-white tracking-[0.06em] leading-[1.12] max-w-4xl mx-auto animate-fade-up">
            Quiet Majesty,
            <br />
            <span className="font-normal text-royal-gold">Unforgettable Stays</span>
          </h1>
          <div className="gold-divider-center my-7" />
          <p className="text-sm sm:text-base text-white/80 font-light max-w-2xl mx-auto leading-relaxed mb-10">
            Welcome to Grand Royal — an exclusive estate of botanical courtyards, private plunge
            suites, and encrypted Smart Digital Lock serenity tailored for modern royalty.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 mb-16">
            <Link to="/rooms" className="btn-gold">
              Explore Suites
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/about" className="btn-outline-gold text-white border-white/60 hover:border-royal-gold">
              Discover Our Estate
            </Link>
          </div>

          {/* Floating Quick Availability Search Bar */}
          <form
            onSubmit={handleSearch}
            className="max-w-5xl mx-auto bg-white/98 backdrop-blur-md border border-royal-gold/40 shadow-luxury p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-left"
          >
            <div>
              <label className="label-luxury flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-royal-gold" />
                Check-In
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
              <label className="label-luxury flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-royal-gold" />
                Check-Out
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
              <label className="label-luxury flex items-center gap-1.5">
                <Users className="w-3 h-3 text-royal-gold" />
                Guests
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
              <label className="label-luxury flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-royal-gold" />
                Suite Type
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-luxury py-2.5 text-xs"
              >
                <option value="ALL">All Categories</option>
                <option value="DELUXE">Deluxe Room</option>
                <option value="PREMIUM">Premium Room</option>
                <option value="LUXURY_SUITE">Luxury Suite</option>
              </select>
            </div>
            <div className="flex items-end">
              <button type="submit" className="btn-primary w-full py-3">
                Search Suites
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* BRAND INTRODUCTION */}
      <section className="py-24 bg-royal-cream">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-14 items-center">
          <div className="lg:col-span-6 relative">
            <div className="relative z-10 overflow-hidden shadow-luxury border border-royal-gold/30">
              <img
                src="https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=85"
                alt="Grand Royal Poolside Estate"
                className="w-full h-[460px] object-cover"
              />
            </div>
            <div className="hidden sm:block absolute -bottom-6 -right-6 w-48 h-48 border border-royal-gold/60 -z-0" />
            <div className="absolute bottom-6 left-6 bg-royal-green/95 border border-royal-gold/50 px-6 py-4 text-white z-20">
              <p className="text-2xl font-light text-royal-gold">1928</p>
              <p className="text-[10px] uppercase tracking-[0.22em] text-white/80">
                Heritage Established
              </p>
            </div>
          </div>

          <div className="lg:col-span-6">
            <SectionHeading
              align="left"
              eyebrow="The Art of Arrival"
              title="A Private Estate Designed for Unhurried Elegance"
              subtitle="Framed by limestone colonnades, emerald gardens, and golden lantern walkways, Grand Royal pairs old-world craftsmanship with discreet contemporary technology."
            />
            <p className="text-sm text-royal-muted leading-8 font-light mt-6">
              Every reservation receives a dedicated Guest ID, conflict-free suite allocation, and
              our signature encrypted Smart Digital Lock PIN — generated exclusively for your stay
              and delivered solely to your private inbox.
            </p>
            <div className="grid grid-cols-2 gap-6 mt-10 border-t border-royal-sand pt-8">
              {HIGHLIGHTS.map(({ icon: Icon, title, desc }) => (
                <div key={title} className="space-y-2">
                  <Icon className="w-5 h-5 text-royal-gold" strokeWidth={1.6} />
                  <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-royal-green">
                    {title}
                  </h4>
                  <p className="text-xs text-royal-muted leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ROOM HIGHLIGHTS */}
      <section className="py-24 bg-white border-y border-royal-sand/70">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <SectionHeading
            eyebrow="Accommodations"
            title="Signature Rooms &amp; Luxury Suites"
            subtitle="Three distinct sanctuaries — Deluxe, Premium, and Luxury Suites — each styled in muted ivory, warm timber, and brushed gold."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-14">
            {featuredRooms.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>

          <div className="text-center mt-14">
            <Link to="/rooms" className="btn-outline-dark">
              View All 12 Rooms &amp; Suites
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* CURATED OFFERS */}
      <section className="py-24 bg-royal-ivory/60">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <SectionHeading
            eyebrow="Curated Privileges"
            title="Exclusive Resort Offers"
            subtitle="Seasonal invitations crafted for extended escapes, celebrations, and restorative stays."
          />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-14">
            {OFFERS.map((offer) => (
              <article
                key={offer.title}
                className="group bg-white border border-royal-sand hover:border-royal-gold transition-all duration-500 shadow-card overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] overflow-hidden relative">
                  <img
                    src={offer.image}
                    alt={offer.title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <span className="absolute top-4 left-4 bg-royal-gold text-royal-green text-[10px] font-semibold uppercase tracking-[0.2em] px-3 py-1">
                    {offer.badge}
                  </span>
                </div>
                <div className="p-7 flex flex-col flex-1">
                  <h3 className="text-lg font-medium text-royal-green mb-2">{offer.title}</h3>
                  <p className="text-xs text-royal-muted leading-relaxed mb-4">{offer.subtitle}</p>
                  <p className="text-[11px] text-royal-goldDark font-medium uppercase tracking-[0.14em] mb-6 mt-auto">
                    ✦ {offer.perk}
                  </p>
                  <Link
                    to={offer.link}
                    className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-royal-green hover:text-royal-goldDark transition-colors"
                  >
                    Reserve Offer <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SMART DIGITAL LOCK BANNER */}
      <section className="py-24 bg-royal-green text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_top_right,#C5A46D,transparent_55%)]" />
        <div className="relative max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <SectionHeading
              align="left"
              light
              eyebrow="Innovation in Privacy"
              title="The Grand Royal Smart Digital Lock"
              subtitle="Traditional brass keycards meet bank-grade encrypted software security. Every suite entry is protected by a unique 6-digit PIN generated solely for your reservation."
            />
            <ul className="space-y-4 mt-8 text-sm text-white/80 font-light">
              <li className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-royal-gold shrink-0 mt-0.5" />
                <span>
                  <strong className="font-medium text-white">Zero-Exposure Hashing:</strong> PINs
                  are emailed directly to your private address and stored solely as bcrypt hashes —
                  never displayed on any screen.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Lock className="w-5 h-5 text-royal-gold shrink-0 mt-0.5" />
                <span>
                  <strong className="font-medium text-white">Verified Access Window:</strong> PINs
                  activate only after Receptionist or Admin check-in verification and expire
                  automatically at check-out.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <KeyRound className="w-5 h-5 text-royal-gold shrink-0 mt-0.5" />
                <span>
                  <strong className="font-medium text-white">3-Strike Security Lockout:</strong>{' '}
                  Three incorrect entries immediately lock the suite and dispatch an emergency alert
                  to Administration.
                </span>
              </li>
            </ul>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link to="/door-simulator" className="btn-gold">
                Open Door Simulator
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/register" className="btn-outline-gold">
                Create Guest Account
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-royal-deep border border-royal-gold/40 p-8 shadow-luxury">
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-royal-gold/20">
                <div>
                  <p className="eyebrow">Door Console Preview</p>
                  <p className="text-sm text-white mt-1">Suite 301 · Royal Sovereign</p>
                </div>
                <div className="w-10 h-10 rounded-full border border-royal-gold/60 flex items-center justify-center animate-pulse-gold">
                  <Lock className="w-4 h-4 text-royal-gold" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 mb-6">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'].map((k) => (
                  <div
                    key={k}
                    className={`h-12 flex items-center justify-center border text-sm font-medium tracking-widest ${
                      k === 'OK'
                        ? 'border-royal-gold bg-royal-gold text-royal-green'
                        : 'border-white/15 bg-white/5 text-white/85'
                    }`}
                  >
                    {k}
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-royal-gold/80">
                <span>PIN Hash Protected</span>
                <span>0 / 3 Attempts</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      {reviews.length > 0 && (
        <section className="py-24 bg-royal-cream">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <SectionHeading
              eyebrow="Guest Chronicles"
              title="Words from Our Residents"
              subtitle="Reflections from travelers who experienced the stillness and service of Grand Royal."
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-14">
              {reviews.map((fb) => (
                <article
                  key={fb.id}
                  className="bg-white border border-royal-sand p-8 shadow-card flex flex-col"
                >
                  <div className="flex gap-1 text-royal-gold mb-4">
                    {Array.from({ length: fb.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-royal-gold" />
                    ))}
                  </div>
                  <h4 className="text-base font-medium text-royal-green mb-3">{fb.title}</h4>
                  <p className="text-xs text-royal-muted leading-7 font-light flex-1">
                    &ldquo;{fb.comment}&rdquo;
                  </p>
                  <div className="h-px bg-royal-sand my-5" />
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold uppercase tracking-[0.15em] text-royal-green">
                      {fb.user?.name}
                    </span>
                    <span className="text-royal-goldDark tracking-wider">
                      {fb.booking?.room?.name || 'Verified Guest'}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FINAL CTA */}
      <section className="relative py-28 overflow-hidden bg-royal-deep text-center">
        <img
          src="https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1800&q=85"
          alt="Luxury Suite"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="relative max-w-2xl mx-auto px-5">
          <p className="eyebrow mb-4">Begin Your Stay</p>
          <h2 className="text-3xl sm:text-5xl font-light text-white tracking-wide leading-tight">
            Reserve Your Private Sanctuary at Grand Royal
          </h2>
          <div className="gold-divider-center my-7" />
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/search" className="btn-gold">
              Check Availability
            </Link>
            <Link to="/contact" className="btn-outline-gold">
              Speak With Concierge
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
