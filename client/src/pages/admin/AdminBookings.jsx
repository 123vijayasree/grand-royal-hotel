import React, { useEffect, useState } from 'react';
import { LogIn, LogOut, Mail, RefreshCw, Trash2, XCircle } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatCurrency, formatDate } from '../../utils/format.js';

export default function AdminBookings() {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async (status = filter) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/bookings?status=${status}`);
      setBookings(data.bookings);
      setSelectedIds([]);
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

  const handleDelete = async (b) => {
    if (!window.confirm(`Permanently delete booking ${b.bookingCode} and its door access logs? The room will be freed.`)) return;
    try {
      const { data } = await api.delete(`/admin/bookings/${b.id}`);
      toast.success(data.message);
      await load(filter);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedIds.length} selected booking(s) and their lock logs?`)) return;
    try {
      const { data } = await api.post('/admin/bookings/bulk-delete', { ids: selectedIds });
      toast.success(data.message);
      await load(filter);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleDeleteTest = async () => {
    if (!window.confirm('Delete ALL test / seed / cancelled / pending bookings and recalculate room statuses?')) return;
    try {
      const { data } = await api.post('/admin/bookings/delete-test');
      toast.success(data.message);
      await load(filter);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleResetRooms = async () => {
    try {
      const { data } = await api.post('/admin/rooms/reset-statuses');
      toast.success(data.message);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const toggleOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const toggleAll = () => {
    setSelectedIds(selectedIds.length === bookings.length ? [] : bookings.map((b) => b.id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Reservations &amp; Cleanup</p>
          <h2 className="text-2xl font-light text-royal-green mt-1">
            Bookings, Check-In &amp; Check-Out
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={handleBulkDelete}
              className="inline-flex items-center gap-1.5 bg-red-700 hover:bg-red-800 text-white px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.14em]"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Selected ({selectedIds.length})
            </button>
          )}
          <button
            type="button"
            onClick={handleDeleteTest}
            className="inline-flex items-center gap-1.5 border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.14em]"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete Test Bookings
          </button>
          <button
            type="button"
            onClick={handleResetRooms}
            className="inline-flex items-center gap-1.5 border border-royal-gold bg-white hover:bg-royal-gold text-royal-green px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.14em] transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reset Room Statuses
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {['ALL', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'PENDING_PAYMENT', 'CANCELLED', 'NO_SHOW'].map(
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

      {loading ? (
        <LoadingSpinner label="Loading bookings..." />
      ) : (
        <div className="card-luxury overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-royal-cream text-[10px] uppercase tracking-[0.16em] text-royal-muted">
              <tr>
                <th className="px-4 py-3.5 w-10">
                  <input
                    type="checkbox"
                    checked={bookings.length > 0 && selectedIds.length === bookings.length}
                    onChange={toggleAll}
                    aria-label="Select all bookings"
                    className="accent-royal-green"
                  />
                </th>
                <th className="px-4 py-3.5">Booking ID</th>
                <th className="px-4 py-3.5">Guest</th>
                <th className="px-4 py-3.5">Room</th>
                <th className="px-4 py-3.5">Stay Dates</th>
                <th className="px-4 py-3.5">Amount</th>
                <th className="px-4 py-3.5">Smart Lock</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-royal-sand/70">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-royal-cream/50">
                  <td className="px-4 py-3.5">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(b.id)}
                      onChange={() => toggleOne(b.id)}
                      aria-label={`Select ${b.bookingCode}`}
                      className="accent-royal-green"
                    />
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-royal-green">{b.bookingCode}</td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium">{b.user?.name}</p>
                    <p className="text-[11px] text-royal-muted">{b.user?.customerId}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    Room {b.room?.roomNumber}
                    <p className="text-[11px] text-royal-muted">{b.room?.name}</p>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {formatDate(b.checkInDate)} → {formatDate(b.checkOutDate)}
                  </td>
                  <td className="px-4 py-3.5 font-medium">{formatCurrency(b.totalAmount)}</td>
                  <td className="px-4 py-3.5">
                    {b.smartLock ? (
                      <div className="space-y-1">
                        <StatusBadge status={b.smartLock.status} />
                        <div className="text-[10px]">
                          PIN Email:{' '}
                          <span
                            className={
                              b.smartLock.pinDeliveryStatus === 'SENT'
                                ? 'text-emerald-700 font-semibold'
                                : 'text-red-700 font-semibold'
                            }
                            title={b.smartLock.pinDeliveryNote || ''}
                          >
                            {b.smartLock.pinDeliveryStatus}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <span className="text-royal-muted">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-1.5">
                    {b.status === 'CONFIRMED' && (
                      <button
                        type="button"
                        onClick={() => act(`/admin/bookings/${b.id}/check-in`, 'Check-in')}
                        className="inline-flex items-center gap-1 bg-royal-green text-royal-gold px-2.5 py-1.5 text-[10px] uppercase tracking-wider hover:bg-royal-emerald"
                      >
                        <LogIn className="w-3 h-3" /> Check-In
                      </button>
                    )}
                    {b.status === 'CHECKED_IN' && (
                      <button
                        type="button"
                        onClick={() => act(`/admin/bookings/${b.id}/check-out`, 'Check-out')}
                        className="inline-flex items-center gap-1 bg-royal-gold text-royal-green px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider hover:bg-royal-goldLight"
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
                        className="inline-flex items-center gap-1 border border-amber-300 text-amber-800 hover:bg-amber-50 px-2.5 py-1.5 text-[10px] uppercase tracking-wider"
                      >
                        <XCircle className="w-3 h-3" /> Cancel
                      </button>
                    )}
                    {b.smartLock?.pinDeliveryStatus === 'FAILED' &&
                      ['CONFIRMED', 'CHECKED_IN'].includes(b.status) && (
                        <button
                          type="button"
                          onClick={() => act(`/admin/bookings/${b.id}/resend-pin`, 'Resend PIN email')}
                          className="inline-flex items-center gap-1 bg-amber-600 hover:bg-amber-700 text-white px-2.5 py-1.5 text-[10px] uppercase tracking-wider font-medium"
                        >
                          <Mail className="w-3 h-3" /> Resend PIN
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={() => handleDelete(b)}
                      className="inline-flex items-center gap-1 border border-rose-200 text-rose-700 hover:bg-rose-50 px-2.5 py-1.5 text-[10px] uppercase tracking-wider"
                    >
                      <Trash2 className="w-3 h-3" /> Delete
                    </button>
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
