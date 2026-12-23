import React from 'react';

export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className="w-9 h-9 border-2 border-royal-sand border-t-royal-gold rounded-full animate-spin" />
      {label && (
        <p className="text-[11px] uppercase tracking-[0.22em] text-royal-muted">{label}</p>
      )}
    </div>
  );
}
