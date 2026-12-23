import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Crown, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getApiError } from '../../api/client.js';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    idProofType: 'Passport',
    idProofNumber: '',
    address: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const { confirmPassword, ...payload } = form;
      const data = await register(payload);
      toast.success(`Welcome ${data.user.name}! Your Customer ID is ${data.user.customerId}.`);
      navigate('/my-bookings');
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen pt-24 pb-16 bg-royal-cream flex items-center justify-center px-5">
      <div className="w-full max-w-2xl bg-white border border-royal-sand shadow-luxury p-8 sm:p-12">
        <div className="text-center mb-8">
          <div className="w-12 h-12 mx-auto bg-royal-green border border-royal-gold/60 flex items-center justify-center mb-4">
            <Crown className="w-5 h-5 text-royal-gold" />
          </div>
          <p className="eyebrow">Guest Membership</p>
          <h1 className="text-3xl font-light text-royal-green mt-1">Create Your Account</h1>
          <div className="gold-divider-center mt-4" />
          <p className="text-xs text-royal-muted mt-3">
            A unique Grand Royal Customer ID will be generated automatically upon registration.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="label-luxury">Full Name *</label>
              <input
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Sophia Laurent"
                className="input-luxury"
              />
            </div>
            <div>
              <label className="label-luxury">Email Address *</label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Private email for Smart Lock PIN"
                className="input-luxury"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="label-luxury">Phone Number</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+1 555 0199"
                className="input-luxury"
              />
            </div>
            <div>
              <label className="label-luxury">City / Address</label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="London, UK"
                className="input-luxury"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="label-luxury">ID Proof Type</label>
              <select
                value={form.idProofType}
                onChange={(e) => setForm({ ...form, idProofType: e.target.value })}
                className="input-luxury"
              >
                <option value="Passport">Passport</option>
                <option value="Driver License">Driver License</option>
                <option value="National ID">National ID</option>
              </select>
            </div>
            <div>
              <label className="label-luxury">ID Proof Number (For Check-In)</label>
              <input
                value={form.idProofNumber}
                onChange={(e) => setForm({ ...form, idProofNumber: e.target.value })}
                placeholder="Optional now, verified at desk"
                className="input-luxury"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="label-luxury">Password *</label>
              <input
                required
                minLength={6}
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 6 characters"
                className="input-luxury"
              />
            </div>
            <div>
              <label className="label-luxury">Confirm Password *</label>
              <input
                required
                minLength={6}
                type="password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Re-enter password"
                className="input-luxury"
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-gold w-full">
            <UserPlus className="w-4 h-4" />
            {submitting ? 'Creating Account...' : 'Register as Grand Royal Guest'}
          </button>
        </form>

        <p className="text-center text-xs text-royal-muted mt-6">
          Already registered?{' '}
          <Link to="/login" className="text-royal-green font-medium hover:text-royal-goldDark underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
