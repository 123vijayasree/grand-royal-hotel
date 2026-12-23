import React, { useEffect, useState } from 'react';
import { Lock, Save, User } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    name: '',
    phone: '',
    idProofType: 'Passport',
    idProofNumber: '',
    address: '',
  });
  const [saving, setSaving] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        phone: user.phone || '',
        idProofType: user.idProofType || 'Passport',
        idProofNumber: user.idProofNumber || '',
        address: user.address || '',
      });
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/auth/profile', form);
      setUser(data.user);
      toast.success(data.message);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setSavingPw(true);
    try {
      const { data } = await api.put('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      toast.success(data.message);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="pt-28 pb-20 min-h-screen bg-royal-cream">
      <div className="max-w-4xl mx-auto px-5 sm:px-8 space-y-8">
        <div className="bg-royal-green text-white p-8 border border-royal-gold/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 border border-royal-gold flex items-center justify-center bg-royal-deep">
              <User className="w-6 h-6 text-royal-gold" />
            </div>
            <div>
              <p className="eyebrow">Guest Profile</p>
              <h1 className="text-2xl font-light tracking-wide">{user?.name}</h1>
              <p className="text-xs text-white/70">{user?.email}</p>
            </div>
          </div>
          <div className="bg-royal-deep/80 border border-royal-gold/40 px-5 py-3 text-left sm:text-right">
            <p className="text-[10px] uppercase tracking-[0.22em] text-royal-gold">Customer ID</p>
            <p className="text-lg font-semibold tracking-wider text-white">{user?.customerId}</p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="card-luxury p-8 space-y-5">
          <div>
            <p className="eyebrow">Personal Details</p>
            <h2 className="text-xl font-light text-royal-green mt-1">Manage Your Information</h2>
            <div className="gold-divider mt-3" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
            <div>
              <label className="label-luxury">Full Name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-luxury"
              />
            </div>
            <div>
              <label className="label-luxury">Phone Number</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="input-luxury"
              />
            </div>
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
              <label className="label-luxury">ID Proof Number</label>
              <input
                value={form.idProofNumber}
                onChange={(e) => setForm({ ...form, idProofNumber: e.target.value })}
                className="input-luxury"
              />
            </div>
          </div>

          <div>
            <label className="label-luxury">Address</label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="input-luxury"
            />
          </div>

          <button type="submit" disabled={saving} className="btn-gold">
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="card-luxury p-8 space-y-5">
          <div>
            <p className="eyebrow">Security</p>
            <h2 className="text-xl font-light text-royal-green mt-1">Change Password</h2>
            <div className="gold-divider mt-3" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2">
            <div>
              <label className="label-luxury">Current Password</label>
              <input
                required
                type="password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                className="input-luxury"
              />
            </div>
            <div>
              <label className="label-luxury">New Password</label>
              <input
                required
                minLength={6}
                type="password"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                className="input-luxury"
              />
            </div>
            <div>
              <label className="label-luxury">Confirm New Password</label>
              <input
                required
                minLength={6}
                type="password"
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                className="input-luxury"
              />
            </div>
          </div>
          <button type="submit" disabled={savingPw} className="btn-primary">
            <Lock className="w-3.5 h-3.5" />
            {savingPw ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
