import React, { useEffect, useState } from 'react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { CATEGORY_LABELS, formatCurrency } from '../../utils/format.js';

export default function ReceptionistRooms() {
  const toast = useToast();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/receptionist/rooms');
      setRooms(data.rooms);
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

  const setRoomStatus = async (id, status) => {
    try {
      const { data } = await api.patch(`/receptionist/rooms/${id}/status`, { status });
      toast.success(data.message);
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Live Suite Board</p>
        <h2 className="text-2xl font-light text-royal-green mt-1">
          Room Allocation &amp; Housekeeping Status
        </h2>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading rooms..." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {rooms.map((r) => (
            <div key={r.id} className="card-luxury p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.18em] text-royal-goldDark">
                    {CATEGORY_LABELS[r.category]} · Floor {r.floor}
                  </p>
                  <h3 className="text-base font-semibold text-royal-green">
                    Room {r.roomNumber} — {r.name}
                  </h3>
                  <p className="text-xs text-royal-muted">
                    {formatCurrency(r.pricePerNight)} / night · Max {r.capacity} guests
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </div>

              {['AVAILABLE', 'CLEANING', 'MAINTENANCE'].includes(r.status) && (
                <div className="flex gap-2 pt-2 border-t border-royal-sand">
                  {['AVAILABLE', 'CLEANING', 'MAINTENANCE'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={r.status === st}
                      onClick={() => setRoomStatus(r.id, st)}
                      className={`flex-1 py-1.5 text-[10px] uppercase tracking-wider border transition-colors ${
                        r.status === st
                          ? 'bg-royal-green text-royal-gold border-royal-green'
                          : 'border-royal-sand text-royal-green hover:border-royal-gold'
                      }`}
                    >
                      {st === 'AVAILABLE' ? 'Ready' : st === 'CLEANING' ? 'Cleaning' : 'Maint.'}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
