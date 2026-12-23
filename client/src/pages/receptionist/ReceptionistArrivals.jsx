import React, { useEffect, useState } from 'react';
import { ArrowRightLeft, LogIn, LogOut, RefreshCw, ShieldCheck } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import Modal from '../../components/Modal.jsx';
import { formatDate } from '../../utils/format.js';

export default function ReceptionistArrivals() {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [scope, setScope] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const [verifyModal, setVerifyModal] = useState(null);
  const [idProofType, setIdProofType] = useState('Passport');
  const [idProofNumber, setIdProofNumber] = useState('');

  const [allocModal, setAllocModal] = useState(null);
  const [availableRooms, setAvailableRooms] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState('');

  const load = async (s = scope) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/receptionist/bookings?scope=${s}`);
      setBookings(data.bookings);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(scope);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  const openVerify = (b) => {
    setVerifyModal(b);
    setIdProofType(b.user?.idProofType || 'Passport');
    setIdProofNumber(b.user?.idProofNumber || '');
  };

  const confirmCheckIn = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post(`/receptionist/bookings/${verifyModal.id}/verify-checkin`, {
        idProofType,
        idProofNumber,
      });
      toast.success(data.message);
      setVerifyModal(null);
      await load(scope);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleCheckOut = async (b) => {
    if (!window.confirm(`Check out ${b.user?.name} from Room ${b.room?.roomNumber}? The Smart Lock PIN will expire immediately.`)) return;
    try {
      const { data } = await api.post(`/receptionist/bookings/${b.id}/check-out`);
      toast.success(data.message);
      await load(scope);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const openAllocate = async (b) => {
    setAllocModal(b);
    setSelectedRoomId('');
    try {
      const { data } = await api.get(`/receptionist/available-rooms/${b.id}`);
      setAvailableRooms(data.rooms);
      if (data.rooms[0]) setSelectedRoomId(String(data.rooms[0].id));
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const confirmAllocate = async (e) => {
    e.preventDefault();
    if (!selectedRoomId) return;
    try {
      const { data } = await api.post(`/receptionist/bookings/${allocModal.id}/allocate-room`, {
        newRoomId: Number(selectedRoomId),
      });
      toast.success(data.message);
      setAllocModal(null);
      await load(scope);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const resendPin = async (b) => {
    if (!window.confirm(`Reissue and privately email a new 6-digit Smart Lock PIN to ${b.user?.email}?`)) return;
    try {
      const { data } = await api.post(`/receptionist/bookings/${b.id}/resend-pin`);
      toast.success(data.message);
      await load(scope);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Booking Verification &amp; Allocation</p>
          <h2 className="text-2xl font-light text-royal-green mt-1">
            Check-Ins &amp; Departures
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            ['ALL', 'All Reservations'],
            ['ARRIVALS', 'Confirmed Arrivals'],
            ['DEPARTURES', 'In-House Guests'],
            ['PENDING_PAYMENT', 'Pending Payment'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setScope(key)}
              className={`px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.14em] border ${
                scope === key
                  ? 'bg-royal-green text-royal-gold border-royal-green'
                  : 'bg-white text-royal-green border-royal-sand hover:border-royal-gold'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading front desk reservations..." />
      ) : (
        <div className="card-luxury overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-royal-cream text-[10px] uppercase tracking-[0.16em] text-royal-muted">
              <tr>
                <th className="px-5 py-3.5">Booking</th>
                <th className="px-5 py-3.5">Guest</th>
                <th className="px-5 py-3.5">Room</th>
                <th className="px-5 py-3.5">Dates</th>
                <th className="px-5 py-3.5">Smart Lock</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Front Desk Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-royal-sand/70">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-royal-cream/40">
                  <td className="px-5 py-3.5 font-semibold text-royal-green">{b.bookingCode}</td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium">{b.user?.name}</p>
                    <p className="text-[11px] text-royal-muted">{b.user?.customerId}</p>
                  </td>
                  <td className="px-5 py-3.5 font-medium">Room {b.room?.roomNumber}</td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    {formatDate(b.checkInDate)} → {formatDate(b.checkOutDate)}
                  </td>
                  <td className="px-5 py-3.5">
                    {b.smartLock ? <StatusBadge status={b.smartLock.status} /> : '—'}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-1.5">
                    {['CONFIRMED', 'CHECKED_IN'].includes(b.status) && (
                      <button
                        type="button"
                        onClick={() => openAllocate(b)}
                        className="inline-flex items-center gap-1 border border-royal-sand hover:border-royal-gold px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-royal-green"
                      >
                        <ArrowRightLeft className="w-3 h-3" /> Room
                      </button>
                    )}
                    {b.status === 'CONFIRMED' && (
                      <button
                        type="button"
                        onClick={() => openVerify(b)}
                        className="inline-flex items-center gap-1 bg-royal-green text-royal-gold px-3 py-1.5 text-[10px] uppercase tracking-wider hover:bg-royal-emerald"
                      >
                        <LogIn className="w-3 h-3" /> Verify &amp; Check-In
                      </button>
                    )}
                    {b.status === 'CHECKED_IN' && (
                      <button
                        type="button"
                        onClick={() => handleCheckOut(b)}
                        className="inline-flex items-center gap-1 bg-royal-gold text-royal-green px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider hover:bg-royal-goldLight"
                      >
                        <LogOut className="w-3 h-3" /> Check-Out
                      </button>
                    )}
                    {['CONFIRMED', 'CHECKED_IN'].includes(b.status) && (
                      <button
                        type="button"
                        onClick={() => resendPin(b)}
                        className="inline-flex items-center gap-1 border border-royal-gold/60 px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-royal-green hover:bg-royal-gold/20"
                        title="Blindly reissue & email new PIN"
                      >
                        <RefreshCw className="w-3 h-3" /> PIN
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Verify ID & Check-In Modal */}
      <Modal
        open={Boolean(verifyModal)}
        onClose={() => setVerifyModal(null)}
        title="Verify Guest ID & Check-In"
        subtitle={verifyModal?.bookingCode}
        size="md"
      >
        <form onSubmit={confirmCheckIn} className="space-y-4">
          <div className="bg-royal-cream border border-royal-sand p-4 text-xs space-y-1">
            <p className="font-semibold text-royal-green">{verifyModal?.user?.name}</p>
            <p className="text-royal-muted">
              Suite {verifyModal?.room?.roomNumber} — {verifyModal?.room?.name}
            </p>
          </div>
          <div>
            <label className="label-luxury">ID Proof Type *</label>
            <select
              value={idProofType}
              onChange={(e) => setIdProofType(e.target.value)}
              className="input-luxury"
            >
              <option value="Passport">Passport</option>
              <option value="Driver License">Driver License</option>
              <option value="National ID">National ID</option>
            </select>
          </div>
          <div>
            <label className="label-luxury">ID Proof Number *</label>
            <input
              required
              minLength={3}
              value={idProofNumber}
              onChange={(e) => setIdProofNumber(e.target.value)}
              placeholder="Enter verified ID number"
              className="input-luxury"
            />
          </div>
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            Completing verification activates the guest&apos;s hashed Smart Digital Lock PIN for Suite{' '}
            {verifyModal?.room?.roomNumber}.
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setVerifyModal(null)} className="btn-outline-dark py-2">
              Cancel
            </button>
            <button type="submit" className="btn-gold py-2">
              Confirm Check-In
            </button>
          </div>
        </form>
      </Modal>

      {/* Room Allocation Modal */}
      <Modal
        open={Boolean(allocModal)}
        onClose={() => setAllocModal(null)}
        title="Allocate / Reassign Suite"
        subtitle={allocModal?.bookingCode}
        size="md"
      >
        <form onSubmit={confirmAllocate} className="space-y-4">
          <p className="text-xs text-royal-muted">
            Current suite: <strong className="text-royal-green">Room {allocModal?.room?.roomNumber}</strong>.
            Only conflict-free rooms matching guest capacity ({allocModal?.guests}) are listed below.
          </p>
          {availableRooms.length === 0 ? (
            <p className="p-4 bg-amber-50 border border-amber-200 text-amber-800 text-xs">
              No other conflict-free suites are available for these dates.
            </p>
          ) : (
            <select
              required
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              className="input-luxury"
            >
              {availableRooms.map((r) => (
                <option key={r.id} value={r.id}>
                  Room {r.roomNumber} — {r.name} ({r.category}, max {r.capacity})
                </option>
              ))}
            </select>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setAllocModal(null)} className="btn-outline-dark py-2">
              Cancel
            </button>
            <button type="submit" disabled={!selectedRoomId} className="btn-gold py-2">
              Confirm Reallocation
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
