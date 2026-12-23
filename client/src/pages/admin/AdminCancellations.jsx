import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatCurrency, formatDateTime } from '../../utils/format.js';

export default function AdminCancellations() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/cancellations');
      setItems(data.cancellations);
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

  const markRefunded = async (id) => {
    try {
      const { data } = await api.post(`/admin/cancellations/${id}/refund`);
      toast.success(data.message);
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Reservation Updates</p>
        <h2 className="text-2xl font-light text-royal-green mt-1">
          Cancellations &amp; Refunds
        </h2>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading cancellations..." />
      ) : items.length === 0 ? (
        <div className="card-luxury p-12 text-center text-xs text-royal-muted">
          No cancellations recorded.
        </div>
      ) : (
        <div className="card-luxury overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-royal-cream text-[10px] uppercase tracking-[0.16em] text-royal-muted">
              <tr>
                <th className="px-5 py-3.5">Booking ID</th>
                <th className="px-5 py-3.5">Guest &amp; Room</th>
                <th className="px-5 py-3.5">Reason</th>
                <th className="px-5 py-3.5">Refund</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-royal-sand/70">
              {items.map((c) => (
                <tr key={c.id} className="hover:bg-royal-cream/50">
                  <td className="px-5 py-3.5 font-semibold text-royal-green">
                    {c.booking?.bookingCode}
                  </td>
                  <td className="px-5 py-3.5">
                    {c.booking?.user?.name}
                    <p className="text-[11px] text-royal-muted">
                      Room {c.booking?.room?.roomNumber}
                    </p>
                  </td>
                  <td className="px-5 py-3.5 max-w-xs text-royal-muted">{c.reason}</td>
                  <td className="px-5 py-3.5 font-medium">
                    {formatCurrency(c.refundAmount)} ({c.refundPercent}%)
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="px-5 py-3.5 text-royal-muted whitespace-nowrap">
                    {formatDateTime(c.createdAt)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {c.status !== 'REFUNDED' && (
                      <button
                        type="button"
                        onClick={() => markRefunded(c.id)}
                        className="inline-flex items-center gap-1 bg-royal-green text-royal-gold px-3 py-1.5 text-[10px] uppercase tracking-wider hover:bg-royal-emerald"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Process Refund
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
