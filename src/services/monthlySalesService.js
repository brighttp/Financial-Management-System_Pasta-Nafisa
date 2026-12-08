import { supabase } from '../lib/supabaseClient';
import { monthlyDateRange } from '../utils/monthlySalesTarget';

// Read all recorded income for the business, independently of the dashboard's
// daily/outlet filters and its limited transaction list. No historical double count.
export async function getMonthlyRecordedIncome(businessId, period) {
  if (!businessId) throw new Error('Bisnis belum dipilih.');
  const { start, end } = monthlyDateRange(period);
  let total = 0;
  const dailyIncome = {};
  let offset = 0;
  let expected;
  do {
    const { data, error, count } = await supabase.from('financial_transactions')
      .select('id, amount, transaction_date', { count: 'exact' })
      .eq('business_id', businessId).eq('type', 'income')
      .gte('transaction_date', start).lte('transaction_date', end)
      .order('id').range(offset, offset + 499);
    if (error) throw new Error('Realisasi bulan ini gagal dimuat. Silakan coba lagi.');
    if (!Number.isInteger(count) || (expected !== undefined && expected !== count)) {
      throw new Error('Data berubah saat dimuat. Silakan coba lagi.');
    }
    expected = count;
    if (!data?.length && offset < expected) throw new Error('Realisasi belum termuat lengkap. Silakan coba lagi.');
    for (const row of data || []) {
      const amount = Number(row.amount);
      if (!Number.isFinite(amount) || amount < 0) throw new Error('Ada nominal pemasukan yang tidak valid.');
      total += amount;
      const day = row.transaction_date.slice(0, 10);
      dailyIncome[day] = (dailyIncome[day] || 0) + amount;
    }
    offset += data?.length || 0;
  } while (offset < expected);
  return { total, dailyIncome, records: offset };
}
