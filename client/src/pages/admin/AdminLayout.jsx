import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BedDouble,
  Bell,
  CalendarCheck,
  CreditCard,
  Crown,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  ScrollText,
  Users,
  Utensils,
  X,
  XCircle,
} from 'lucide-react';
import api from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';

const NAV_ITEMS = [
  { to: '/admin', end: true, label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/rooms', label: 'Rooms & Suites', icon: BedDouble },
  { to: '/admin/bookings', label: 'Bookings & Check-In', icon: CalendarCheck },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/cancellations', label: 'Cancellations', icon: XCircle },
  { to: '/admin/locks', label: 'Smart Digital Locks', icon: KeyRound },
  { to: '/admin/access-logs', label: 'Access Logs', icon: ScrollText },
  { to: '/admin/dining-orders', label: 'Room Service Orders', icon: Utensils },
  { to: '/admin/notifications', label: 'Alerts & Inquiries', icon: Bell, badge: true },
  { to: '/admin/feedback', label: 'Guest Feedback', icon: MessageSquare },
  { to: '/admin/reports', label: 'Revenue Reports', icon: BarChart3 },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [alertCounts, setAlertCounts] = useState({ unread: 0, critical: 0 });

  useEffect(() => {
    const fetchCounts = () => {
      api
        .get('/admin/overview')
        .then(({ data }) =>
          setAlertCounts({
            unread: data.stats.unreadNotifications || 0,
            critical: data.stats.criticalAlerts || 0,
          })
        )
        .catch(() => {});
    };
    fetchCounts();
    const timer = setInterval(fetchCounts, 30000);
    return () => clearInterval(timer);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-royal-cream flex">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-royal-deep/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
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
                Admin Suite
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
              {badge && alertCounts.unread > 0 && (
                <span
                  className={`px-2 py-0.5 text-[10px] font-semibold rounded-full ${
                    alertCounts.critical > 0
                      ? 'bg-red-600 text-white animate-pulse'
                      : 'bg-royal-gold text-royal-green'
                  }`}
                >
                  {alertCounts.unread}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-royal-gold/25 space-y-3">
          <div className="px-2">
            <p className="text-xs font-medium text-white truncate">{user?.name}</p>
            <p className="text-[10px] uppercase tracking-[0.18em] text-royal-gold">Administrator</p>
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

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-royal-sand px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 border border-royal-sand text-royal-green"
              aria-label="Open admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-royal-goldDark">
                Executive Console
              </p>
              <h1 className="text-sm sm:text-base font-medium text-royal-green">
                Grand Royal Management System
              </h1>
            </div>
          </div>

          <Link
            to="/admin/notifications"
            className="flex items-center gap-2 text-xs text-royal-green border border-royal-sand px-3.5 py-2 hover:border-royal-gold transition-colors"
          >
            <Bell className={`w-4 h-4 ${alertCounts.critical > 0 ? 'text-red-600' : 'text-royal-gold'}`} />
            <span className="hidden sm:inline">
              {alertCounts.critical > 0
                ? `${alertCounts.critical} Critical Alert(s)`
                : `${alertCounts.unread} Unread`}
            </span>
          </Link>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
