import React, { useEffect, useState } from 'react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { formatDateTime } from '../../utils/format.js';

const EVENT_COLORS = {
  ACCESS_GRANTED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  PIN_ACTIVATED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  PIN_GENERATED: 'bg-royal-ivory text-royal-green border-royal-gold/40',
  PIN_EMAILED: 'bg-sky-50 text-sky-800 border-sky-200',
  ACCESS_DENIED_WRONG_PIN: 'bg-amber-50 text-amber-800 border-amber-200',
  ACCESS_DENIED_INACTIVE: 'bg-amber-50 text-amber-800 border-amber-200',
  ACCESS_DENIED_EXPIRED: 'bg-slate-100 text-slate-700 border-slate-300',
  ACCESS_DENIED_LOCKED_OUT: 'bg-red-700 text-white border-red-800',
  LOCKED_OUT: 'bg-red-700 text-white border-red-800',
  ADMIN_RESET: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  ADMIN_UNLOCK: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  PIN_EXPIRED: 'bg-slate-100 text-slate-700 border-slate-300',
  PIN_REVOKED: 'bg-rose-50 text-rose-800 border-rose-200',
  DOOR_LOCKED: 'bg-stone-100 text-stone-700 border-stone-200',
};

export default function AdminAccessLogs() {
  const toast = useToast();
  const [logs, setLogs] = useState([]);
  const [eventType, setEventType] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const load = async (filter = eventType) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/access-logs?eventType=${filter}`);
      setLogs(data.logs);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(eventType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventType]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Security Audit Trail</p>
          <h2 className="text-2xl font-light text-royal-green mt-1">
            Smart Digital Lock Access Logs
          </h2>
        </div>

        <select
          value={eventType}
          onChange={(e) => setEventType(e.target.value)}
          className="input-luxury py-2 text-xs w-60"
        >
          <option value="ALL">All Events</option>
          <option value="ACCESS_GRANTED">Access Granted</option>
          <option value="ACCESS_DENIED_WRONG_PIN">Wrong PIN Attempt</option>
          <option value="LOCKED_OUT">Emergency Lockout</option>
          <option value="ACCESS_DENIED_INACTIVE">Inactive PIN Rejected</option>
          <option value="ACCESS_DENIED_EXPIRED">Expired PIN Rejected</option>
          <option value="PIN_ACTIVATED">PIN Activated</option>
          <option value="PIN_EXPIRED">PIN Expired</option>
          <option value="ADMIN_RESET">Admin Reset</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading security audit trail..." />
      ) : (
        <div className="card-luxury overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-royal-cream text-[10px] uppercase tracking-[0.16em] text-royal-muted">
              <tr>
                <th className="px-5 py-3.5">Timestamp</th>
                <th className="px-5 py-3.5">Event</th>
                <th className="px-5 py-3.5">Room / Booking</th>
                <th className="px-5 py-3.5">Actor</th>
                <th className="px-5 py-3.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-royal-sand/70">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-royal-cream/50">
                  <td className="px-5 py-3.5 whitespace-nowrap text-royal-muted">
                    {formatDateTime(log.createdAt)}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <span
                      className={`inline-block px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider border ${
                        EVENT_COLORS[log.eventType] || 'bg-stone-100 text-stone-700 border-stone-200'
                      }`}
                    >
                      {log.eventType.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <p className="font-medium text-royal-green">
                      {log.room ? `Room ${log.room.roomNumber}` : '—'}
                    </p>
                    <p className="text-[11px] text-royal-muted">
                      {log.booking?.bookingCode || '—'}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium">{log.actorRole || 'SYSTEM'}</p>
                    <p className="text-[11px] text-royal-muted">{log.actorEmail || '—'}</p>
                  </td>
                  <td className="px-5 py-3.5 text-royal-muted max-w-md">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
