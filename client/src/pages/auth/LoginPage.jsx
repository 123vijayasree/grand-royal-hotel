import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Crown, Eye, EyeOff, KeyRound, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getApiError } from '../../api/client.js';

const PORTAL_META = {
  CUSTOMER: {
    eyebrow: 'Guest Sanctuary',
    title: 'Customer Login',
    subtitle: 'Access your reservations, Smart Digital Lock status, and private preferences.',
    icon: Crown,
    redirect: '/my-bookings',
    demoEmail: 'arjun.mehta@example.com',
    demoPass: 'Guest@123',
  },
  RECEPTIONIST: {
    eyebrow: 'Front Desk Operations',
    title: 'Receptionist Login',
    subtitle: 'Manage guest arrivals, identity verification, room allocation, and concierge care.',
    icon: UserCheck,
    redirect: '/receptionist',
    demoEmail: 'reception@grandroyal.com',
    demoPass: 'Reception@123',
  },
  ADMIN: {
    eyebrow: 'Executive Control',
    title: 'Admin Login',
    subtitle: 'Oversee suites, reservations, revenue reports, Smart Digital Locks, and alerts.',
    icon: ShieldCheck,
    redirect: '/admin',
    demoEmail: 'admin@grandroyal.com',
    demoPass: 'Admin@123',
  },
};

export default function LoginPage({ role = 'CUSTOMER' }) {
  const meta = PORTAL_META[role] || PORTAL_META.CUSTOMER;
  const Icon = meta.icon;
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await login(email, password, role);
      toast.success(data.message || 'Signed in successfully.');
      const dest = location.state?.from || meta.redirect;
      navigate(dest, { replace: true });
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = () => {
    setEmail(meta.demoEmail);
    setPassword(meta.demoPass);
    setError('');
  };

  return (
    <div className="min-h-screen pt-20 bg-royal-cream flex items-stretch">
      <div className="hidden lg:flex lg:w-1/2 relative bg-royal-deep items-center justify-center p-16 overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1400&q=85"
          alt="Grand Royal"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-royal-deep via-royal-green/60 to-royal-deep/80" />
        <div className="relative z-10 max-w-md text-white">
          <p className="eyebrow mb-4">{meta.eyebrow}</p>
          <h2 className="text-4xl font-light tracking-wide leading-tight mb-5">
            Grand Royal Hotel &amp; Resort
          </h2>
          <div className="gold-divider mb-6" />
          <p className="text-sm text-white/75 leading-7 font-light">
            Protected with role-based JWT authentication, bcrypt password hashing, and
            zero-exposure Smart Digital Lock security.
          </p>
          <div className="mt-10 flex gap-6 text-[11px] uppercase tracking-[0.2em] text-royal-gold/80">
            <Link to="/login" className={role === 'CUSTOMER' ? 'text-royal-gold underline' : 'hover:text-white'}>
              Customer
            </Link>
            <Link to="/receptionist/login" className={role === 'RECEPTIONIST' ? 'text-royal-gold underline' : 'hover:text-white'}>
              Receptionist
            </Link>
            <Link to="/admin/login" className={role === 'ADMIN' ? 'text-royal-gold underline' : 'hover:text-white'}>
              Admin
            </Link>
          </div>
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center px-5 sm:px-10 py-14">
        <div className="w-full max-w-md bg-white border border-royal-sand shadow-luxury p-8 sm:p-10">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 bg-royal-green border border-royal-gold/60 flex items-center justify-center">
              <Icon className="w-5 h-5 text-royal-gold" strokeWidth={1.6} />
            </div>
            <div>
              <p className="eyebrow">{meta.eyebrow}</p>
              <h1 className="text-2xl font-light text-royal-green">{meta.title}</h1>
            </div>
          </div>

          <p className="text-xs text-royal-muted leading-relaxed mb-7">{meta.subtitle}</p>

          {error && (
            <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label-luxury">Email Address</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={meta.demoEmail}
                className="input-luxury"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="label-luxury mb-0">Password</label>
                {role === 'CUSTOMER' && (
                  <Link
                    to="/forgot-password"
                    className="text-[11px] text-royal-goldDark hover:text-royal-green"
                  >
                    Forgot Password?
                  </Link>
                )}
              </div>
              <div className="relative">
                <input
                  required
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input-luxury pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-royal-muted hover:text-royal-green"
                  aria-label="Toggle password visibility"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-gold w-full">
              <Lock className="w-3.5 h-3.5" />
              {submitting ? 'Signing In...' : `Sign In as ${role === 'CUSTOMER' ? 'Guest' : role === 'ADMIN' ? 'Admin' : 'Receptionist'}`}
            </button>
          </form>

          {/* Demo Helper */}
          <div className="mt-6 p-4 bg-royal-cream border border-royal-sand text-[11px] text-royal-muted flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-royal-green uppercase tracking-wider flex items-center gap-1">
                <KeyRound className="w-3 h-3 text-royal-gold" /> Demo Credentials
              </p>
              <p className="mt-1">{meta.demoEmail} / {meta.demoPass}</p>
            </div>
            <button
              type="button"
              onClick={fillDemo}
              className="text-[10px] font-semibold uppercase tracking-[0.16em] text-royal-green border border-royal-gold/60 px-3 py-1.5 hover:bg-royal-gold hover:text-royal-green transition-colors shrink-0"
            >
              Auto-Fill
            </button>
          </div>

          {role === 'CUSTOMER' && (
            <p className="text-center text-xs text-royal-muted mt-6">
              New to Grand Royal?{' '}
              <Link to="/register" className="text-royal-green font-medium hover:text-royal-goldDark underline">
                Create a Guest Account
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
