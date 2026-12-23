import React from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Car,
  Coffee,
  Dumbbell,
  ShieldCheck,
  Sparkles,
  Utensils,
  Waves,
  Wifi,
} from 'lucide-react';
import SectionHeading from '../../components/SectionHeading.jsx';

const FACILITIES = [
  {
    icon: Waves,
    title: 'Infinity Lagoon & Cabanas',
    desc: 'Heated saltwater pool framed by olive groves, private curtained cabanas, and chilled eucalyptus towels.',
  },
  {
    icon: Sparkles,
    title: 'The Royal Botanical Spa',
    desc: 'Seven private treatment suites offering holistic ayurvedic rituals, aromatic steam rooms, and hydrotherapy.',
  },
  {
    icon: Utensils,
    title: 'Sovereign Fine Dining',
    desc: 'Three signature restaurants celebrating coastal harvests, rare vintages, and lantern-lit terrace service.',
  },
  {
    icon: ShieldCheck,
    title: 'Encrypted Smart Security',
    desc: 'Every door is safeguarded by a unique hashed 6-digit PIN emailed privately and monitored with full audit logs.',
  },
  {
    icon: Car,
    title: 'Chauffeur & Transfers',
    desc: 'Bespoke airport arrivals and private estate excursions in our fleet of luxury grand tourers.',
  },
  {
    icon: Dumbbell,
    title: 'Private Wellness Studio',
    desc: 'Sunlit fitness pavilion, sunrise garden yoga, personal coaching, and recovery suites.',
  },
  {
    icon: Coffee,
    title: 'Grand Conservatory Lounge',
    desc: 'Afternoon artisanal tea ceremonies, single-origin espresso, and quiet evening acoustic recitals.',
  },
  {
    icon: Wifi,
    title: 'Executive Connectivity',
    desc: 'Discreet fiber-optic Wi-Fi across every garden pathway, suite, and private meeting salon.',
  },
];

export default function AboutPage() {
  return (
    <div className="pt-20 bg-royal-cream min-h-screen">
      {/* Hero Banner */}
      <section className="relative h-[52vh] min-h-[380px] flex items-center justify-center bg-royal-deep overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1800&q=85"
          alt="About Grand Royal"
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-royal-deep/85 via-royal-green/40 to-royal-deep/70" />
        <div className="relative z-10 text-center px-5 max-w-3xl">
          <p className="eyebrow mb-4">Our Heritage</p>
          <h1 className="text-3xl sm:text-5xl font-light text-white tracking-wide">
            Timeless Hospitality Since 1928
          </h1>
          <div className="gold-divider-center mt-6" />
        </div>
      </section>

      {/* Story */}
      <section className="py-24 max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
        <div>
          <SectionHeading
            align="left"
            eyebrow="The Estate"
            title="Crafted for Discerning Travelers Seeking Stillness"
            subtitle="Originally commissioned as a coastal botanical manor, Grand Royal has been reimagined into an intimate 12-suite sanctuary combining regal architecture with calm modern living."
          />
          <p className="text-sm text-royal-muted leading-8 font-light mt-6">
            Our philosophy rejects crowded lobbies and hurried transactions. Every guest is welcomed
            by name, issued a permanent Customer ID, and escorted to suites protected by
            zero-exposure Smart Digital Locks.
          </p>
          <div className="grid grid-cols-3 gap-6 mt-10 border-t border-royal-sand pt-8">
            <div>
              <p className="text-3xl font-light text-royal-green">12</p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-royal-goldDark mt-1">
                Private Suites
              </p>
            </div>
            <div>
              <p className="text-3xl font-light text-royal-green">24/7</p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-royal-goldDark mt-1">
                Butler Service
              </p>
            </div>
            <div>
              <p className="text-3xl font-light text-royal-green">5★</p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-royal-goldDark mt-1">
                Luxury Standard
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <img
            src="https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=85"
            alt="Suite Interior"
            className="w-full h-72 object-cover border border-royal-gold/30"
          />
          <img
            src="https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=900&q=85"
            alt="Resort Pool"
            className="w-full h-72 object-cover mt-8 border border-royal-gold/30"
          />
        </div>
      </section>

      {/* Facilities Grid */}
      <section className="py-24 bg-white border-t border-royal-sand">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <SectionHeading
            eyebrow="Resort Facilities"
            title="Every Detail Thoughtfully Curated"
            subtitle="Explore the signature amenities awaiting every Grand Royal guest."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-14">
            {FACILITIES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="bg-royal-cream border border-royal-sand p-7 hover:border-royal-gold transition-colors"
              >
                <Icon className="w-6 h-6 text-royal-gold mb-4" strokeWidth={1.5} />
                <h3 className="text-sm font-semibold text-royal-green mb-2">{title}</h3>
                <p className="text-xs text-royal-muted leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-16 bg-royal-green text-white p-10 flex flex-col md:flex-row items-center justify-between gap-6 border border-royal-gold/40">
            <div className="flex items-start gap-4">
              <Award className="w-8 h-8 text-royal-gold shrink-0 mt-1" />
              <div>
                <h3 className="text-xl font-light tracking-wide">
                  Experience Grand Royal Firsthand
                </h3>
                <p className="text-xs text-white/75 mt-1">
                  Browse our Deluxe, Premium, and Luxury Suites and reserve your preferred dates.
                </p>
              </div>
            </div>
            <Link to="/rooms" className="btn-gold shrink-0">
              Explore Rooms
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
