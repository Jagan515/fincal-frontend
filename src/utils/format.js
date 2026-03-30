export const formatINR = (n) => {
  if (n === null || n === undefined || isNaN(n)) return '—';
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
};

export const formatNum = (n) =>
  n !== null && !isNaN(n) ? Math.round(n).toLocaleString('en-IN') : '—';
