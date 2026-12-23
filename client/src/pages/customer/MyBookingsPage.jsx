import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  FileDown,
  KeyRound,
  Lock,
  MailCheck,
  MessageSquare,
  PlusCircle,
  ShieldAlert,
  User,
  Utensils,
  XCircle,
} from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import Modal from '../../components/Modal.jsx';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/format.js';

export default function MyBookingsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sosBooking, setSosBooking] = useState(null);
  const [sosCategory, setSosCategory] = useState('URGENT_ASSISTANCE');
  const [sosMessage, setSosMessage] = useState('');
  const [sendingSos, setSendingSos] = useState(false);

  const downloadInvoice = async (b) => {
    try {
      const res = await api.get(`/invoices/${b.id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `Grand-Royal-Invoice-${b.bookingCode}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Invoice PDF downloaded.');
    } catch (err) {
      toast.error(getApiError(err, 'Could not download invoice.'));
    }
  };

  const sendSos = async (e) => {
    e.preventDefault();
    setSendingSos(true);
    try {
      const { data } = await api.post('/alerts/sos', {
        bookingId: sosBooking?.id || null,
        category: sosCategory,
        message: sosMessage,
      });
      toast.success(data.message);
      setSosBooking(null);
      setSosMessage('');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSendingSos(false);
    }
  };

  useEffect(() => {
    api
      .get('/bookings/my')
      .then(({ data }) => setBookings(data.bookings))
      .catch((err) => toast.error(getApiError(err)))
      .finally(() => setLoading(false));
  }, [toast]);

  return (
    <div className="pt-28 pb-20 min-h-screen bg-royal-cream">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-8">
        {/* Customer Header Card */}
        <div className="bg-royal-green text-white p-8 border border-royal-gold/40 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-royal-deep border border-royal-gold flex items-center justify-center">
              <User className="w-6 h-6 text-royal-gold" />
            </div>
            <div>
              <p className="eyebrow">Guest Dashboard</p>
              <h1 className="text-2xl sm:text-3xl font-light tracking-wide">
                Welcome, {user?.name}
              </h1>
              <p className="text-xs text-white/70 mt-0.5">
                Customer ID:{' '}
                <span className="text-royal-gold font-semibold tracking-wider">
                  {user?.customerId}
                </span>{' '}
                · {user?.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link to="/search" className="btn-gold py-2.5 px-5">
              <PlusCircle className="w-3.5 h-3.5" />
              New Reservation
            </Link>
            <Link to="/door-simulator" className="btn-outline-gold py-2.5 px-5">
              <KeyRound className="w-3.5 h-3.5" />
              Door Simulator
            </Link>
            <Link to="/room-service" className="btn-outline-gold py-2.5 px-5 border-white/30 text-white hover:border-royal-gold">
              <Utensils className="w-3.5 h-3.5" />
              Room Service
            </Link>
            <Link to="/feedback" className="btn-outline-gold py-2.5 px-5 border-white/30 text-white hover:border-royal-gold">
              <MessageSquare className="w-3.5 h-3.5" />
              Feedback
            </Link>
            <button
              type="button"
              onClick={() => setSosBooking({ id: bookings[0]?.id || null, bookingCode: bookings[0]?.bookingCode || 'General Stay' })}
              className="inline-flex items-center gap-1.5 bg-red-700 hover:bg-red-600 text-white px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] transition-colors"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              SOS Alert
            </button>
          </div>
        </div>

        {/* Security Note */}
        <div className="bg-white border-l-4 border-royal-gold p-4 shadow-card flex items-start gap-3 text-xs text-royal-muted">
          <Lock className="w-4 h-4 text-royal-gold shrink-0 mt-0.5" />
          <p>
            <strong className="text-royal-green">Smart Digital Lock Privacy Policy:</strong> Your
            6-digit suite PIN is never shown on any screen. Check your registered private email for
            your PIN. Below you can track your Customer ID, Booking ID, room number, stay dates,
            lock status, and PIN email delivery status.
          </p>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading your reservations..." />
        ) : bookings.length === 0 ? (
          <div className="card-luxury p-16 text-center">
            <p className="text-xl font-light text-royal-green mb-2">
              You have no reservations yet.
            </p>
            <p className="text-xs text-royal-muted mb-6">
              Discover our Deluxe Rooms, Premium Rooms, and Luxury Suites to begin your stay.
            </p>
            <Link to="/rooms" className="btn-gold">
              Explore Rooms
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {bookings.map((b) => {
              const lock = b.smartLock;
              const isLockedOut = lock?.status === 'LOCKED_OUT';
              return (
                <article
                  key={b.id}
                  className={`card-luxury overflow-hidden ${
                    isLockedOut ? 'border-red-500 ring-1 ring-red-400' : ''
                  }`}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12">
                    <div className="lg:col-span-3 h-52 lg:h-auto bg-royal-deep relative">
                      <img
                        src={b.room?.images?.[0]}
                        alt={b.room?.name}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-3 left-3 bg-royal-green/90 text-royal-gold text-[10px] font-medium uppercase tracking-[0.18em] px-2.5 py-1 border border-royal-gold/40">
                        Room {b.room?.roomNumber}
                      </span>
                    </div>

                    <div className="lg:col-span-9 p-6 sm:p-7 space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <StatusBadge status={b.status} />
                            {b.payment && <StatusBadge status={b.payment.status} label={`Payment: ${b.payment.status}`} />}
                            {isLockedOut && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-red-700">
                                <ShieldAlert className="w-3.5 h-3.5" />
                                Lockout Alert Sent to Admin
                              </span>
                            )}
                          </div>
                          <h2 className="text-xl font-medium text-royal-green">{b.room?.name}</h2>
                        </div>
                        <div className="text-left sm:text-right">
                          <p className="text-[10px] uppercase tracking-[0.18em] text-royal-muted">
                            Total Amount
                          </p>
                          <p className="text-lg font-semibold text-royal-green">
                            {formatCurrency(b.totalAmount)}
                          </p>
                        </div>
                      </div>

                      {/* Smart Digital Lock Dashboard Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 bg-royal-cream border border-royal-sand p-4 text-xs">
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.14em] text-royal-muted">
                            Customer ID
                          </p>
                          <p className="font-semibold text-royal-green mt-1">
                            {user?.customerId}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.14em] text-royal-muted">
                            Booking ID
                          </p>
                          <p className="font-semibold text-royal-green mt-1">{b.bookingCode}</p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.14em] text-royal-muted">
                            Room No.
                          </p>
                          <p className="font-semibold text-royal-green mt-1">
                            {b.room?.roomNumber}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.14em] text-royal-muted flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-royal-gold" /> Check-In
                          </p>
                          <p className="font-medium text-royal-green mt-1">
                            {formatDate(b.checkInDate)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.14em] text-royal-muted flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-royal-gold" /> Check-Out
                          </p>
                          <p className="font-medium text-royal-green mt-1">
                            {formatDate(b.checkOutDate)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.14em] text-royal-muted">
                            Lock Status
                          </p>
                          <div className="mt-1">
                            {lock ? <StatusBadge status={lock.status} /> : <span className="text-royal-muted">Pending Pay</span>}
                          </div>
                        </div>
                      </div>

                      {/* PIN Delivery Row */}
                      {lock && (
                        <div className="flex flex-wrap items-center justify-between gap-3 text-xs border-t border-royal-sand pt-4">
                          <div className="flex items-center gap-2 text-royal-muted">
                            <MailCheck className="w-4 h-4 text-royal-gold" />
                            <span>PIN Email Delivery:</span>
                            <StatusBadge status={lock.pinDeliveryStatus} />
                            {lock.pinSentAt && (
                              <span className="text-[11px] text-royal-muted">
                                ({formatDateTime(lock.pinSentAt)})
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-royal-muted">
                            Door: <strong className="text-royal-green">{lock.doorState}</strong> ·
                            Failed Attempts:{' '}
                            <strong
                              className={lock.failedAttempts >= 2 ? 'text-red-700' : 'text-royal-green'}
                            >
                              {lock.failedAttempts} / 3
                            </strong>
                          </div>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        {b.status === 'PENDING_PAYMENT' && (
                          <Link to={`/payment/${b.id}`} className="btn-gold py-2 px-5">
                            Complete Payment
                          </Link>
                        )}
                        {lock && b.status !== 'CANCELLED' && (
                          <Link
                            to={`/door-simulator?bookingCode=${encodeURIComponent(b.bookingCode)}`}
                            className="btn-primary py-2 px-5"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            Open Door Keypad
                          </Link>
                        )}
                        {b.status === 'CONFIRMED' && (
                          <Link to={`/booking-confirmation/${b.id}`} className="btn-outline-dark py-2 px-4">
                            View Confirmation
                          </Link>
                        )}
                        {['PENDING_PAYMENT', 'CONFIRMED'].includes(b.status) && (
                          <Link
                            to={`/cancel-booking/${b.id}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-[11px] font-medium uppercase tracking-[0.16em] text-rose-700 border border-rose-200 hover:bg-rose-50 transition-colors"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Cancel Booking
                          </Link>
                        )}
                        {['CHECKED_IN', 'CHECKED_OUT'].includes(b.status) && (
                          <Link
                            to={`/feedback?bookingId=${b.id}`}
                            className="btn-outline-dark py-2 px-4"
                          >
                            Leave Review
                          </Link>
                        )}
                        {b.payment?.status === 'PAID' && (
                          <button
                            type="button"
                            onClick={() => downloadInvoice(b)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-[11px] font-medium uppercase tracking-[0.16em] border border-royal-gold/70 text-royal-green hover:bg-royal-gold transition-colors"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                            PDF Invoice
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Emergency SOS Modal */}
      <Modal
        open={Boolean(sosBooking)}
        onClose={() => setSosBooking(null)}
        title="Dispatch Emergency SOS Alert"
        subtitle="24/7 Priority Security & Concierge"
        size="md"
      >
        <form onSubmit={sendSos} className="space-y-4">
          <div className="p-3.5 bg-red-50 border border-red-200 text-red-900 text-xs leading-relaxed">
            This sends an immediate <strong>CRITICAL</strong> notification to both the Admin and
            Front Desk teams with your Customer ID and suite location.
          </div>
          <div>
            <label className="label-luxury">Emergency Type</label>
            <select
              value={sosCategory}
              onChange={(e) => setSosCategory(e.target.value)}
              className="input-luxury"
            >
              <option value="URGENT_ASSISTANCE">Urgent Assistance</option>
              <option value="SECURITY">Security Concern</option>
              <option value="MEDICAL">Medical Emergency</option>
              <option value="FIRE_SAFETY">Fire / Safety Hazard</option>
            </select>
          </div>
          <div>
            <label className="label-luxury">Details *</label>
            <textarea
              required
              minLength={5}
              rows={3}
              value={sosMessage}
              onChange={(e) => setSosMessage(e.target.value)}
              placeholder="Briefly describe the situation and your location..."
              className="input-luxury"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setSosBooking(null)} className="btn-outline-dark py-2">
              Cancel
            </button>
            <button
              type="submit"
              disabled={sendingSos}
              className="bg-red-700 hover:bg-red-800 text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em]"
            >
              {sendingSos ? 'Dispatching...' : 'Send Emergency Alert'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
