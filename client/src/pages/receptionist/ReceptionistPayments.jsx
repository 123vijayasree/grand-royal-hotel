import React, { useEffect, useState } from 'react';
import { CreditCard } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatCurrency } from '../../utils/format.js';

export default function ReceptionistPayments() {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/receptionist/bookings?scope=ALL');
      setBookings(data.bookings);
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

  const collect = async (b) => {
    if (!window.confirm(`Record front-desk payment of ${formatCurrency(b.totalAmount)} for ${b.bookingCode}?`)) return;
    try {
      const { data } = await api.post(`/receptionist/bookings/${b.id}/collect-payment`, {
        method: 'FRONT_DESK',
      });
      toast.success(data.message);
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Front Desk Cashier</p>
        <h2 className="text-2xl font-light text-royal-green mt-1">Payment Status</h2>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading payment statuses..." />
      ) : (
        <div className="card-luxury overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-royal-cream text-[10px] uppercase tracking-[0.16em] text-royal-muted">
              <tr>
                <th className="px-5 py-3.5">Booking</th>
                <th className="px-5 py-3.5">Guest</th>
                <th className="px-5 py-3.5">Room</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Payment Status</th>
                <th className="px-5 py-3.5">Method</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-royal-sand/70">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="px-5 py-3.5 font-semibold text-royal-green">{b.bookingCode}</td>
                  <td className="px-5 py-3.5">{b.user?.name}</td>
                  <td className="px-5 py-3.5">Room {b.room?.roomNumber}</td>
                  <td className="px-5 py-3.5 font-semibold">{formatCurrency(b.totalAmount)}</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={b.payment?.status || 'PENDING'} />
                  </td>
                  <td className="px-5 py-3.5 text-royal-muted">{b.payment?.method || '—'}</td>
                  <td className="px-5 py-3.5 text-right">
                    {b.status === 'PENDING_PAYMENT' && (
                      <button
                        type="button"
                        onClick={() => collect(b)}
                        className="inline-flex items-center gap-1 bg-royal-gold text-royal-green px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider hover:bg-royal-goldLight"
                      >
                        <CreditCard className="w-3 h-3" /> Collect at Desk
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
