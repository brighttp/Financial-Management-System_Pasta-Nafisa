export function targetMonthFromRange(startDate, endDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate || '') || !/^\d{4}-\d{2}-\d{2}$/.test(endDate || '')) return null;
  if (startDate > endDate || startDate.slice(0, 7) !== endDate.slice(0, 7)) return null;
  return startDate.slice(0, 7);
}

export function monthlyDateRange(period) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) throw new Error('Pilih bulan yang valid.');
  const [year, month] = period.split('-').map(Number);
  if (year < 1000) throw new Error('Pilih tahun yang valid.');
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { start: `${period}-01`, end: `${period}-${lastDay}` };
}

export function targetProgress(actual, target) {
  if (!Number.isFinite(actual) || actual < 0 || !Number.isFinite(target) || target <= 0) {
    throw new Error('Nilai realisasi atau target tidak valid.');
  }
  const percentage = actual / target * 100;
  return { percentage, barPercentage: Math.min(100, percentage),
    remaining: Math.max(0, target - actual), surplus: Math.max(0, actual - target),
    reached: actual >= target };
}
