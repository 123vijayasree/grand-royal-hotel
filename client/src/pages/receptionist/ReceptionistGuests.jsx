import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';

export default function ReceptionistGuests() {
  const toast = useToast();
  const [guests, setGuests] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async (search = '') => {
    setLoading(true);
    try {
      const { data } = await api.get(`/receptionist/guests${search ? `?q=${encodeURIComponent(search)}` : ''}`);
      setGuests(data.guests);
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Guest Details</p>
          <h2 className="text-2xl font-light text-royal-green mt-1">Guest Directory</h2>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load(q);
          }}
          className="flex gap-2"
        >
          <div className="relative">
            <Search className="w-4 h-4 text-royal-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name, email, phone..."
              className="input-luxury py-2 pl-9 text-xs w-64"
            />
          </div>
          <button type="submit" className="btn-primary py-2 px-4">
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <LoadingSpinner label="Searching guest records..." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {guests.map((g) => (
            <div key={g.id} className="card-luxury p-6 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-royal-goldDark">
                    {g.customerId}
                  </p>
                  <h3 className="text-lg font-medium text-royal-green">{g.name}</h3>
                  <p className="text-xs text-royal-muted">
                    {g.email} · {g.phone || 'No phone'}
                  </p>
                </div>
                <span className="text-[10px] uppercase tracking-wider bg-royal-cream border border-royal-sand px-2.5 py-1">
                  {g.bookings.length} Stay(s)
                </span>
              </div>
              <p className="text-xs text-royal-muted">
                ID Proof:{' '}
                <strong className="text-royal-green">
                  {g.idProofType ? `${g.idProofType} — ${g.idProofNumber || 'Pending'}` : 'Not provided'}
                </strong>
              </p>
              {g.bookings.length > 0 && (
                <div className="border-t border-royal-sand pt-3 space-y-1.5">
                  {g.bookings.slice(0, 3).map((b) => (
                    <div key={b.id} className="flex items-center justify-between text-xs">
                      <span>
                        <strong>{b.bookingCode}</strong> · Room {b.room?.roomNumber}
                      </span>
                      <StatusBadge status={b.status} />
                    </div>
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
