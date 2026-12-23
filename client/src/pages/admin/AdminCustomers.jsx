import React, { useEffect, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { formatCurrency, formatDate } from '../../utils/format.js';

export default function AdminCustomers() {
  const toast = useToast();
  const [customers, setCustomers] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async (search = '') => {
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/customers${search ? `?q=${encodeURIComponent(search)}` : ''}`);
      setCustomers(data.customers);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    load(q);
  };

  const handleDeleteCustomer = async (c) => {
    if (!window.confirm(`Delete customer ${c.name} (${c.customerId})?`)) return;
    try {
      const { data } = await api.delete(`/admin/customers/${c.id}`);
      toast.success(data.message);
      await load(q);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Guest Directory</p>
          <h2 className="text-2xl font-light text-royal-green mt-1">Registered Customers</h2>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-royal-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Name, email, or Customer ID..."
              className="input-luxury py-2 pl-9 text-xs w-64"
            />
          </div>
          <button type="submit" className="btn-primary py-2 px-4">
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading guest directory..." />
      ) : (
        <div className="card-luxury overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-royal-cream text-[10px] uppercase tracking-[0.16em] text-royal-muted">
              <tr>
                <th className="px-5 py-3.5">Customer ID</th>
                <th className="px-5 py-3.5">Guest Name</th>
                <th className="px-5 py-3.5">Email &amp; Phone</th>
                <th className="px-5 py-3.5">ID Proof</th>
                <th className="px-5 py-3.5">Bookings</th>
                <th className="px-5 py-3.5">Total Spent</th>
                <th className="px-5 py-3.5">Joined</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-royal-sand/70">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-royal-cream/50">
                  <td className="px-5 py-3.5 font-semibold text-royal-green">{c.customerId}</td>
                  <td className="px-5 py-3.5 font-medium">{c.name}</td>
                  <td className="px-5 py-3.5">
                    <p>{c.email}</p>
                    <p className="text-[11px] text-royal-muted">{c.phone || '—'}</p>
                  </td>
                  <td className="px-5 py-3.5 text-royal-muted">
                    {c.idProofType ? `${c.idProofType}: ${c.idProofNumber || 'Pending'}` : '—'}
                  </td>
                  <td className="px-5 py-3.5">{c.totalBookings}</td>
                  <td className="px-5 py-3.5 font-medium text-royal-green">
                    {formatCurrency(c.totalSpent)}
                  </td>
                  <td className="px-5 py-3.5 text-royal-muted">{formatDate(c.createdAt)}</td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteCustomer(c)}
                      className="inline-flex items-center gap-1 border border-rose-200 text-rose-700 hover:bg-rose-50 px-2.5 py-1.5 text-[10px] uppercase tracking-wider"
                    >
                      <Trash2 className="w-3 h-3" /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
