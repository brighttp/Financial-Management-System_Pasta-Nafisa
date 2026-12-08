import { useEffect, useState } from 'react';
import { useBusiness } from '../hooks/useBusiness';
import { formatIDR } from '../utils/currencyFormatter';
import { targetProgress, targetMonthFromRange, dailyTargetPlan, jakartaToday } from '../utils/monthlySalesTarget';
import { MONTHLY_SALES_TARGETS, TARGET_BUSINESS_ID } from '../data/monthlySalesTargets';
import { getMonthlyRecordedIncome } from '../services/monthlySalesService';

export default function MonthlySalesTarget({ revision = 0, startDate, endDate }) {
  const { business, role } = useBusiness();
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState({ key: '', loading: true });
  const period = targetMonthFromRange(startDate, endDate);
  const enabled = role === 'owner' && business?.id === TARGET_BUSINESS_ID;
  const [today, setToday] = useState(jakartaToday);
  useEffect(() => {
    if (!enabled) return;
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      setToday(jakartaToday());
      setRetry(n => n + 1);
    };
    const interval = setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(interval); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, [enabled]);
  const key = `${business?.id}:${period}:${revision}:${retry}`;
  useEffect(() => {
    if (!enabled || !period) return;
    let active = true;
    setState({ key, loading: true });
    getMonthlyRecordedIncome(business.id, period)
      .then(result => { if (active) setState({ key, ...result, loading: false }); })
      .catch(error => { if (active) setState({ key, error: error.message, loading: false }); });
    return () => { active = false; };
  }, [business?.id, enabled, period, key]);
  if (!enabled) return null;
  if (!period) return (
    <section className="mb-6 rounded-2xl border border-surface-variant/70 bg-surface-container-lowest p-5 sm:p-6">
      <h2 className="text-base sm:text-lg font-bold tracking-tight">Target Penjualan</h2>
      <p className="mt-2 text-sm text-secondary">Pilih rentang dalam satu bulan untuk melihat target bulanan.</p>
    </section>
  );
  const target = MONTHLY_SALES_TARGETS[Number(period.slice(5)) - 1];
  const loading = state.key !== key || state.loading;
  const progress = !loading && !state.error ? targetProgress(state.total, target) : null;
  const plan = progress ? dailyTargetPlan(period, target, state.dailyIncome || {}, today) : null;
  const monthLabel = new Date(`${period}-01T12:00:00+07:00`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });

  const percentageLabel = progress?.percentage.toLocaleString('id-ID', { maximumFractionDigits: 1 });

  return (
    <section className="mb-6 overflow-hidden rounded-2xl border border-surface-variant/70 bg-surface-container-lowest shadow-[0_4px_24px_rgba(21,28,38,0.035)]" aria-labelledby="monthly-target-title" aria-busy={loading}>
      <div className="p-5 sm:p-6">
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="monthly-target-title" className="text-base sm:text-lg font-bold tracking-tight">Target Penjualan</h2>
            <p className="mt-1 text-xs sm:text-sm text-secondary">{monthLabel} <span aria-hidden="true" className="mx-1">·</span> Semua outlet</p>
          </div>
          <button type="button" onClick={() => setRetry(n => n + 1)} disabled={loading}
            aria-label="Perbarui realisasi penjualan" title="Perbarui realisasi"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-surface-variant/60 text-secondary transition-colors hover:bg-surface hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-40">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
              <path d="M20 7v5h-5M4 17v-5h5" />
              <path d="M6.1 7a7 7 0 0 1 11.6-.9L20 9M4 15l2.3 2.9A7 7 0 0 0 17.9 17" />
            </svg>
          </button>
        </header>

        {loading ? (
          <div className="mt-6 space-y-4 motion-safe:animate-pulse" role="status">
            <span className="sr-only">Memuat realisasi penjualan...</span>
            <div className="h-4 w-24 rounded bg-surface-container" />
            <div className="h-9 w-44 rounded bg-surface-container" />
            <div className="h-2 w-full rounded-full bg-surface-container" />
          </div>
        ) : state.error ? (
          <div role="alert" className="mt-5 rounded-xl bg-surface p-4 text-sm">
            <p className="text-secondary">{state.error}</p>
            <button type="button" onClick={() => setRetry(n => n + 1)} className="mt-3 rounded font-semibold text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">Coba lagi</button>
          </div>
        ) : (
          <>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-secondary">Realisasi pemasukan sebulan</p>
                <p className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight tabular-nums break-words">{formatIDR(state.total)}</p>
              </div>
              <span className={`rounded-full px-3 py-1.5 text-xs font-semibold tabular-nums ${progress.reached ? 'bg-tertiary/10 text-tertiary' : 'bg-surface-container-low text-secondary'}`}>
                {percentageLabel}% tercapai
              </span>
            </div>
            <div role="progressbar" aria-label="Pencapaian target penjualan" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.barPercentage}
              aria-valuetext={`${percentageLabel}% dari target`}
              className="mt-5 h-2 overflow-hidden rounded-full bg-surface-container-low">
              <div className={`h-full rounded-full motion-safe:transition-[width] motion-safe:duration-500 ${progress.reached ? 'bg-tertiary' : 'bg-primary'}`} style={{ width: `${progress.barPercentage}%` }} />
            </div>
            <div role="status" className={`sales-notice ${progress.reached ? 'sales-notice--success' : ''}`}>
              <div className="sales-notice__icon" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  {progress.reached ? <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></> : <><path d="M10.3 4.2 2.7 17.5A2 2 0 0 0 4.4 20h15.2a2 2 0 0 0 1.7-2.5L13.7 4.2a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4m0 3h.01" /></>}
                </svg>
              </div>
              <div><p className="sales-eyebrow">{progress.reached ? 'Pencapaian bulan ini' : 'Perhatian · Target penjualan'}</p>
                <p className="sales-notice__title">{progress.reached ? 'Target berhasil tercapai' : plan.status === 'past' ? 'Bulan berakhir di bawah target' : 'Penjualan belum mencapai target'}</p>
                {(progress.reached || plan.status !== 'current' || !plan.behindPace) && <p className="sales-notice__description">{progress.reached ? 'Seluruh target bulanan sudah terpenuhi.' : plan.status === 'current' ? 'Laju penjualan sesuai rencana. Pertahankan hingga target bulanan tercapai.' : plan.status === 'past' ? 'Selisih bulan ini tidak dibebankan ke hari ini.' : 'Sasaran harian tersedia saat bulan dimulai.'}</p>}
              </div>
            </div>
            {plan.status === 'current' && <div className="sales-plan">
              <div className="sales-plan__hero">
                <div className="sales-plan__topline"><span className="sales-eyebrow">Fokus hari ini</span><span className="sales-plan__days">{plan.daysRemaining} hari tersisa</span></div>
                <p className="sales-plan__label">Tambahan pemasukan yang dibutuhkan</p>
                <p className="sales-plan__amount">{formatIDR(plan.neededToday)}</p>
                <p className="sales-plan__caption">{plan.neededToday === 0 ? 'Sasaran hari ini terpenuhi. Kerja bagus!' : 'Langkah hari ini menuju target bulanan.'}</p>
              </div>
              <div className="sales-plan__metrics">
                <div><p>Sasaran hari ini</p><strong>{formatIDR(plan.dailyGoal)}</strong></div>
                <div><p>Sudah terkumpul</p><strong style={{ color: '#38634e' }}>{formatIDR(plan.todayIncome)}</strong></div>
              </div>
              <details className="sales-plan__formula"><summary>Rincian perhitungan <span>WIB</span></summary><p>Sasaran hari ini = (target bulanan − pemasukan sampai kemarin) ÷ sisa hari kalender, termasuk hari ini, dibulatkan ke atas. Tambahan hari ini = sasaran − pemasukan hari ini, minimal Rp 0. Mengasumsikan penjualan setiap hari; transaksi bertanggal mendatang tidak dihitung. Data diperbarui setiap 30 detik saat halaman aktif.</p></details>
            </div>}
          </>
        )}
      </div>

      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-4 border-t border-surface-variant/50 bg-surface/60 px-5 py-4 sm:px-6">
        <div>
          <p className="text-xs text-secondary">Target bulanan</p>
          <p className="mt-1 text-sm sm:text-base font-semibold tabular-nums">{formatIDR(target)}</p>
        </div>
        <div className="min-[360px]:text-right" aria-live="polite">
          <p className="text-xs text-secondary">{progress?.reached ? (progress.surplus > 0 ? 'Melampaui target' : 'Status target') : 'Sisa target'}</p>
          <p className={`mt-1 text-sm sm:text-base font-semibold tabular-nums ${progress?.reached ? 'text-tertiary' : 'text-on-surface'}`}>
            {progress ? (progress.reached && progress.surplus === 0 ? 'Target tercapai' : formatIDR(progress.reached ? progress.surplus : progress.remaining)) : '—'}
          </p>
        </div>
      </div>
    </section>
  );
}
