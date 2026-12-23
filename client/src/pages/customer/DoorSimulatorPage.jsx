import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Delete,
  KeyRound,
  Lock,
  LockOpen,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatDate } from '../../utils/format.js';

export default function DoorSimulatorPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();

  const [bookingCode, setBookingCode] = useState(
    searchParams.get('bookingCode') || 'GR-BK-2026-0001'
  );
  const [pin, setPin] = useState('');
  const [myLocks, setMyLocks] = useState([]);
  const [lockMeta, setLockMeta] = useState(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [feedback, setFeedback] = useState(null); // { granted, code, message }
  const [shaking, setShaking] = useState(false);

  const loadLockStatus = useCallback(async (code) => {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return;
    setLoadingStatus(true);
    setFeedback(null);
    try {
      const { data } = await api.get(`/locks/status/${encodeURIComponent(clean)}`);
      setLockMeta(data);
    } catch (err) {
      setLockMeta(null);
      setFeedback({ granted: false, code: 'NOT_FOUND', message: getApiError(err) });
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'CUSTOMER') {
      api
        .get('/locks/my')
        .then(({ data }) => {
          setMyLocks(data.locks || []);
          if (!searchParams.get('bookingCode') && data.locks?.[0]?.bookingCode) {
            const firstCode = data.locks[0].bookingCode;
            setBookingCode(firstCode);
            loadLockStatus(firstCode);
          }
        })
        .catch(() => {});
    }
  }, [user, searchParams, loadLockStatus]);

  useEffect(() => {
    if (bookingCode) loadLockStatus(bookingCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDigit = (digit) => {
    if (pin.length < 6) setPin((p) => p + digit);
  };

  const handleVerify = async () => {
    if (pin.length !== 6) {
      toast.error('Please enter a 6-digit PIN.');
      return;
    }
    setVerifying(true);
    try {
      const { data } = await api.post('/locks/verify', {
        bookingCode: bookingCode.trim().toUpperCase(),
        pin,
      });
      setFeedback(data);
      setLockMeta((prev) =>
        prev
          ? {
              ...prev,
              smartLock: data.smartLock,
              remainingAttempts: data.remainingAttempts,
            }
          : prev
      );
      toast.success(data.message);
      setPin('');
    } catch (err) {
      const resp = err?.response?.data;
      if (resp?.smartLock) {
        setFeedback(resp);
        setLockMeta((prev) =>
          prev
            ? {
                ...prev,
                smartLock: resp.smartLock,
                remainingAttempts: resp.remainingAttempts,
              }
            : prev
        );
      } else {
        setFeedback({ granted: false, code: 'ERROR', message: getApiError(err) });
      }
      setShaking(true);
      setTimeout(() => setShaking(false), 450);
      setPin('');
    } finally {
      setVerifying(false);
    }
  };

  const handleRelock = async () => {
    try {
      const { data } = await api.post('/locks/relock', { bookingCode });
      toast.info(data.message);
      setLockMeta((prev) => (prev ? { ...prev, smartLock: data.smartLock } : prev));
      setFeedback(null);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const smartLock = lockMeta?.smartLock;
  const isUnlocked = smartLock?.doorState === 'UNLOCKED';
  const isLockedOut = smartLock?.status === 'LOCKED_OUT';

  return (
    <div className="pt-28 pb-20 min-h-screen bg-royal-deep text-white relative overflow-hidden">
      <div className="absolute inset-0 opacity-15 bg-[radial-gradient(circle_at_top,#C5A46D,transparent_60%)]" />
      <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="eyebrow">Software Simulation Module</p>
          <h1 className="text-3xl sm:text-5xl font-light tracking-wide mt-2">
            Smart Digital Door Lock
          </h1>
          <div className="gold-divider-center my-5" />
          <p className="text-xs sm:text-sm text-white/70 font-light leading-relaxed">
            Enter the private 6-digit PIN emailed to your inbox. PINs work strictly after
            Receptionist/Admin check-in verification and expire at check-out. Three consecutive
            wrong attempts engage emergency lockout and notify Admin.
          </p>
        </div>

        {/* Booking Selector */}
        <div className="max-w-2xl mx-auto mb-10 flex flex-col sm:flex-row gap-3">
          {myLocks.length > 0 ? (
            <select
              value={bookingCode}
              onChange={(e) => {
                setBookingCode(e.target.value);
                loadLockStatus(e.target.value);
              }}
              className="flex-1 bg-royal-green border border-royal-gold/40 px-4 py-3 text-sm text-white focus:outline-none focus:border-royal-gold"
            >
              {myLocks.map((b) => (
                <option key={b.id} value={b.bookingCode}>
                  {b.bookingCode} — Room {b.room?.roomNumber} ({b.smartLock?.status})
                </option>
              ))}
            </select>
          ) : (
            <input
              value={bookingCode}
              onChange={(e) => setBookingCode(e.target.value.toUpperCase())}
              placeholder="Enter Booking ID (e.g. GR-BK-2026-0001)"
              className="flex-1 bg-royal-green border border-royal-gold/40 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-royal-gold"
            />
          )}
          <button
            type="button"
            onClick={() => loadLockStatus(bookingCode)}
            disabled={loadingStatus}
            className="btn-gold py-3"
          >
            {loadingStatus ? 'Loading...' : 'Load Suite Panel'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Door Visual Status Card */}
          <div className="lg:col-span-6 space-y-6">
            <div
              className={`border-2 p-8 transition-all duration-500 ${
                isLockedOut
                  ? 'bg-red-950/60 border-red-500'
                  : isUnlocked
                  ? 'bg-emerald-950/60 border-emerald-400'
                  : 'bg-royal-green/70 border-royal-gold/50'
              }`}
            >
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/10">
                <div>
                  <p className="eyebrow">Door State Indicator</p>
                  <h2 className="text-2xl font-light mt-1">
                    {lockMeta
                      ? `Suite ${lockMeta.booking.room.roomNumber} — ${lockMeta.booking.room.name}`
                      : 'Awaiting Booking ID'}
                  </h2>
                </div>
                {smartLock && <StatusBadge status={smartLock.status} />}
              </div>

              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div
                  className={`w-28 h-28 rounded-full border-2 flex items-center justify-center mb-5 transition-all duration-500 ${
                    isLockedOut
                      ? 'border-red-400 bg-red-900/40 text-red-300 animate-pulse'
                      : isUnlocked
                      ? 'border-emerald-400 bg-emerald-900/40 text-emerald-300'
                      : 'border-royal-gold bg-royal-deep/60 text-royal-gold'
                  }`}
                >
                  {isLockedOut ? (
                    <ShieldAlert className="w-12 h-12" strokeWidth={1.4} />
                  ) : isUnlocked ? (
                    <LockOpen className="w-12 h-12" strokeWidth={1.4} />
                  ) : (
                    <Lock className="w-12 h-12" strokeWidth={1.4} />
                  )}
                </div>

                <p className="text-2xl font-medium tracking-[0.2em] uppercase">
                  {isLockedOut
                    ? 'LOCKED OUT'
                    : isUnlocked
                    ? 'DOOR UNLOCKED'
                    : 'DOOR LOCKED'}
                </p>
                <p className="text-xs text-white/65 mt-2 max-w-sm">
                  {isLockedOut
                    ? 'Emergency lockout triggered after 3 failed attempts. Contact Administration to reset.'
                    : isUnlocked
                    ? 'Verified digital key accepted. Remember to secure your suite when exiting.'
                    : 'Enter your private 6-digit PIN on the keypad to unlock.'}
                </p>

                {isUnlocked && (
                  <button
                    type="button"
                    onClick={handleRelock}
                    className="btn-outline-gold mt-6 py-2.5 px-6"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Secure &amp; Relock Door
                  </button>
                )}
              </div>

              {lockMeta && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-white/10 pt-5 text-xs">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-white/50">Booking ID</p>
                    <p className="font-medium mt-0.5">{lockMeta.booking.bookingCode}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-white/50">Stay Status</p>
                    <p className="font-medium mt-0.5 text-royal-gold">{lockMeta.booking.status}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-white/50">Check-Out</p>
                    <p className="font-medium mt-0.5">
                      {formatDate(lockMeta.booking.checkOutDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-white/50">
                      Wrong Attempts
                    </p>
                    <p
                      className={`font-semibold mt-0.5 ${
                        smartLock.failedAttempts >= 2 ? 'text-red-400' : 'text-emerald-300'
                      }`}
                    >
                      {smartLock.failedAttempts} / 3
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white/5 border border-royal-gold/25 p-5 flex items-start gap-3 text-xs text-white/75">
              <ShieldCheck className="w-5 h-5 text-royal-gold shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong className="text-white">Zero-Exposure Guarantee:</strong> The keypad
                validates your entry directly against a salted <code className="text-royal-gold">bcryptjs</code> hash on the server.
                No screen, database column, or API response ever exposes the plaintext PIN.
              </p>
            </div>
          </div>

          {/* Interactive Keypad */}
          <div className="lg:col-span-6">
            <div
              className={`bg-royal-green border border-royal-gold/50 p-8 shadow-luxury max-w-md mx-auto ${
                shaking ? 'animate-shake border-red-400' : ''
              }`}
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-royal-gold">
                  <KeyRound className="w-4 h-4" />
                  Suite Keypad
                </div>
                <span className="text-[10px] uppercase tracking-widest text-white/60">
                  6-Digit Private PIN
                </span>
              </div>

              {/* Masked PIN Display */}
              <div className="bg-royal-deep border border-royal-gold/40 py-5 px-4 mb-5 flex items-center justify-center gap-3">
                {[0, 1, 2, 3, 4, 5].map((idx) => (
                  <div
                    key={idx}
                    className={`w-4 h-4 rounded-full border transition-all ${
                      idx < pin.length
                        ? 'bg-royal-gold border-royal-gold scale-110'
                        : 'border-white/30 bg-transparent'
                    }`}
                  />
                ))}
              </div>

              {feedback && (
                <div
                  className={`mb-5 p-3.5 text-xs border text-center leading-relaxed ${
                    feedback.granted
                      ? 'bg-emerald-900/50 border-emerald-400 text-emerald-200'
                      : 'bg-red-950/60 border-red-400 text-red-200'
                  }`}
                >
                  {feedback.message}
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleDigit(d)}
                    disabled={verifying}
                    className="h-16 bg-royal-deep/80 border border-white/15 hover:border-royal-gold hover:bg-royal-emerald text-xl font-light tracking-widest transition-all active:scale-95"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPin('')}
                  className="h-16 bg-royal-deep/60 border border-white/15 hover:border-royal-gold text-[11px] uppercase tracking-[0.2em] text-white/75"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => handleDigit('0')}
                  disabled={verifying}
                  className="h-16 bg-royal-deep/80 border border-white/15 hover:border-royal-gold hover:bg-royal-emerald text-xl font-light tracking-widest transition-all active:scale-95"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={() => setPin((p) => p.slice(0, -1))}
                  className="h-16 bg-royal-deep/60 border border-white/15 hover:border-royal-gold flex items-center justify-center text-white/75"
                  aria-label="Backspace"
                >
                  <Delete className="w-5 h-5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleVerify}
                disabled={verifying || pin.length !== 6 || !lockMeta}
                className="btn-gold w-full mt-5 py-4"
              >
                {verifying ? 'Verifying Hash...' : 'Unlock Suite'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
