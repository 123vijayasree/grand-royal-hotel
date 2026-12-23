import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';

export default function ForgotPasswordPage() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      toast.success(data.message);
      setDone(true);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen pt-24 pb-16 bg-royal-cream flex items-center justify-center px-5">
      <div className="w-full max-w-md bg-white border border-royal-sand shadow-luxury p-8 sm:p-10">
        <div className="w-11 h-11 bg-royal-green border border-royal-gold/60 flex items-center justify-center mb-5">
          <Mail className="w-5 h-5 text-royal-gold" />
        </div>
        <p className="eyebrow">Account Recovery</p>
        <h1 className="text-2xl font-light text-royal-green mt-1 mb-3">Forgot Password</h1>
        <p className="text-xs text-royal-muted leading-relaxed mb-6">
          Enter your registered email address and we will send a secure link to reset your
          password.
        </p>

        {done ? (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs leading-relaxed">
            If an account matches <strong>{email}</strong>, a password reset link has been
            dispatched via SMTP. Please check your inbox within 30 minutes.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label-luxury">Registered Email</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-luxury"
              />
            </div>
            <button type="submit" disabled={submitting} className="btn-gold w-full">
              {submitting ? 'Sending Link...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <div className="text-center mt-6">
          <Link to="/login" className="text-xs text-royal-green hover:text-royal-goldDark underline">
            Return to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
