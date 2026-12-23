import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, Mail } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatDateTime } from '../../utils/format.js';

export default function AdminNotifications() {
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/notifications');
      setNotifications(data.notifications);
      setInquiries(data.inquiries);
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

  const markRead = async (id) => {
    await api.patch(`/admin/notifications/${id}/read`);
    await load();
  };

  const resolve = async (id) => {
    await api.patch(`/admin/notifications/${id}/resolve`);
    toast.success('Alert resolved.');
    await load();
  };

  const markAllRead = async () => {
    await api.post('/admin/notifications/mark-all-read');
    toast.success('All notifications marked read.');
    await load();
  };

  const resolveInquiry = async (id) => {
    await api.patch(`/admin/inquiries/${id}`, { status: 'RESOLVED' });
    toast.success('Inquiry marked resolved.');
    await load();
  };

  if (loading) return <LoadingSpinner label="Loading notifications..." />;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Communications Center</p>
          <h2 className="text-2xl font-light text-royal-green mt-1">
            Emergency Alerts &amp; Guest Inquiries
          </h2>
        </div>
        <button type="button" onClick={markAllRead} className="btn-outline-dark py-2 px-4">
          <CheckCheck className="w-4 h-4" />
          Mark All Read
        </button>
      </div>

      {/* System & Security Alerts */}
      <div className="card-luxury overflow-hidden">
        <div className="px-6 py-4 bg-royal-green text-white flex items-center gap-2">
          <Bell className="w-4 h-4 text-royal-gold" />
          <h3 className="text-xs uppercase tracking-[0.2em] font-medium">
            Security &amp; Operational Notifications
          </h3>
        </div>
        <div className="divide-y divide-royal-sand">
          {notifications.length === 0 ? (
            <p className="p-6 text-xs text-royal-muted">No notifications yet.</p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  n.severity === 'CRITICAL' && !n.resolvedAt
                    ? 'bg-red-50/60'
                    : !n.isRead
                    ? 'bg-royal-ivory/50'
                    : 'bg-white'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={n.severity} />
                    <span className="text-[10px] uppercase tracking-wider text-royal-muted">
                      {n.type.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[10px] text-royal-muted">
                      · {formatDateTime(n.createdAt)}
                    </span>
                    {n.resolvedAt && (
                      <span className="text-[10px] text-emerald-700 font-semibold uppercase tracking-wider">
                        ✓ Resolved
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-medium text-royal-green">{n.title}</p>
                  <p className="text-xs text-royal-muted">{n.message}</p>
                </div>

                <div className="flex gap-2 shrink-0">
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => markRead(n.id)}
                      className="border border-royal-sand hover:border-royal-gold px-3 py-1.5 text-[10px] uppercase tracking-wider text-royal-green"
                    >
                      Mark Read
                    </button>
                  )}
                  {!n.resolvedAt && (
                    <button
                      type="button"
                      onClick={() => resolve(n.id)}
                      className="bg-royal-green text-royal-gold px-3 py-1.5 text-[10px] uppercase tracking-wider hover:bg-royal-emerald"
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

      {/* Contact Inquiries */}
      <div className="card-luxury overflow-hidden">
        <div className="px-6 py-4 bg-royal-ivory border-b border-royal-sand flex items-center gap-2">
          <Mail className="w-4 h-4 text-royal-goldDark" />
          <h3 className="text-xs uppercase tracking-[0.2em] font-semibold text-royal-green">
            Concierge Contact Inquiries
          </h3>
        </div>
        <div className="divide-y divide-royal-sand">
          {inquiries.length === 0 ? (
            <p className="p-6 text-xs text-royal-muted">No contact inquiries yet.</p>
          ) : (
            inquiries.map((inq) => (
              <div
                key={inq.id}
                className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={inq.status} />
                    <span className="text-sm font-medium text-royal-green">{inq.subject}</span>
                  </div>
                  <p className="text-xs text-royal-muted">
                    From <strong className="text-royal-ink">{inq.name}</strong> ({inq.email}
                    {inq.phone ? ` · ${inq.phone}` : ''}) · {formatDateTime(inq.createdAt)}
                  </p>
                  <p className="text-xs text-royal-ink/80 leading-relaxed pt-1">{inq.message}</p>
                </div>
                {inq.status !== 'RESOLVED' && (
                  <button
                    type="button"
                    onClick={() => resolveInquiry(inq.id)}
                    className="btn-outline-dark py-1.5 px-3 shrink-0"
                  >
                    Mark Resolved
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
