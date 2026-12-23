import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ open, onClose, title, subtitle, children, size = 'lg' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const widthClass =
    size === 'sm' ? 'max-w-md' : size === 'md' ? 'max-w-xl' : size === 'xl' ? 'max-w-4xl' : 'max-w-2xl';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-royal-deep/75 backdrop-blur-sm animate-fade-in">
      <div
        className={`bg-white border border-royal-gold/40 shadow-luxury w-full ${widthClass} max-h-[90vh] flex flex-col overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 bg-royal-green text-white border-b border-royal-gold/30">
          <div>
            {subtitle && <p className="eyebrow mb-1">{subtitle}</p>}
            <h3 className="text-lg font-medium tracking-wide">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/70 hover:text-royal-gold transition-colors p-1"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
