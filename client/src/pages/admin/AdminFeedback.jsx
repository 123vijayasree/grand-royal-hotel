import React, { useEffect, useState } from 'react';
import { Star, Trash2 } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { formatDate } from '../../utils/format.js';

export default function AdminFeedback() {
  const toast = useToast();
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/feedback');
      setFeedbacks(data.feedbacks);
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

  const toggleFeatured = async (id) => {
    try {
      const { data } = await api.patch(`/admin/feedback/${id}/toggle-featured`);
      toast.success(data.message);
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this guest feedback entry?')) return;
    try {
      await api.delete(`/admin/feedback/${id}`);
      toast.success('Feedback removed.');
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Guest Voice</p>
        <h2 className="text-2xl font-light text-royal-green mt-1">Feedback Moderation</h2>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading guest reviews..." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {feedbacks.map((f) => (
            <div key={f.id} className="card-luxury p-6 space-y-3 flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <div className="flex gap-1 text-royal-gold">
                  {Array.from({ length: f.rating }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-royal-gold" />
                  ))}
                </div>
                <span className="text-[11px] text-royal-muted">{formatDate(f.createdAt)}</span>
              </div>
              <h3 className="text-sm font-semibold text-royal-green">{f.title}</h3>
              <p className="text-xs text-royal-muted leading-relaxed flex-1">{f.comment}</p>
              <div className="text-[11px] text-royal-green pt-2 border-t border-royal-sand flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong>{f.user?.name}</strong> ({f.user?.customerId})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleFeatured(f.id)}
                    className={`px-3 py-1 text-[10px] uppercase tracking-wider border transition-colors ${
                      f.isFeatured
                        ? 'bg-royal-gold text-royal-green border-royal-gold font-semibold'
                        : 'border-royal-sand text-royal-green hover:border-royal-gold'
                    }`}
                  >
                    {f.isFeatured ? 'Featured ★' : 'Feature'}
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(f.id)}
                    className="p-1.5 border border-rose-200 text-rose-700 hover:bg-rose-50"
                    aria-label="Delete feedback"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
