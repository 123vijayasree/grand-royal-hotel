import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, LogOut, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function ReceptionistPlaceholder() {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen pt-24 bg-royal-cream flex items-center justify-center px-5">
      <div className="max-w-xl w-full bg-white border border-royal-gold/40 shadow-luxury p-10 text-center space-y-5">
        <div className="w-14 h-14 mx-auto bg-royal-green border border-royal-gold flex items-center justify-center">
          <UserCheck className="w-6 h-6 text-royal-gold" />
        </div>
        <p className="eyebrow">Phase 2 Ready</p>
        <h1 className="text-3xl font-light text-royal-green">Receptionist Front Desk</h1>
        <div className="gold-divider-center" />
        <p className="text-xs text-royal-muted leading-7">
          Welcome, <strong className="text-royal-green">{user?.name}</strong>. Your Receptionist
          authentication is live and protected by RBAC. The full Front Desk module (today&apos;s
          arrivals/departures, ID verification, room allocation, check-in/out, payment collection,
          and guest assistance) will be unlocked in <strong>Phase 2</strong> right after your Phase
          1 approval.
        </p>
        <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-royal-goldDark bg-royal-cream border border-royal-sand px-4 py-2">
          <Clock className="w-3.5 h-3.5" />
          Awaiting Phase 1 Sign-Off
        </div>
        <div className="flex justify-center gap-3 pt-4">
          <Link to="/" className="btn-outline-dark py-2.5">
            Return Home
          </Link>
          <button type="button" onClick={logout} className="btn-primary py-2.5">
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
