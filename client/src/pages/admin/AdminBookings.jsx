import React, { useEffect, useState } from 'react';
import { LogIn, LogOut, XCircle } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatCurrency, formatDate } from '../../utils/format.js';

export default function AdminBookings() {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const load = async (status = filter) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/bookings?status=${status}`);
      setBookings(data.bookings);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const act = async (url, label) => {
    try {
      const { data } = await api.post(url);
      toast.success(data.message || `${label} completed.`);
      await load(filter);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Reservations</p>
          <h2 className="text-2xl font-light text-royal-green mt-1">
            Bookings, Check-In &amp; Check-Out
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {['ALL', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'PENDING_PAYMENT', 'CANCELLED'].map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                className={`px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] border ${
                  filter === st
                    ? 'bg-royal-green text-royal-gold border-royal-green'
                    : 'bg-white text-royal-green border-royal-sand hover:border-royal-gold'
                }`}
              >
                {st.replace('_', ' ')}
              </button>
            )
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading bookings..." />
      ) : (
        <div className="card-luxury overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-royal-cream text-[10px] uppercase tracking-[0.16em] text-royal-muted">
              <tr>
                <th className="px-5 py-3.5">Booking ID</th>
                <th className="px-5 py-3.5">Guest</th>
                <th className="px-5 py-3.5">Room</th>
                <th className="px-5 py-3.5">Stay Dates</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Smart Lock</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-royal-sand/70">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-royal-cream/50">
                  <td className="px-5 py-3.5 font-semibold text-royal-green">{b.bookingCode}</td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium">{b.user?.name}</p>
                    <p className="text-[11px] text-royal-muted">{b.user?.customerId}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    Room {b.room?.roomNumber}
                    <p className="text-[11px] text-royal-muted">{b.room?.name}</p>
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    {formatDate(b.checkInDate)} → {formatDate(b.checkOutDate)}
                  </td>
                  <td className="px-5 py-3.5 font-medium">{formatCurrency(b.totalAmount)}</td>
                  <td className="px-5 py-3.5">
                    {b.smartLock ? (
                      <StatusBadge status={b.smartLock.status} />
                    ) : (
                      <span className="text-royal-muted">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                    {b.status === 'CONFIRMED' && (
                      <button
                        type="button"
                        onClick={() => act(`/admin/bookings/${b.id}/check-in`, 'Check-in')}
                        className="inline-flex items-center gap-1 bg-royal-green text-royal-gold px-3 py-1.5 text-[10px] uppercase tracking-wider hover:bg-royal-emerald"
                      >
                        <LogIn className="w-3 h-3" /> Verify &amp; Check-In
                      </button>
                    )}
                    {b.status === 'CHECKED_IN' && (
                      <button
                        type="button"
                        onClick={() => act(`/admin/bookings/${b.id}/check-out`, 'Check-out')}
                        className="inline-flex items-center gap-1 bg-royal-gold text-royal-green px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider hover:bg-royal-goldLight"
                      >
                        <LogOut className="w-3 h-3" /> Check-Out
                      </button>
                    )}
                    {['PENDING_PAYMENT', 'CONFIRMED'].includes(b.status) && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Cancel booking ${b.bookingCode}?`)) {
                            act(`/admin/bookings/${b.id}/cancel`, 'Cancel');
                          }
                        }}
                        className="inline-flex items-center gap-1 border border-rose-200 text-rose-700 hover:bg-rose-50 px-2.5 py-1.5 text-[10px] uppercase tracking-wider"
                      >
                        <XCircle className="w-3 h-3" /> Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
