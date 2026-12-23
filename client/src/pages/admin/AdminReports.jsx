import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { CATEGORY_LABELS, formatCurrency, formatDate } from '../../utils/format.js';

const CHART_COLORS = ['#102820', '#C5A46D', '#183A2F', '#A8864D', '#3E6B5C'];

export default function AdminReports() {
  const toast = useToast();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/reports/revenue')
      .then(({ data }) => setReport(data))
      .catch((err) => toast.error(getApiError(err)))
      .finally(() => setLoading(false));
  }, [toast]);

  const handleExportCsv = async () => {
    try {
      const res = await api.get('/admin/reports/revenue/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'grand-royal-revenue-report.csv';
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Revenue CSV exported.');
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  if (loading) return <LoadingSpinner label="Calculating revenue analytics..." />;
  if (!report) return null;

  const { summary, byCategory, byMonth, transactions } = report;
  const catChartData = byCategory.map((c) => ({
    name: CATEGORY_LABELS[c.category] || c.category,
    revenue: Math.round(c.revenue),
    bookings: c.bookings,
  }));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Financial Intelligence &amp; Analytics</p>
          <h2 className="text-2xl font-light text-royal-green mt-1">
            Revenue Reports &amp; Charts
          </h2>
        </div>
        <button type="button" onClick={handleExportCsv} className="btn-gold py-2.5 px-5">
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="card-luxury p-6 border-t-2 border-t-royal-gold">
          <p className="text-[10px] uppercase tracking-[0.2em] text-royal-muted">Gross Revenue</p>
          <p className="text-3xl font-light text-royal-green mt-2">
            {formatCurrency(summary.grossRevenue)}
          </p>
        </div>
        <div className="card-luxury p-6 border-t-2 border-t-rose-400">
          <p className="text-[10px] uppercase tracking-[0.2em] text-royal-muted">Total Refunded</p>
          <p className="text-3xl font-light text-royal-green mt-2">
            {formatCurrency(summary.totalRefunded)}
          </p>
        </div>
        <div className="card-luxury p-6 border-t-2 border-t-emerald-600">
          <p className="text-[10px] uppercase tracking-[0.2em] text-royal-muted">Net Revenue</p>
          <p className="text-3xl font-light text-royal-green mt-2">
            {formatCurrency(summary.netRevenue)}
          </p>
        </div>
        <div className="card-luxury p-6 border-t-2 border-t-royal-green">
          <p className="text-[10px] uppercase tracking-[0.2em] text-royal-muted">Avg Booking Value</p>
          <p className="text-3xl font-light text-royal-green mt-2">
            {formatCurrency(summary.averageBookingValue)}
          </p>
        </div>
      </div>

      {/* Interactive Recharts Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-luxury p-6">
          <h3 className="eyebrow mb-4">Revenue by Suite Category</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={catChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8DFCF" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#102820' }} />
                <YAxis tick={{ fontSize: 11, fill: '#5D6661' }} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Bar dataKey="revenue" fill="#102820" radius={[2, 2, 0, 0]}>
                  {catChartData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-luxury p-6">
          <h3 className="eyebrow mb-4">Revenue Share Distribution</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={catChartData}
                  dataKey="revenue"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={95}
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                >
                  {catChartData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => formatCurrency(val)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Monthly Ledger */}
      <div className="card-luxury p-6 space-y-4">
        <h3 className="eyebrow">Monthly Revenue Ledger</h3>
        <div className="space-y-3">
          {byMonth.map((m) => (
            <div
              key={m.month}
              className="flex items-center justify-between text-xs border-b border-royal-sand pb-2.5"
            >
              <span className="font-medium text-royal-green">{m.month}</span>
              <span className="text-royal-muted">{m.bookings} booking(s)</span>
              <span className="font-semibold text-royal-green">{formatCurrency(m.revenue)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card-luxury overflow-x-auto">
        <div className="px-6 py-4 border-b border-royal-sand">
          <h3 className="text-sm font-medium text-royal-green">All Financial Transactions</h3>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-royal-cream text-[10px] uppercase tracking-[0.16em] text-royal-muted">
            <tr>
              <th className="px-5 py-3">Transaction Ref</th>
              <th className="px-5 py-3">Booking</th>
              <th className="px-5 py-3">Room</th>
              <th className="px-5 py-3">Method</th>
              <th className="px-5 py-3">Amount</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-royal-sand/70">
            {transactions.map((t) => (
              <tr key={t.id}>
                <td className="px-5 py-3 font-mono text-[11px]">{t.transactionRef}</td>
                <td className="px-5 py-3 font-medium">{t.bookingCode}</td>
                <td className="px-5 py-3">Room {t.roomNumber}</td>
                <td className="px-5 py-3">{t.method}</td>
                <td className="px-5 py-3 font-semibold">{formatCurrency(t.amount)}</td>
                <td className="px-5 py-3">
                  <StatusBadge status={t.status} />
                </td>
                <td className="px-5 py-3 text-royal-muted">{formatDate(t.paidAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
