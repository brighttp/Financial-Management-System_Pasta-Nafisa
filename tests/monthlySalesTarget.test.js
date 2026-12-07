import test from 'node:test';
import assert from 'node:assert/strict';
import { MONTHLY_SALES_TARGETS } from '../src/data/monthlySalesTargets.js';
import { monthlyDateRange, targetProgress, targetMonthFromRange } from '../src/utils/monthlySalesTarget.js';

test('dashboard date filter selects the target month and rejects cross-month ranges', () => {
  assert.equal(targetMonthFromRange('2026-11-01', '2026-11-30'), '2026-11');
  assert.equal(MONTHLY_SALES_TARGETS[Number(targetMonthFromRange('2026-11-01', '2026-11-30').slice(5)) - 1], 95200000);
  assert.equal(targetMonthFromRange('2026-12-01', '2026-12-01'), '2026-12');
  assert.equal(targetMonthFromRange('2025-11-03', '2025-11-09'), '2025-11');
  assert.equal(targetMonthFromRange('2026-11-01', '2026-12-31'), null);
  assert.equal(targetMonthFromRange('2026-12-31', '2027-01-01'), null);
  assert.equal(targetMonthFromRange('2026-11-30', '2026-11-01'), null);
});

test('targets use the supplied PDF values with no growth adjustment', () => {
  assert.deepEqual(MONTHLY_SALES_TARGETS.map(v => v / 1000000),
    [88, 85.1, 101.2, 101.5, 118.3, 104.7, 67.2, 71.7, 87.5, 98.9, 95.2, 103.9]);
});

test('month boundaries include leap days and December without timezone shifts', () => {
  assert.deepEqual(monthlyDateRange('2024-02'), { start: '2024-02-01', end: '2024-02-29' });
  assert.equal(monthlyDateRange('2025-02').end, '2025-02-28');
  assert.equal(monthlyDateRange('2026-12').end, '2026-12-31');
  for (const bad of ['2026-13', '2026-00', '', '2026-1', '0000-01']) assert.throws(() => monthlyDateRange(bad));
});

test('zero, partial, exact and exceeded targets retain correct amounts', () => {
  assert.deepEqual(targetProgress(0, 100), { percentage: 0, barPercentage: 0, remaining: 100, surplus: 0, reached: false });
  assert.equal(targetProgress(40, 100).remaining, 60);
  assert.equal(targetProgress(100, 100).reached, true);
  assert.deepEqual(targetProgress(125, 100), { percentage: 125, barPercentage: 100, remaining: 0, surplus: 25, reached: true });
  assert.throws(() => targetProgress(NaN, 100));
  assert.throws(() => targetProgress(100, 0));
});
