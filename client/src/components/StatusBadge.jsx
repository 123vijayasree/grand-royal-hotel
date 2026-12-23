import React from 'react';

const STATUS_STYLES = {
  // Booking
  PENDING_PAYMENT: 'bg-amber-50 text-amber-800 border-amber-200',
  CONFIRMED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  CHECKED_IN: 'bg-royal-green text-royal-gold border-royal-gold/40',
  CHECKED_OUT: 'bg-slate-100 text-slate-700 border-slate-200',
  CANCELLED: 'bg-rose-50 text-rose-800 border-rose-200',
  // Room
  AVAILABLE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  BOOKED: 'bg-amber-50 text-amber-800 border-amber-200',
  OCCUPIED: 'bg-royal-green text-white border-royal-green',
  CLEANING: 'bg-sky-50 text-sky-800 border-sky-200',
  MAINTENANCE: 'bg-stone-200 text-stone-700 border-stone-300',
  // Payment / Cancellation
  PAID: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  REFUNDED: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  REQUESTED: 'bg-amber-50 text-amber-800 border-amber-200',
  APPROVED: 'bg-sky-50 text-sky-800 border-sky-200',
  // Smart Lock
  INACTIVE: 'bg-stone-100 text-stone-700 border-stone-300',
  ACTIVE: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  EXPIRED: 'bg-slate-100 text-slate-600 border-slate-300',
  REVOKED: 'bg-rose-50 text-rose-700 border-rose-200',
  LOCKED_OUT: 'bg-red-700 text-white border-red-800 animate-pulse',
  LOCKED: 'bg-royal-green/10 text-royal-green border-royal-green/25',
  UNLOCKED: 'bg-emerald-600 text-white border-emerald-700',
  // PIN Delivery
  SENT: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  FAILED: 'bg-red-50 text-red-700 border-red-200',
  // Severity
  CRITICAL: 'bg-red-700 text-white border-red-800',
  WARNING: 'bg-amber-50 text-amber-800 border-amber-200',
  INFO: 'bg-royal-ivory text-royal-green border-royal-gold/40',
  NEW: 'bg-amber-50 text-amber-800 border-amber-200',
  IN_PROGRESS: 'bg-sky-50 text-sky-800 border-sky-200',
  RESOLVED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

export default function StatusBadge({ status, label }) {
  const key = String(status || '').toUpperCase();
  const classes = STATUS_STYLES[key] || 'bg-stone-100 text-stone-700 border-stone-200';
  const text = label || key.replace(/_/g, ' ');
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] border whitespace-nowrap ${classes}`}
    >
      {text}
    </span>
  );
}
