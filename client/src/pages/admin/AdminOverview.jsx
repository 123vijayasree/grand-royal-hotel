import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import * as XLSX from 'xlsx';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpDown,
  BedDouble,
  BellRing,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  DollarSign,
  FileSpreadsheet,
  KeyRound,
  LogIn,
  LogOut,
  Search,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import {
  CATEGORY_LABELS,
  formatCurrency,
  formatDate,
  formatDateTime,
} from '../../utils/format.js';

const GOLD = '#C5A46D';
const GREEN = '#102820';
const STATUS_COLORS = ['#C5A46D', '#102820', '#4A6E61', '#B45353'];
const OCC_COLORS = ['#1E6F50', '#C5A46D', '#102820'];
const CAT_COLORS = ['#102820', '#C5A46D', '#3B6456'];
const PAGE_SIZE = 8;

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-28 bg-white/70 border border-royal-gold/20 rounded-sm" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="h-72 bg-white/70 border border-royal-gold/20" />
        <div className="h-72 bg-white/70 border border-royal-gold/20" />
      </div>
      <div className="h-80 bg-white/70 border border-royal-gold/20" />
    </div>
  );
}

export default function AdminOverview() {
  const toast = useToast();
  const [overview, setOverview] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  // Table state
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sort, setSort] = useState({ key: 'checkInDate', dir: 'desc' });
  const [page, setPage] = useState(1);

  // Side drawer state
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [drawerLogs, setDrawerLogs] = useState([]);
  const [drawerLoading, setDrawerLoading] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/admin/overview'), api.get('/admin/bookings')])
      .then(([ovRes, bkRes]) => {
        setOverview(ovRes.data);
        setBookings(bkRes.data.bookings || []);
      })
      .catch((err) => toast.error(getApiError(err)))
      .finally(() => setLoading(false));
  }, [toast]);

  const openDrawer = async (booking) => {
    setSelectedBooking(booking);
    setDrawerLogs([]);
    setDrawerLoading(true);
    try {
      const { data } = await api.get(`/admin/bookings/${booking.id}/access-logs`);
      setDrawerLogs(data.logs || []);
    } catch {
      setDrawerLogs([]);
    } finally {
      setDrawerLoading(false);
    }
  };

  const toggleSort = (key) => {
    setSort((prev) =>
      prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }
    );
    setPage(1);
  };

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = bookings.filter((b) => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      const ci = String(b.checkInDate || '').slice(0, 10);
      if (dateFrom && ci < dateFrom) return false;
      if (dateTo && ci > dateTo) return false;
      if (q) {
        const hay = `${b.bookingCode} ${b.user?.name || ''} ${b.user?.email || ''} ${b.user?.customerId || ''} ${b.room?.roomNumber || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const getVal = (b) => {
      switch (sort.key) {
        case 'bookingCode': return b.bookingCode || '';
        case 'guest': return b.user?.name || '';
        case 'room': return b.room?.roomNumber || '';
        case 'checkInDate': return b.checkInDate || '';
        case 'checkOutDate': return b.checkOutDate || '';
        case 'totalAmount': return Number(b.totalAmount || 0);
        case 'status': return b.status || '';
        default: return b.createdAt || '';
      }
    };

    return [...list].sort((a, b) => {
      const av = getVal(a);
      const bv = getVal(b);
      const cmp = typeof av === 'number' ? av - bv : String(av).localeCompare(String(bv));
      return sort.dir === 'asc' ? cmp : -cmp;
    });
  }, [bookings, search, statusFilter, dateFrom, dateTo, sort]);

  const totalPages = Math.max(1, Math.ceil(filteredBookings.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredBookings.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const exportBookingsExcel = () => {
    const rows = filteredBookings.map((b) => ({
      'Booking ID': b.bookingCode,
      'Customer ID': b.user?.customerId || '',
      'Guest Name': b.user?.name || '',
      Email: b.user?.email || '',
      Phone: b.user?.phone || '',
      Room: b.room?.roomNumber || '',
      Category: CATEGORY_LABELS[b.room?.category] || b.room?.category || '',
      'Check-In': String(b.checkInDate || '').slice(0, 10),
      'Check-Out': String(b.checkOutDate || '').slice(0, 10),
      Status: b.status,
      'Payment Status': b.payment?.status || 'PENDING',
      'Amount (USD)': Number(b.totalAmount || 0),
      'Lock Status': b.smartLock?.status || 'N/A',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Bookings');
    XLSX.writeFile(wb, `grand-royal-bookings-${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success(`Exported ${rows.length} booking(s) to Excel.`);
  };

  const exportRevenueExcel = async () => {
    try {
      const { data } = await api.get('/admin/reports/revenue');
      const wb = XLSX.utils.book_new();
      const summaryRows = [
        { Metric: 'Gross Revenue (USD)', Value: data.summary.grossRevenue },
        { Metric: 'Total Refunded (USD)', Value: data.summary.totalRefunded },
        { Metric: 'Net Revenue (USD)', Value: data.summary.netRevenue },
        { Metric: 'Paid Transactions', Value: data.summary.paidTransactions },
        { Metric: 'Total Bookings', Value: data.summary.totalBookings },
        { Metric: 'Average Booking Value (USD)', Value: Number(data.summary.averageBookingValue.toFixed(2)) },
      ];
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'Summary');
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(
          (data.byMonth || []).map((m) => ({
            Month: m.month,
            Bookings: m.bookings,
            'Revenue (USD)': Number(m.revenue.toFixed(2)),
          }))
        ),
        'Monthly Summary'
      );
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(
          (data.transactions || []).map((t) => ({
            'Transaction Ref': t.transactionRef,
            'Booking ID': t.bookingCode,
            Room: t.roomNumber,
            Category: CATEGORY_LABELS[t.category] || t.category,
            Method: t.method,
            'Amount (USD)': Number(t.amount.toFixed(2)),
            Status: t.status,
            Date: String(t.paidAt || '').slice(0, 10),
          }))
        ),
        'Transactions'
      );
      XLSX.writeFile(wb, `grand-royal-revenue-report-${new Date().toISOString().slice(0, 10)}.xlsx`);
      toast.success('Revenue report exported with monthly summary sheet.');
    } catch (err) {
      toast.error(getApiError(err, 'Failed to export revenue report.'));
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (!overview) return null;

  const { stats, charts, recentAlerts = [], recentAccessLogs = [] } = overview;
  const rs = stats.roomStats || {};

  const kpis = [
    { label: 'Total Customers', value: stats.totalCustomers, icon: Users, accent: 'border-t-royal-green' },
    { label: 'Total Rooms', value: rs.total, icon: BedDouble, accent: 'border-t-royal-gold' },
    { label: 'Available', value: rs.available, icon: CheckCircle2, accent: 'border-t-emerald-600' },
    { label: 'Booked', value: rs.booked, icon: CalendarCheck, accent: 'border-t-amber-500' },
    { label: 'Occupied', value: rs.occupied, icon: Clock, accent: 'border-t-royal-green' },
    { label: 'Total Revenue', value: formatCurrency(stats.totalRevenue), icon: DollarSign, accent: 'border-t-royal-gold' },
    { label: "Today's Check-Ins", value: stats.todaysCheckIns ?? 0, icon: LogIn, accent: 'border-t-emerald-700' },
    { label: "Today's Check-Outs", value: stats.todaysCheckOuts ?? 0, icon: LogOut, accent: 'border-t-royal-goldDark' },
  ];

  const SortTh = ({ col, label, className = '' }) => (
    <th
      onClick={() => toggleSort(col)}
      className={`px-4 py-3 cursor-pointer select-none whitespace-nowrap hover:text-royal-green transition-colors ${className}`}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        <ArrowUpDown className={`w-3 h-3 ${sort.key === col ? 'text-royal-gold' : 'opacity-40'}`} />
      </span>
    </th>
  );

  return (
    <div className="space-y-7">
      {/* Header & Exports */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Executive Analytics</p>
          <h2 className="text-2xl sm:text-3xl font-light text-royal-green mt-1">
            Estate Operations Overview
          </h2>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={exportBookingsExcel}
            className="inline-flex items-center gap-2 border border-royal-gold/70 bg-white/80 hover:bg-royal-gold hover:text-royal-green text-royal-green px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.14em] transition-all"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Bookings (.xlsx)
          </button>
          <button
            type="button"
            onClick={exportRevenueExcel}
            className="btn-gold py-2.5 px-4 text-[11px]"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Revenue Report (.xlsx)
          </button>
        </div>
      </div>

      {/* Emergency Lockout Banner */}
      {stats.lockedOutCount > 0 && (
        <div className="bg-red-950 text-white border-l-4 border-red-400 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-card">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 text-red-300 shrink-0 animate-pulse" />
            <p className="text-xs sm:text-sm">
              <strong>Emergency Security Alert:</strong> {stats.lockedOutCount} Smart Digital Lock(s) in LOCKED OUT mode after 3 failed PIN attempts.
            </p>
          </div>
          <Link to="/admin/locks" className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] shrink-0 text-center">
            Inspect Locks
          </Link>
        </div>
      )}

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(({ label, value, icon: Icon, accent }) => (
          <div key={label} className={`card-glass p-5 border-t-2 ${accent}`}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] uppercase tracking-[0.18em] text-royal-muted">{label}</p>
              <Icon className="w-4 h-4 text-royal-gold shrink-0" strokeWidth={1.7} />
            </div>
            <p className="text-2xl sm:text-3xl font-light text-royal-green mt-2.5 truncate">{value}</p>
          </div>
        ))}
      </div>

      {/* Charts Row 1: Revenue Area + Bookings Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card-glass p-5 sm:p-6">
          <h3 className="eyebrow mb-4">Monthly Revenue</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts?.monthlyRevenue || []}>
                <defs>
                  <linearGradient id="revGold" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={GOLD} stopOpacity={0.45} />
                    <stop offset="95%" stopColor={GOLD} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8DFCF" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#5D6661' }} />
                <YAxis tick={{ fontSize: 11, fill: '#5D6661' }} />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Area type="monotone" dataKey="revenue" stroke={GREEN} strokeWidth={2.2} fill="url(#revGold)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-glass p-5 sm:p-6">
          <h3 className="eyebrow mb-4">Bookings per Month</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts?.bookingsPerMonth || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8DFCF" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#5D6661' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5D6661' }} />
                <Tooltip />
                <Bar dataKey="bookings" fill={GREEN} radius={[3, 3, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: 2 Donuts + 1 Pie */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="card-glass p-5">
          <h3 className="eyebrow mb-3">Booking Status</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={charts?.bookingStatus || []} dataKey="value" nameKey="name" innerRadius={48} outerRadius={74} paddingAngle={3}>
                  {(charts?.bookingStatus || []).map((_, i) => (
                    <Cell key={i} fill={STATUS_COLORS[i % STATUS_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-glass p-5">
          <h3 className="eyebrow mb-3">Room Occupancy</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={charts?.roomOccupancy || []} dataKey="value" nameKey="name" innerRadius={48} outerRadius={74} paddingAngle={3}>
                  {(charts?.roomOccupancy || []).map((_, i) => (
                    <Cell key={i} fill={OCC_COLORS[i % OCC_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-glass p-5">
          <h3 className="eyebrow mb-3">Bookings by Category</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={charts?.bookingsByCategory || []} dataKey="value" nameKey="name" outerRadius={74}>
                  {(charts?.bookingsByCategory || []).map((_, i) => (
                    <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Filterable Bookings Table */}
      <div className="card-glass overflow-hidden">
        <div className="p-5 border-b border-royal-gold/25 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-medium text-royal-green">All Reservations</h3>
            <p className="text-[11px] text-royal-muted">
              Click any row to inspect guest profile, payment details &amp; door access log ({filteredBookings.length} shown)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-royal-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search name, email, ID..."
                className="input-luxury py-2 pl-8 text-xs w-52"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="input-luxury py-2 text-xs w-36"
            >
              <option value="ALL">All Statuses</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="CHECKED_IN">Checked-In</option>
              <option value="CHECKED_OUT">Checked-Out</option>
              <option value="PENDING_PAYMENT">Pending Payment</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
              className="input-luxury py-2 text-xs w-36"
              aria-label="From check-in date"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
              className="input-luxury py-2 text-xs w-36"
              aria-label="To check-in date"
            />
            {(search || statusFilter !== 'ALL' || dateFrom || dateTo) && (
              <button
                type="button"
                onClick={() => { setSearch(''); setStatusFilter('ALL'); setDateFrom(''); setDateTo(''); setPage(1); }}
                className="text-[10px] uppercase tracking-wider text-royal-goldDark hover:text-royal-green px-2"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-royal-cream/90 text-[10px] uppercase tracking-[0.14em] text-royal-muted border-b border-royal-sand">
              <tr>
                <SortTh col="bookingCode" label="Booking ID" />
                <SortTh col="guest" label="Guest" />
                <th className="px-4 py-3 whitespace-nowrap">Email</th>
                <th className="px-4 py-3 whitespace-nowrap">Phone</th>
                <SortTh col="room" label="Room" />
                <th className="px-4 py-3 whitespace-nowrap">Category</th>
                <SortTh col="checkInDate" label="Check-In" />
                <SortTh col="checkOutDate" label="Check-Out" />
                <SortTh col="status" label="Status" />
                <th className="px-4 py-3 whitespace-nowrap">Payment</th>
                <SortTh col="totalAmount" label="Amount" />
                <th className="px-4 py-3 whitespace-nowrap">Lock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-royal-sand/60">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-5 py-10 text-center text-royal-muted">
                    No bookings match your current filters.
                  </td>
                </tr>
              ) : (
                pageRows.map((b) => (
                  <tr
                    key={b.id}
                    onClick={() => openDrawer(b)}
                    className="cursor-pointer hover:bg-royal-ivory/70 transition-colors"
                  >
                    <td className="px-4 py-3 font-semibold text-royal-green whitespace-nowrap">{b.bookingCode}</td>
                    <td className="px-4 py-3 whitespace-nowrap font-medium">{b.user?.name || '—'}</td>
                    <td className="px-4 py-3 text-royal-muted whitespace-nowrap">{b.user?.email || '—'}</td>
                    <td className="px-4 py-3 text-royal-muted whitespace-nowrap">{b.user?.phone || '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap">#{b.room?.roomNumber}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-royal-muted">
                      {CATEGORY_LABELS[b.room?.category] || b.room?.category}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatDate(b.checkInDate)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatDate(b.checkOutDate)}</td>
                    <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                    <td className="px-4 py-3"><StatusBadge status={b.payment?.status || 'PENDING'} /></td>
                    <td className="px-4 py-3 font-semibold whitespace-nowrap">{formatCurrency(b.totalAmount)}</td>
                    <td className="px-4 py-3">
                      {b.smartLock ? <StatusBadge status={b.smartLock.status} /> : <span className="text-royal-muted">—</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-5 py-3 border-t border-royal-sand flex items-center justify-between text-xs text-royal-muted bg-royal-cream/40">
          <span>Page {safePage} of {totalPages}</span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 border border-royal-sand hover:border-royal-gold disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 border border-royal-sand hover:border-royal-gold disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Recent Notifications & Door Access Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card-glass overflow-hidden">
          <div className="px-5 py-4 border-b border-royal-gold/25 flex items-center justify-between">
            <h3 className="text-sm font-medium text-royal-green flex items-center gap-2">
              <BellRing className="w-4 h-4 text-royal-gold" /> Recent Notifications
            </h3>
            <Link to="/admin/notifications" className="text-[10px] uppercase tracking-[0.16em] text-royal-goldDark hover:text-royal-green">
              View All
            </Link>
          </div>
          <div className="divide-y divide-royal-sand/60 max-h-80 overflow-y-auto">
            {recentAlerts.length === 0 ? (
              <p className="p-5 text-xs text-royal-muted">No recent notifications.</p>
            ) : (
              recentAlerts.map((n) => (
                <div key={n.id} className="p-4 space-y-1 hover:bg-royal-cream/40">
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={n.severity} />
                    <span className="text-[10px] text-royal-muted">{formatDateTime(n.createdAt)}</span>
                  </div>
                  <p className="text-xs font-semibold text-royal-green">{n.title}</p>
                  <p className="text-[11px] text-royal-muted">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card-glass overflow-hidden">
          <div className="px-5 py-4 border-b border-royal-gold/25 flex items-center justify-between">
            <h3 className="text-sm font-medium text-royal-green flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-royal-gold" /> Recent Door Access Log
            </h3>
            <Link to="/admin/access-logs" className="text-[10px] uppercase tracking-[0.16em] text-royal-goldDark hover:text-royal-green">
              Full Log
            </Link>
          </div>
          <div className="divide-y divide-royal-sand/60 max-h-80 overflow-y-auto">
            {recentAccessLogs.length === 0 ? (
              <p className="p-5 text-xs text-royal-muted">No access events recorded.</p>
            ) : (
              recentAccessLogs.map((log) => (
                <div key={log.id} className="p-4 flex items-start justify-between gap-3 text-xs hover:bg-royal-cream/40">
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-semibold text-royal-green truncate">
                      {log.eventType.replace(/_/g, ' ')} {log.room ? `· Room ${log.room.roomNumber}` : ''}
                    </p>
                    <p className="text-[11px] text-royal-muted truncate">{log.details}</p>
                  </div>
                  <span className="text-[10px] text-royal-muted whitespace-nowrap shrink-0">
                    {formatDateTime(log.createdAt)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Side Drawer for Selected Booking */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex justify-end bg-royal-deep/55 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-white h-full shadow-luxury border-l border-royal-gold/50 flex flex-col">
            <div className="bg-royal-green text-white px-6 py-5 border-b border-royal-gold/40 flex items-start justify-between">
              <div>
                <p className="eyebrow">Reservation Dossier</p>
                <h3 className="text-lg font-medium tracking-wide mt-0.5">{selectedBooking.bookingCode}</h3>
              </div>
              <button type="button" onClick={() => setSelectedBooking(null)} className="text-white/70 hover:text-royal-gold p-1" aria-label="Close drawer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
              <div className="flex flex-wrap gap-2">
                <StatusBadge status={selectedBooking.status} />
                <StatusBadge status={selectedBooking.payment?.status || 'PENDING'} />
                {selectedBooking.smartLock && <StatusBadge status={selectedBooking.smartLock.status} />}
              </div>

              <section className="space-y-2 border-b border-royal-sand pb-4">
                <h4 className="eyebrow flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> Guest Details</h4>
                <p className="text-sm font-semibold text-royal-green">{selectedBooking.user?.name}</p>
                <p className="text-royal-muted">Customer ID: <strong className="text-royal-ink">{selectedBooking.user?.customerId}</strong></p>
                <p className="text-royal-muted">Email: <strong className="text-royal-ink">{selectedBooking.user?.email}</strong></p>
                <p className="text-royal-muted">Phone: <strong className="text-royal-ink">{selectedBooking.user?.phone || '—'}</strong></p>
                {selectedBooking.user?.idProofType && (
                  <p className="text-royal-muted">ID: {selectedBooking.user.idProofType} ({selectedBooking.user.idProofNumber || 'Pending'})</p>
                )}
              </section>

              <section className="space-y-2 border-b border-royal-sand pb-4">
                <h4 className="eyebrow flex items-center gap-1.5"><CreditCard className="w-3.5 h-3.5" /> Stay &amp; Payment</h4>
                <p className="font-medium text-royal-green">Room {selectedBooking.room?.roomNumber} — {selectedBooking.room?.name}</p>
                <p className="text-royal-muted">{formatDate(selectedBooking.checkInDate)} → {formatDate(selectedBooking.checkOutDate)} ({selectedBooking.nights} nights)</p>
                <div className="bg-royal-cream border border-royal-sand p-3 mt-2 space-y-1">
                  <div className="flex justify-between"><span>Method</span><span className="font-medium">{selectedBooking.payment?.method || 'PENDING'}</span></div>
                  {selectedBooking.payment?.transactionRef && (
                    <div className="flex justify-between"><span>Ref</span><span className="font-mono text-[10px]">{selectedBooking.payment.transactionRef}</span></div>
                  )}
                  <div className="flex justify-between text-sm font-semibold text-royal-green pt-1 border-t border-royal-sand">
                    <span>Total Amount</span><span>{formatCurrency(selectedBooking.totalAmount)}</span>
                  </div>
                </div>
              </section>

              <section className="space-y-2.5">
                <h4 className="eyebrow flex items-center gap-1.5"><KeyRound className="w-3.5 h-3.5" /> Door Access History</h4>
                {drawerLoading ? (
                  <p className="text-royal-muted">Loading access history...</p>
                ) : drawerLogs.length === 0 ? (
                  <p className="text-royal-muted">No smart lock events recorded for this booking.</p>
                ) : (
                  <div className="space-y-2">
                    {drawerLogs.map((l) => (
                      <div key={l.id} className="border border-royal-sand bg-royal-cream/50 p-3 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-royal-green text-[11px]">{l.eventType.replace(/_/g, ' ')}</span>
                          <span className="text-[10px] text-royal-muted">{formatDateTime(l.createdAt)}</span>
                        </div>
                        <p className="text-[11px] text-royal-muted">{l.details}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
