import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [email, setEmail] = useState(params.get('email') || '');
  const [token] = useState(params.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/reset-password', { email, token, newPassword });
      toast.success(data.message);
      navigate('/login');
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
          <Lock className="w-5 h-5 text-royal-gold" />
        </div>
        <p className="eyebrow">Account Security</p>
        <h1 className="text-2xl font-light text-royal-green mt-1 mb-6">Choose New Password</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-luxury">Email Address</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-luxury"
            />
          </div>
          <div>
            <label className="label-luxury">New Password</label>
            <input
              required
              minLength={6}
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="input-luxury"
            />
          </div>
          <div>
            <label className="label-luxury">Confirm Password</label>
            <input
              required
              minLength={6}
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="input-luxury"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-gold w-full">
            {submitting ? 'Updating...' : 'Reset Password'}
          </button>
        </form>

        <div className="text-center mt-6">
          <Link to="/login" className="text-xs text-royal-green underline">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
