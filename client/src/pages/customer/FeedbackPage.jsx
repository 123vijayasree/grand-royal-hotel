import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Star } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate } from '../../utils/format.js';

export default function FeedbackPage() {
  const [params] = useSearchParams();
  const toast = useToast();

  const [bookings, setBookings] = useState([]);
  const [myFeedbacks, setMyFeedbacks] = useState([]);
  const [bookingId, setBookingId] = useState(params.get('bookingId') || '');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      const [bRes, fRes] = await Promise.all([api.get('/bookings/my'), api.get('/feedback/my')]);
      setBookings(bRes.data.bookings);
      setMyFeedbacks(fRes.data.feedbacks);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/feedback', {
        bookingId: bookingId ? Number(bookingId) : null,
        rating,
        title,
        comment,
      });
      toast.success(data.message);
      setTitle('');
      setComment('');
      setRating(5);
      await loadData();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-28 pb-20 min-h-screen bg-royal-cream">
      <div className="max-w-5xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form onSubmit={handleSubmit} className="lg:col-span-7 card-luxury p-8 space-y-5">
          <div>
            <p className="eyebrow">Guest Reflections</p>
            <h1 className="text-2xl font-light text-royal-green mt-1">
              Share Your Experience
            </h1>
            <div className="gold-divider mt-3" />
          </div>

          <div>
            <label className="label-luxury">Link to a Stay (Optional)</label>
            <select
              value={bookingId}
              onChange={(e) => setBookingId(e.target.value)}
              className="input-luxury"
            >
              <option value="">General Resort Feedback</option>
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bookingCode} — Suite {b.room?.roomNumber} ({b.room?.name})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-luxury">Overall Rating</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className="p-2 border border-royal-sand hover:border-royal-gold bg-royal-cream transition-colors"
                  aria-label={`Rate ${n} stars`}
                >
                  <Star
                    className={`w-6 h-6 ${
                      n <= rating ? 'text-royal-gold fill-royal-gold' : 'text-royal-sand'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label-luxury">Headline *</label>
            <input
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Serene suite and attentive butler care"
              className="input-luxury"
            />
          </div>

          <div>
            <label className="label-luxury">Your Review *</label>
            <textarea
              required
              minLength={10}
              rows={5}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell us what made your Grand Royal stay memorable..."
              className="input-luxury"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-gold">
            {submitting ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </form>

        <div className="lg:col-span-5 space-y-4">
          <h2 className="eyebrow">Your Submitted Reviews</h2>
          <div className="gold-divider mb-4" />
          {myFeedbacks.length === 0 ? (
            <div className="card-luxury p-6 text-xs text-royal-muted">
              You have not submitted any reviews yet.
            </div>
          ) : (
            myFeedbacks.map((f) => (
              <div key={f.id} className="card-luxury p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex gap-1 text-royal-gold">
                    {Array.from({ length: f.rating }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-royal-gold" />
                    ))}
                  </div>
                  <span className="text-[10px] text-royal-muted">{formatDate(f.createdAt)}</span>
                </div>
                <p className="text-sm font-medium text-royal-green">{f.title}</p>
                <p className="text-xs text-royal-muted leading-relaxed">{f.comment}</p>
                {f.booking && (
                  <p className="text-[10px] uppercase tracking-[0.16em] text-royal-goldDark pt-1">
                    {f.booking.bookingCode} · Room {f.booking.room?.roomNumber}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
