import { calculateFinancials } from './financialCalculations.js';

export function getChartMonths(today = new Date()) {
  return Array.from({ length: 4 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth() - 3 + index, 1);
    return {
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      label: date.toLocaleDateString('id-ID', { month: 'short' }),
      dates: String(date.getFullYear()),
    };
  });
}

export function calculateMonthlyChart(transactions, months) {
  const weeklyData = Object.fromEntries(months.map(({ key }) => [key, { income: 0, expense: 0 }]));
  const included = transactions.filter(tx => weeklyData[(tx.transaction_date || tx.date || '').slice(0, 7)]);
  for (const tx of included) {
    const bucket = weeklyData[(tx.transaction_date || tx.date).slice(0, 7)];
    const type = (tx.type || '').toLowerCase();
    if (type === 'income' || type === 'expense') bucket[type] += Number(tx.amount) || 0;
  }
  return { ...calculateFinancials(included), weeklyData };
}
