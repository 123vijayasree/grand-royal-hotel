import React, { useEffect, useState } from 'react';
import { Utensils } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatCurrency, formatDateTime } from '../../utils/format.js';

export default function StaffDiningOrders() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/dining/orders/all');
      setOrders(data.orders || []);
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

  const updateStatus = async (id, status) => {
    try {
      const { data } = await api.patch(`/dining/orders/${id}/status`, { status });
      toast.success(data.message);
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Culinary Fulfillment</p>
        <h2 className="text-2xl font-light text-royal-green mt-1">In-Room Dining Orders</h2>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading kitchen queue..." />
      ) : orders.length === 0 ? (
        <div className="card-luxury p-12 text-center text-xs text-royal-muted space-y-2">
          <Utensils className="w-6 h-6 text-royal-gold mx-auto" />
          <p>No room service orders placed yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {orders.map((o) => (
            <div key={o.id} className="card-luxury p-6 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-royal-green">
                    {o.orderCode} — Room {o.booking?.room?.roomNumber || o.roomId}
                  </p>
                  <p className="text-[11px] text-royal-muted">
                    {o.booking?.user?.name || 'Guest'} · {formatDateTime(o.createdAt)}
                  </p>
                </div>
                <StatusBadge status={o.status} />
              </div>

              <ul className="text-xs space-y-1 border-y border-royal-sand py-3">
                {o.items.map((item) => (
                  <li key={item.id} className="flex justify-between">
                    <span>
                      {item.quantity}× {item.name}
                    </span>
                    <span>{formatCurrency(item.price * item.quantity)}</span>
                  </li>
                ))}
              </ul>

              {o.notes && <p className="text-[11px] text-royal-muted italic">Note: {o.notes}</p>}

              <div className="flex items-center justify-between pt-1">
                <span className="text-sm font-semibold text-royal-green">
                  Total: {formatCurrency(o.totalAmount)}
                </span>
                <div className="flex gap-1.5 flex-wrap">
                  {['PREPARING', 'ON_THE_WAY', 'DELIVERED'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={o.status === st}
                      onClick={() => updateStatus(o.id, st)}
                      className={`px-2.5 py-1 text-[10px] uppercase tracking-wider border ${
                        o.status === st
                          ? 'bg-royal-green text-royal-gold border-royal-green'
                          : 'border-royal-sand text-royal-green hover:border-royal-gold'
                      }`}
                    >
                      {st.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
