import React, { useEffect, useState } from 'react';
import { KeyRound, LockOpen, RefreshCw, RotateCcw, ShieldAlert } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatDateTime } from '../../utils/format.js';

export default function AdminLocks() {
  const toast = useToast();
  const [locks, setLocks] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/locks');
      setLocks(data.locks);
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

  const act = async (url, confirmMsg) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    try {
      const { data } = await api.post(url);
      toast.success(data.message);
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Security Console</p>
        <h2 className="text-2xl font-light text-royal-green mt-1">
          Smart Digital Locks Management
        </h2>
        <p className="text-xs text-royal-muted mt-1">
          Zero-exposure policy: Administrators can monitor status, clear lockouts, override doors,
          and regenerate hashed PINs via private email — plaintext PINs are never visible here.
        </p>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading digital lock telemetry..." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {locks.map((l) => {
            const isLockedOut = l.status === 'LOCKED_OUT';
            return (
              <div
                key={l.id}
                className={`card-luxury p-6 space-y-4 ${
                  isLockedOut ? 'border-red-500 ring-1 ring-red-400 bg-red-50/30' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 flex items-center justify-center border ${
                        isLockedOut
                          ? 'bg-red-700 text-white border-red-800'
                          : 'bg-royal-green text-royal-gold border-royal-gold/40'
                      }`}
                    >
                      {isLockedOut ? (
                        <ShieldAlert className="w-5 h-5" />
                      ) : (
                        <KeyRound className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-royal-green">
                        Room {l.room?.roomNumber} — {l.room?.name}
                      </p>
                      <p className="text-[11px] text-royal-muted">
                        {l.booking?.bookingCode} · {l.booking?.user?.name} (
                        {l.booking?.user?.customerId})
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={l.status} />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-royal-cream border border-royal-sand p-3.5 text-xs">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-royal-muted">Door</p>
                    <div className="mt-1">
                      <StatusBadge status={l.doorState} />
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-royal-muted">
                      PIN Delivery
                    </p>
                    <div className="mt-1">
                      <StatusBadge status={l.pinDeliveryStatus} />
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-royal-muted">
                      Failures
                    </p>
                    <p
                      className={`font-semibold mt-1 ${
                        l.failedAttempts >= 3
                          ? 'text-red-700'
                          : l.failedAttempts >= 1
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {l.failedAttempts} / 3
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-royal-muted">
                      Last Unlock
                    </p>
                    <p className="text-[11px] mt-1">{formatDateTime(l.lastUnlockedAt)}</p>
                  </div>
                </div>

                {l.pinDeliveryStatus === 'FAILED' && l.pinDeliveryNote && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-[11px] leading-relaxed">
                    <strong>Email Error:</strong> {l.pinDeliveryNote}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  {l.pinDeliveryStatus === 'FAILED' && (
                    <button
                      type="button"
                      onClick={() =>
                        act(
                          `/admin/locks/${l.id}/regenerate-pin`,
                          `Resend a new 6-digit Smart Lock PIN email to ${l.booking?.user?.email}?`
                        )
                      }
                      className="inline-flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white px-3.5 py-2 text-[10px] uppercase tracking-wider font-semibold"
                    >
                      <RefreshCw className="w-3 h-3" /> Resend PIN Email
                    </button>
                  )}
                  {isLockedOut && (
                    <button
                      type="button"
                      onClick={() => act(`/admin/locks/${l.id}/reset-lockout`)}
                      className="inline-flex items-center gap-1.5 bg-red-700 hover:bg-red-800 text-white px-3.5 py-2 text-[10px] uppercase tracking-wider font-medium"
                    >
                      <RotateCcw className="w-3 h-3" /> Clear Lockout
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => act(`/admin/locks/${l.id}/override-unlock`)}
                    className="inline-flex items-center gap-1.5 bg-royal-green text-royal-gold hover:bg-royal-emerald px-3.5 py-2 text-[10px] uppercase tracking-wider"
                  >
                    <LockOpen className="w-3 h-3" />
                    {l.doorState === 'LOCKED' ? 'Override Unlock' : 'Lock Door'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      act(
                        `/admin/locks/${l.id}/regenerate-pin`,
                        `Regenerate a new 6-digit PIN hash and email it to ${l.booking?.user?.email}? The old PIN will stop working.`
                      )
                    }
                    className="inline-flex items-center gap-1.5 border border-royal-gold text-royal-green hover:bg-royal-gold px-3.5 py-2 text-[10px] uppercase tracking-wider transition-colors"
                  >
                    <RefreshCw className="w-3 h-3" /> Reissue &amp; Email PIN
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
