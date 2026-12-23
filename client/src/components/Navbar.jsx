import React, { useEffect, useState, useRef } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Crown,
  KeyRound,
  LogOut,
  Menu,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [roomsOpen, setRoomsOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const roomsRef = useRef(null);
  const loginRef = useRef(null);

  const isHomeHero = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setRoomsOpen(false);
    setLoginOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (roomsRef.current && !roomsRef.current.contains(e.target)) setRoomsOpen(false);
      if (loginRef.current && !loginRef.current.contains(e.target)) setLoginOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const solidNav = !isHomeHero || scrolled || mobileOpen;

  const navLinkClass = ({ isActive }) =>
    `relative text-[11px] font-medium uppercase tracking-[0.2em] transition-colors whitespace-nowrap pb-1 [text-shadow:0_1px_4px_rgba(0,0,0,0.45)] ${
      isActive
        ? 'text-royal-gold after:content-[""] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[1.5px] after:bg-royal-gold'
        : 'text-royal-cream hover:text-royal-gold'
    }`;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const dashboardPath =
    user?.role === 'ADMIN'
      ? '/admin'
      : user?.role === 'RECEPTIONIST'
      ? '/receptionist'
      : '/my-bookings';

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 border-b border-royal-gold/40 backdrop-blur-md shadow-[0_6px_28px_-12px_rgba(11,28,22,0.55)] ${
        solidNav ? 'py-3' : 'py-4'
      }`}
      style={{
        backgroundColor: solidNav ? 'rgba(16,40,32,0.88)' : 'rgba(16,40,32,0.75)',
        WebkitBackdropFilter: 'blur(12px)',
      }}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <Link to="/" className="flex items-center gap-3 group shrink-0">
          <div className="w-9 h-9 border border-royal-gold/80 flex items-center justify-center transition-colors group-hover:bg-royal-gold/15">
            <Crown className="w-4 h-4 text-royal-gold" strokeWidth={1.6} />
          </div>
          <div className="leading-none">
            <div className="text-sm sm:text-base font-semibold tracking-[0.28em] text-royal-cream [text-shadow:0_1px_4px_rgba(0,0,0,0.45)]">
              GRAND ROYAL
            </div>
            <div className="text-[9px] tracking-[0.34em] text-royal-gold uppercase mt-1 [text-shadow:0_1px_3px_rgba(0,0,0,0.4)]">
              Hotel &amp; Resort
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-7">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            About Us
          </NavLink>

          {/* Rooms Dropdown */}
          <div className="relative" ref={roomsRef}>
            <button
              type="button"
              onClick={() => setRoomsOpen((v) => !v)}
              className={`relative flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.2em] transition-colors whitespace-nowrap pb-1 [text-shadow:0_1px_4px_rgba(0,0,0,0.45)] ${
                location.pathname.startsWith('/rooms') || location.pathname === '/search'
                  ? 'text-royal-gold after:content-[""] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[1.5px] after:bg-royal-gold'
                  : 'text-royal-cream hover:text-royal-gold'
              }`}
            >
              Rooms
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${roomsOpen ? 'rotate-180' : ''}`}
              />
            </button>
            {roomsOpen && (
              <div className="absolute left-0 top-full mt-4 w-56 bg-royal-deep border border-royal-gold/30 shadow-luxury py-2 animate-fade-in">
                <Link
                  to="/rooms"
                  className="block px-5 py-2.5 text-[11px] uppercase tracking-[0.18em] text-white/90 hover:bg-royal-emerald hover:text-royal-gold transition-colors"
                >
                  All Suites &amp; Rooms
                </Link>
                <div className="h-px bg-royal-gold/15 my-1" />
                <Link
                  to="/rooms?category=DELUXE"
                  className="block px-5 py-2.5 text-[11px] uppercase tracking-[0.18em] text-white/80 hover:bg-royal-emerald hover:text-royal-gold transition-colors"
                >
                  Deluxe Rooms
                </Link>
                <Link
                  to="/rooms?category=PREMIUM"
                  className="block px-5 py-2.5 text-[11px] uppercase tracking-[0.18em] text-white/80 hover:bg-royal-emerald hover:text-royal-gold transition-colors"
                >
                  Premium Rooms
                </Link>
                <Link
                  to="/rooms?category=LUXURY_SUITE"
                  className="block px-5 py-2.5 text-[11px] uppercase tracking-[0.18em] text-white/80 hover:bg-royal-emerald hover:text-royal-gold transition-colors"
                >
                  Luxury Suites
                </Link>
                <div className="h-px bg-royal-gold/15 my-1" />
                <Link
                  to="/search"
                  className="block px-5 py-2.5 text-[11px] uppercase tracking-[0.18em] text-royal-gold hover:bg-royal-emerald transition-colors"
                >
                  Search Availability
                </Link>
              </div>
            )}
          </div>

          <NavLink to="/door-simulator" className={navLinkClass}>
            Smart Lock
          </NavLink>
          <NavLink to="/contact" className={navLinkClass}>
            Contact Us
          </NavLink>
        </nav>

        {/* Right Actions */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {user ? (
            <>
              <Link
                to={dashboardPath}
                className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-royal-gold hover:text-royal-goldLight transition-colors px-3 py-2"
              >
                {user.role === 'ADMIN' ? (
                  <ShieldCheck className="w-3.5 h-3.5" />
                ) : (
                  <User className="w-3.5 h-3.5" />
                )}
                {user.role === 'ADMIN'
                  ? 'Admin Panel'
                  : user.role === 'RECEPTIONIST'
                  ? 'Front Desk'
                  : 'My Bookings'}
              </Link>
              {user.role === 'CUSTOMER' && (
                <Link
                  to="/profile"
                  className="text-[11px] uppercase tracking-[0.18em] text-white/85 hover:text-royal-gold px-2 py-2"
                >
                  Profile
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 border border-royal-gold/50 text-white hover:bg-royal-gold hover:text-royal-green px-4 py-2 text-[10px] font-medium uppercase tracking-[0.18em] transition-all"
              >
                <LogOut className="w-3 h-3" />
                Sign Out
              </button>
            </>
          ) : (
            <>
              <div className="relative" ref={loginRef}>
                <button
                  type="button"
                  onClick={() => setLoginOpen((v) => !v)}
                  className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-royal-cream hover:text-royal-gold transition-colors px-3 py-2 whitespace-nowrap [text-shadow:0_1px_4px_rgba(0,0,0,0.45)]"
                >
                  <KeyRound className="w-3.5 h-3.5 text-royal-gold" />
                  Sign In
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${loginOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {loginOpen && (
                  <div className="absolute right-0 top-full mt-4 w-56 bg-royal-deep border border-royal-gold/30 shadow-luxury py-2 animate-fade-in">
                    <Link
                      to="/login"
                      className="block px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] text-white hover:bg-royal-emerald hover:text-royal-gold transition-colors"
                    >
                      Customer Login
                    </Link>
                    <Link
                      to="/receptionist/login"
                      className="block px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] text-white/85 hover:bg-royal-emerald hover:text-royal-gold transition-colors"
                    >
                      Receptionist Login
                    </Link>
                    <Link
                      to="/admin/login"
                      className="block px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] text-white/85 hover:bg-royal-emerald hover:text-royal-gold transition-colors"
                    >
                      Admin Login
                    </Link>
                    <div className="h-px bg-royal-gold/15 my-1" />
                    <Link
                      to="/register"
                      className="block px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] text-royal-gold hover:bg-royal-emerald transition-colors"
                    >
                      Create Guest Account
                    </Link>
                  </div>
                )}
              </div>
              <Link
                to="/search"
                className="bg-royal-gold text-royal-green px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] hover:bg-royal-goldLight transition-colors whitespace-nowrap"
              >
                Reserve Stay
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="lg:hidden text-white p-2 border border-royal-gold/40"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-royal-deep border-t border-royal-gold/25 px-6 py-6 space-y-5 animate-fade-in">
          <div className="flex flex-col space-y-3">
            <Link to="/" className="text-xs uppercase tracking-[0.2em] text-white py-1">
              Home
            </Link>
            <Link to="/about" className="text-xs uppercase tracking-[0.2em] text-white py-1">
              About Us
            </Link>
            <Link to="/rooms" className="text-xs uppercase tracking-[0.2em] text-white py-1">
              All Rooms
            </Link>
            <div className="pl-4 flex flex-col space-y-2 border-l border-royal-gold/30">
              <Link
                to="/rooms?category=DELUXE"
                className="text-[11px] uppercase tracking-[0.18em] text-white/75"
              >
                Deluxe Rooms
              </Link>
              <Link
                to="/rooms?category=PREMIUM"
                className="text-[11px] uppercase tracking-[0.18em] text-white/75"
              >
                Premium Rooms
              </Link>
              <Link
                to="/rooms?category=LUXURY_SUITE"
                className="text-[11px] uppercase tracking-[0.18em] text-white/75"
              >
                Luxury Suites
              </Link>
            </div>
            <Link to="/search" className="text-xs uppercase tracking-[0.2em] text-royal-gold py-1">
              Search Availability
            </Link>
            <Link
              to="/door-simulator"
              className="text-xs uppercase tracking-[0.2em] text-white py-1"
            >
              Smart Lock Simulator
            </Link>
            <Link to="/contact" className="text-xs uppercase tracking-[0.2em] text-white py-1">
              Contact Us
            </Link>
          </div>

          <div className="h-px bg-royal-gold/20" />

          {user ? (
            <div className="flex flex-col space-y-3">
              <Link
                to={dashboardPath}
                className="text-xs uppercase tracking-[0.2em] text-royal-gold py-1"
              >
                {user.role === 'ADMIN'
                  ? 'Admin Dashboard'
                  : user.role === 'RECEPTIONIST'
                  ? 'Receptionist Desk'
                  : 'My Bookings'}
              </Link>
              {user.role === 'CUSTOMER' && (
                <Link to="/profile" className="text-xs uppercase tracking-[0.2em] text-white py-1">
                  My Profile
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="btn-outline-gold w-full justify-center py-2.5"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div className="flex flex-col space-y-2.5">
              <Link to="/login" className="btn-gold w-full justify-center py-2.5">
                Customer Login
              </Link>
              <Link
                to="/receptionist/login"
                className="btn-outline-gold w-full justify-center py-2.5"
              >
                Receptionist Login
              </Link>
              <Link to="/admin/login" className="btn-outline-gold w-full justify-center py-2.5">
                Admin Login
              </Link>
              <Link
                to="/register"
                className="text-center text-[11px] uppercase tracking-[0.2em] text-white/75 pt-2"
              >
                New Guest? Create Account
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
