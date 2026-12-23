import React, { useEffect, useState } from 'react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatCurrency, formatDateTime } from '../../utils/format.js';

export default function AdminPayments() {
  const toast = useToast();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/payments')
      .then(({ data }) => setPayments(data.payments))
      .catch((err) => toast.error(getApiError(err)))
      .finally(() => setLoading(false));
  }, [toast]);

  const totalPaid = payments
    .filter((p) => p.status === 'PAID')
    .reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Financial Ledger</p>
          <h2 className="text-2xl font-light text-royal-green mt-1">Payments History</h2>
        </div>
        <div className="bg-royal-green text-white px-5 py-3 border border-royal-gold/40">
          <p className="text-[10px] uppercase tracking-[0.2em] text-royal-gold">Collected Total</p>
          <p className="text-xl font-medium">{formatCurrency(totalPaid)}</p>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading payment transactions..." />
      ) : (
        <div className="card-luxury overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-royal-cream text-[10px] uppercase tracking-[0.16em] text-royal-muted">
              <tr>
                <th className="px-5 py-3.5">Transaction Ref</th>
                <th className="px-5 py-3.5">Booking ID</th>
                <th className="px-5 py-3.5">Guest</th>
                <th className="px-5 py-3.5">Method</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-royal-sand/70">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-royal-cream/50">
                  <td className="px-5 py-3.5 font-mono text-[11px] text-royal-green">
                    {p.transactionRef}
                  </td>
                  <td className="px-5 py-3.5 font-medium">{p.booking?.bookingCode}</td>
                  <td className="px-5 py-3.5">
                    {p.booking?.user?.name}
                    <p className="text-[11px] text-royal-muted">
                      Room {p.booking?.room?.roomNumber}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    {p.method}
                    {p.cardLast4 ? ` (•••• ${p.cardLast4})` : ''}
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-royal-green">
                    {formatCurrency(p.amount)}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-5 py-3.5 text-royal-muted whitespace-nowrap">
                    {formatDateTime(p.paidAt || p.createdAt)}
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
