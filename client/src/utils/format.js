export const CATEGORY_LABELS = {
  DELUXE: 'Deluxe Room',
  PREMIUM: 'Premium Room',
  LUXURY_SUITE: 'Luxury Suite',
};

export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toDateInput(offsetDays = 0) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function calculateNightsClient(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const s = new Date(checkIn + 'T00:00:00Z');
  const e = new Date(checkOut + 'T00:00:00Z');
  const diff = (e - s) / (1000 * 60 * 60 * 24);
  return diff > 0 ? Math.round(diff) : 0;
}
