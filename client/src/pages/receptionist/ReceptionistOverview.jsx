import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BedDouble, CalendarCheck, CreditCard, Headphones, LogIn, LogOut } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatDate } from '../../utils/format.js';

export default function ReceptionistOverview() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await api.get('/receptionist/overview');
      setData(res.data);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <LoadingSpinner label="Loading front desk overview..." />;
  if (!data) return null;

  const { stats, upcomingArrivals, activeStays } = data;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Today&apos;s Operations</p>
          <h2 className="text-2xl sm:text-3xl font-light text-royal-green mt-1">
            Front Desk Dashboard
          </h2>
        </div>
        <Link to="/receptionist/arrivals" className="btn-gold py-2.5 px-5">
          Manage Check-Ins
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="card-luxury p-6 border-t-2 border-t-royal-gold">
          <div className="flex justify-between">
            <p className="text-[11px] uppercase tracking-[0.18em] text-royal-muted">Today&apos;s Check-Ins</p>
            <LogIn className="w-5 h-5 text-royal-gold" />
          </div>
          <p className="text-3xl font-light text-royal-green mt-3">{stats.todaysArrivals}</p>
          <p className="text-[11px] text-royal-muted mt-1">{upcomingArrivals.length} upcoming confirmed</p>
        </div>

        <div className="card-luxury p-6 border-t-2 border-t-royal-green">
          <div className="flex justify-between">
            <p className="text-[11px] uppercase tracking-[0.18em] text-royal-muted">Today&apos;s Check-Outs</p>
            <LogOut className="w-5 h-5 text-royal-green" />
          </div>
          <p className="text-3xl font-light text-royal-green mt-3">{stats.todaysDepartures}</p>
          <p className="text-[11px] text-royal-muted mt-1">{stats.checkedInCount} guests in-house</p>
        </div>

        <div className="card-luxury p-6 border-t-2 border-t-emerald-600">
          <div className="flex justify-between">
            <p className="text-[11px] uppercase tracking-[0.18em] text-royal-muted">Available Suites</p>
            <BedDouble className="w-5 h-5 text-emerald-700" />
          </div>
          <p className="text-3xl font-light text-royal-green mt-3">
            {stats.availableRooms} <span className="text-base text-royal-muted">/ {stats.totalRooms}</span>
          </p>
          <p className="text-[11px] text-royal-muted mt-1">Ready for allocation</p>
        </div>

        <div className="card-luxury p-6 border-t-2 border-t-amber-500">
          <div className="flex justify-between">
            <p className="text-[11px] uppercase tracking-[0.18em] text-royal-muted">Open Assistance</p>
            <Headphones className="w-5 h-5 text-amber-600" />
          </div>
          <p className="text-3xl font-light text-royal-green mt-3">{stats.openInquiries}</p>
          <p className="text-[11px] text-royal-muted mt-1">{stats.pendingPayments} pending payment(s)</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-luxury overflow-hidden">
          <div className="px-6 py-4 border-b border-royal-sand flex items-center justify-between">
            <h3 className="text-sm font-medium text-royal-green flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-royal-gold" /> Upcoming Arrivals
            </h3>
            <Link to="/receptionist/arrivals" className="text-[11px] uppercase tracking-wider text-royal-goldDark">
              Open Desk
            </Link>
          </div>
          <div className="divide-y divide-royal-sand/70">
            {upcomingArrivals.length === 0 ? (
              <p className="p-6 text-xs text-royal-muted">No pending confirmed arrivals.</p>
            ) : (
              upcomingArrivals.map((b) => (
                <div key={b.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-royal-green">
                      {b.user?.name} <span className="font-normal text-royal-muted">({b.bookingCode})</span>
                    </p>
                    <p className="text-[11px] text-royal-muted">
                      Room {b.room?.roomNumber} · Check-In: {formatDate(b.checkInDate)}
                    </p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card-luxury overflow-hidden">
          <div className="px-6 py-4 border-b border-royal-sand flex items-center justify-between">
            <h3 className="text-sm font-medium text-royal-green flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-royal-gold" /> In-House Guests
            </h3>
            <Link to="/receptionist/arrivals" className="text-[11px] uppercase tracking-wider text-royal-goldDark">
              View All
            </Link>
          </div>
          <div className="divide-y divide-royal-sand/70">
            {activeStays.length === 0 ? (
              <p className="p-6 text-xs text-royal-muted">No guests currently checked in.</p>
            ) : (
              activeStays.map((b) => (
                <div key={b.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-royal-green">
                      Room {b.room?.roomNumber} — {b.user?.name}
                    </p>
                    <p className="text-[11px] text-royal-muted">
                      Check-Out: {formatDate(b.checkOutDate)} · Lock: {b.smartLock?.status || '—'}
                    </p>
                  </div>
                  <StatusBadge status={b.smartLock?.status || 'ACTIVE'} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
