import React, { useEffect, useState } from 'react';
import { Bell, Headphones } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatDateTime } from '../../utils/format.js';

export default function ReceptionistAssistance() {
  const toast = useToast();
  const [inquiries, setInquiries] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/receptionist/assistance');
      setInquiries(data.inquiries);
      setNotifications(data.notifications);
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

  const updateInquiry = async (id, status) => {
    try {
      const { data } = await api.patch(`/receptionist/assistance/${id}`, { status });
      toast.success(data.message);
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading guest assistance queue..." />;

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">Concierge Care</p>
        <h2 className="text-2xl font-light text-royal-green mt-1">
          Customer Assistance &amp; Alerts
        </h2>
      </div>

      <div className="card-luxury overflow-hidden">
        <div className="px-6 py-4 bg-royal-green text-white flex items-center gap-2">
          <Headphones className="w-4 h-4 text-royal-gold" />
          <h3 className="text-xs uppercase tracking-[0.2em]">Guest Inquiries</h3>
        </div>
        <div className="divide-y divide-royal-sand">
          {inquiries.length === 0 ? (
            <p className="p-6 text-xs text-royal-muted">No inquiries pending.</p>
          ) : (
            inquiries.map((inq) => (
              <div key={inq.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={inq.status} />
                    <span className="text-sm font-medium text-royal-green">{inq.subject}</span>
                  </div>
                  <p className="text-xs text-royal-muted">
                    {inq.name} ({inq.email}) · {formatDateTime(inq.createdAt)}
                  </p>
                  <p className="text-xs text-royal-ink/80 pt-1">{inq.message}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  {inq.status === 'NEW' && (
                    <button
                      type="button"
                      onClick={() => updateInquiry(inq.id, 'IN_PROGRESS')}
                      className="border border-royal-sand hover:border-royal-gold px-3 py-1.5 text-[10px] uppercase tracking-wider"
                    >
                      Assist
                    </button>
                  )}
                  {inq.status !== 'RESOLVED' && (
                    <button
                      type="button"
                      onClick={() => updateInquiry(inq.id, 'RESOLVED')}
                      className="bg-royal-green text-royal-gold px-3 py-1.5 text-[10px] uppercase tracking-wider"
                    >
                      Resolve
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="card-luxury overflow-hidden">
        <div className="px-6 py-4 bg-royal-ivory border-b border-royal-sand flex items-center gap-2">
          <Bell className="w-4 h-4 text-royal-goldDark" />
          <h3 className="text-xs uppercase tracking-[0.2em] font-semibold text-royal-green">
            Live Alerts &amp; Notifications
          </h3>
        </div>
        <div className="divide-y divide-royal-sand">
          {notifications.map((n) => (
            <div key={n.id} className={`p-4 space-y-1 ${n.severity === 'CRITICAL' && !n.resolvedAt ? 'bg-red-50/60' : ''}`}>
              <div className="flex items-center gap-2">
                <StatusBadge status={n.severity} />
                <span className="text-xs font-semibold text-royal-green">{n.title}</span>
                <span className="text-[10px] text-royal-muted ml-auto">{formatDateTime(n.createdAt)}</span>
              </div>
              <p className="text-xs text-royal-muted">{n.message}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
