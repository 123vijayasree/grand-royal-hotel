import React from 'react';
import { Link } from 'react-router-dom';
import { Crown, Mail, MapPin, Phone } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-royal-deep text-white/80 border-t border-royal-gold/30">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 border border-royal-gold/70 flex items-center justify-center">
                <Crown className="w-4 h-4 text-royal-gold" strokeWidth={1.6} />
              </div>
              <div className="leading-none">
                <div className="text-base font-semibold tracking-[0.26em] text-white">
                  GRAND ROYAL
                </div>
                <div className="text-[9px] tracking-[0.34em] text-royal-gold uppercase mt-1">
                  Hotel &amp; Resort
                </div>
              </div>
            </div>
            <p className="text-xs leading-7 text-white/65 font-light">
              An exclusive five-star sanctuary where architectural heritage, bespoke butler service,
              and private encrypted digital access redefine modern quiet luxury.
            </p>
          </div>

          <div>
            <h4 className="eyebrow mb-4">Explore</h4>
            <div className="gold-divider mb-5" />
            <ul className="space-y-2.5 text-xs tracking-wide">
              <li>
                <Link to="/about" className="hover:text-royal-gold transition-colors">
                  Our Heritage &amp; Facilities
                </Link>
              </li>
              <li>
                <Link
                  to="/rooms?category=DELUXE"
                  className="hover:text-royal-gold transition-colors"
                >
                  Deluxe Rooms
                </Link>
              </li>
              <li>
                <Link
                  to="/rooms?category=PREMIUM"
                  className="hover:text-royal-gold transition-colors"
                >
                  Premium Rooms
                </Link>
              </li>
              <li>
                <Link
                  to="/rooms?category=LUXURY_SUITE"
                  className="hover:text-royal-gold transition-colors"
                >
                  Luxury Suites
                </Link>
              </li>
              <li>
                <Link to="/search" className="hover:text-royal-gold transition-colors">
                  Check Availability
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="eyebrow mb-4">Guest &amp; Staff</h4>
            <div className="gold-divider mb-5" />
            <ul className="space-y-2.5 text-xs tracking-wide">
              <li>
                <Link to="/login" className="hover:text-royal-gold transition-colors">
                  Customer Portal
                </Link>
              </li>
              <li>
                <Link to="/door-simulator" className="hover:text-royal-gold transition-colors">
                  Smart Digital Lock Simulator
                </Link>
              </li>
              <li>
                <Link to="/feedback" className="hover:text-royal-gold transition-colors">
                  Share Guest Feedback
                </Link>
              </li>
              <li>
                <Link to="/receptionist/login" className="hover:text-royal-gold transition-colors">
                  Receptionist Login
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-royal-gold transition-colors">
                  Admin Login
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="eyebrow mb-4">Concierge</h4>
            <div className="gold-divider mb-5" />
            <ul className="space-y-3.5 text-xs leading-relaxed">
              <li className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-royal-gold shrink-0 mt-0.5" />
                <span>1 Royal Sovereign Boulevard, Botanical Coastline Estate</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-royal-gold shrink-0" />
                <span>+1 (800) 555-0199</span>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-royal-gold shrink-0" />
                <span>concierge@grandroyal.com</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="h-px bg-royal-gold/20 my-10" />
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-white/50 tracking-wider">
          <p>© {new Date().getFullYear()} Grand Royal Hotel &amp; Resort. All rights reserved.</p>
          <p className="uppercase tracking-[0.22em] text-royal-gold/80">
            Crafted for Timeless Stays
          </p>
        </div>
      </div>
    </footer>
  );
}
