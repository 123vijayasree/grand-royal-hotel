import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BedDouble,
  Bell,
  CalendarCheck,
  CreditCard,
  Crown,
  Headphones,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import api from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';

const NAV_ITEMS = [
  { to: '/receptionist', end: true, label: 'Front Desk Overview', icon: LayoutDashboard },
  { to: '/receptionist/arrivals', label: 'Check-Ins & Departures', icon: CalendarCheck },
  { to: '/receptionist/guests', label: 'Guest Directory', icon: Users },
  { to: '/receptionist/rooms', label: 'Room Allocation & Status', icon: BedDouble },
  { to: '/receptionist/payments', label: 'Payment Status', icon: CreditCard },
  { to: '/receptionist/assistance', label: 'Guest Assistance', icon: Headphones, badge: true },
  { to: '/receptionist/dining-orders', label: 'Room Service Orders', icon: Utensils },
];

export default function ReceptionistLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [criticalAlerts, setCriticalAlerts] = useState([]);

  useEffect(() => {
    const fetchAlerts = () => {
      api
        .get('/alerts/active')
        .then(({ data }) => setCriticalAlerts(data.alerts || []))
        .catch(() => {});
    };
    fetchAlerts();
    const timer = setInterval(fetchAlerts, 25000);
    return () => clearInterval(timer);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/receptionist/login');
  };

  return (
    <div className="min-h-screen bg-royal-cream flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-royal-deep/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 h-screen w-72 bg-royal-green text-white border-r border-royal-gold/30 flex flex-col z-50 transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-6 py-5 border-b border-royal-gold/25 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-9 h-9 border border-royal-gold/70 flex items-center justify-center">
              <Crown className="w-4 h-4 text-royal-gold" />
            </div>
            <div className="leading-none">
              <div className="text-sm font-semibold tracking-[0.24em]">GRAND ROYAL</div>
              <div className="text-[9px] uppercase tracking-[0.28em] text-royal-gold mt-1">
                Front Desk
              </div>
            </div>
          </Link>
          <button
            type="button"
            className="lg:hidden text-white/70 hover:text-white"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
          {NAV_ITEMS.map(({ to, end, label, icon: Icon, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between px-4 py-2.5 text-xs tracking-wide transition-all border-l-2 ${
                  isActive
                    ? 'bg-royal-emerald text-royal-gold border-royal-gold font-medium'
                    : 'border-transparent text-white/75 hover:text-white hover:bg-white/5'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.7} />
                {label}
              </span>
              {badge && criticalAlerts.length > 0 && (
                <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-red-600 text-white animate-pulse">
                  {criticalAlerts.length}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-royal-gold/25 space-y-3">
          <div className="px-2">
            <p className="text-xs font-medium text-white truncate">{user?.name}</p>
            <p className="text-[10px] uppercase tracking-[0.18em] text-royal-gold">
              {user?.role === 'ADMIN' ? 'Admin (Desk View)' : 'Receptionist'}
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              to="/"
              className="flex-1 text-center text-[10px] uppercase tracking-[0.16em] border border-white/20 py-2 hover:border-royal-gold hover:text-royal-gold transition-colors"
            >
              Website
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 flex items-center justify-center gap-1.5 text-[10px] uppercase tracking-[0.16em] border border-royal-gold/50 py-2 text-royal-gold hover:bg-royal-gold hover:text-royal-green transition-colors"
            >
              <LogOut className="w-3 h-3" />
              Exit
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-royal-sand px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 border border-royal-sand text-royal-green"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-royal-goldDark">
                Concierge &amp; Front Desk Operations
              </p>
              <h1 className="text-sm sm:text-base font-medium text-royal-green">
                Grand Royal Receptionist Portal
              </h1>
            </div>
          </div>

          <Link
            to="/receptionist/assistance"
            className="flex items-center gap-2 text-xs text-royal-green border border-royal-sand px-3.5 py-2 hover:border-royal-gold transition-colors"
          >
            <Bell className={`w-4 h-4 ${criticalAlerts.length > 0 ? 'text-red-600 animate-pulse' : 'text-royal-gold'}`} />
            <span className="hidden sm:inline">
              {criticalAlerts.length > 0
                ? `${criticalAlerts.length} Active Alert(s)`
                : 'No Critical Alerts'}
            </span>
          </Link>
        </header>

        {criticalAlerts.length > 0 && (
          <div className="bg-red-900 text-white px-5 sm:px-8 py-2.5 text-xs flex items-center justify-between gap-3">
            <span>
              <strong>Emergency Alert:</strong> {criticalAlerts[0].title} — {criticalAlerts[0].message}
            </span>
            <Link to="/receptionist/assistance" className="underline text-royal-goldLight shrink-0">
              View
            </Link>
          </div>
        )}

        <main className="flex-1 p-5 sm:p-8 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
