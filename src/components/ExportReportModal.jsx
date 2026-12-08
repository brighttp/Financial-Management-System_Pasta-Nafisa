import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getMonthRangeYMD } from "../utils/dateHelpers";
import { calculateFinancials } from "../utils/financialCalculations";
import { getTransactions } from "../services/transactionService";
import { exportTransactionsToCSV, exportTransactionsToPDF } from "../services/reportService";

export default function ExportReportModal({ format, businessId, businessName, outletId, outletName, userEmail, onClose }) {
  const dialog = useRef(null);
  const [scope, setScope] = useState("current");
  const now = new Date();
  const [month, setMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = overflow; previous?.focus(); };
  }, []);
  const validMonth = /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && Number(month.slice(0, 4)) >= 1900;
  const date = scope === "specific" && validMonth
    ? new Date(Number(month.slice(0, 4)), Number(month.slice(5)) - 1, 1) : now;
  const label = scope === "all" ? "Seluruh data" : date.toLocaleDateString("id-ID", { month: "long", year: "numeric" });

  async function exportReport() {
    if (busy || (scope === "specific" && !validMonth)) return;
    setBusy(true);
    setError("");
    try {
      if (!businessId) throw new Error("Sesi bisnis belum siap. Silakan coba kembali.");
      const range = scope === "all" ? {} : getMonthRangeYMD(date);
      const transactions = [];
      let offset = 0;
      while (true) {
        const result = await getTransactions({ businessId, outletId, ...range, limit: 500, offset, sortBy: "oldest" });
        transactions.push(...result.transactions);
        offset += result.transactions.length;
        if (!result.transactions.length || offset >= result.totalCount) break;
      }
      if (!transactions.length) throw new Error("Belum ada transaksi pada periode dan gerai ini. Silakan pilih periode lain.");
      if (format === "PDF") {
        exportTransactionsToPDF({ transactions, financials: calculateFinancials(transactions), businessName, outletName, periodLabel: label, userEmail });
      } else {
        exportTransactionsToCSV(transactions, `Laporan_${businessName}_${outletName}_${label}`.replace(/[^\p{L}\p{N}_-]/gu, "_"));
      }
      onClose();
    } catch (err) {
      setError(err.message || "Laporan gagal disiapkan. Silakan coba lagi.");
    } finally { setBusy(false); }
  }

  return createPortal(
    <dialog ref={dialog} aria-labelledby="export-title" onCancel={e => { e.preventDefault(); if (!busy) onClose(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl p-0 bg-surface-container-lowest text-on-surface shadow-2xl border border-surface-variant/60 backdrop:bg-[#3f3737]/60 backdrop:backdrop-blur-sm max-h-[90dvh] overflow-y-auto">
      <div className="bg-gradient-to-br from-[#594249] to-[#3f3737] px-6 py-5 text-white flex items-start justify-between gap-3">
        <div><p className="text-xs text-[#e4d8ce] mb-1">Laporan keuangan · {format}</p><h2 id="export-title" className="text-xl font-bold">Pilih periode laporan</h2></div>
        <button type="button" onClick={onClose} disabled={busy} aria-label="Tutup pilihan ekspor" className="rounded-full p-1 hover:bg-white/10 disabled:opacity-40"><span className="material-symbols-outlined">close</span></button>
      </div>
      <div className="p-6 space-y-4">
        <fieldset disabled={busy} className="space-y-2">
          <legend className="text-sm text-secondary mb-3">Data mana yang ingin Anda ekspor?</legend>
          {[["current", "Bulan ini", "Transaksi pada bulan berjalan"], ["specific", "Pilih bulan", "Tentukan bulan dan tahun laporan"], ["all", "Seluruh data", "Semua transaksi sejak awal pencatatan"]].map(([value, title, description]) => (
            <label key={value} className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${scope === value ? "border-[#594249] bg-[#f3e9de]" : "border-surface-variant/60 hover:bg-surface-container-low"}`}>
              <input type="radio" name="export-period" value={value} checked={scope === value} onChange={() => { setScope(value); setError(""); }} className="accent-[#594249] w-4 h-4" />
              <span><span className="block text-sm font-semibold">{title}</span><span className="block text-xs text-secondary mt-1">{description}</span></span>
            </label>
          ))}
          {scope === "specific" && <label className="block text-xs font-semibold pt-2">Bulan dan tahun
            <input type="month" min="1900-01" required value={month} onChange={e => { setMonth(e.target.value); setError(""); }} className="mt-2 w-full rounded-xl border border-surface-variant bg-surface-container-lowest px-3 py-3 text-sm" />
          </label>}
        </fieldset>
        <div className="rounded-xl bg-surface-container-low p-3 text-xs text-secondary space-y-1"><p>Periode: <strong className="text-on-surface">{scope === "specific" && !validMonth ? "Pilih bulan dan tahun" : label}</strong></p><p>Gerai: <strong className="text-on-surface">{outletName}</strong></p></div>
        {format === "Excel" && <p className="text-xs text-secondary">File CSV yang dapat dibuka di Excel.</p>}
        {error && <p role="alert" className="text-sm text-error bg-error-container/40 rounded-xl p-3">{error}</p>}
        {busy && <p role="status" className="text-sm text-secondary">Menyiapkan seluruh transaksi dalam periode ini…</p>}
        <div className="flex gap-3 pt-1">
          <button type="button" disabled={busy} onClick={onClose} className="rounded-xl border border-surface-variant px-4 py-3 text-sm font-semibold disabled:opacity-40">Batal</button>
          <button type="button" disabled={busy || (scope === "specific" && !validMonth)} onClick={exportReport} className="flex-1 rounded-xl bg-[#594249] hover:bg-[#49393e] text-white px-4 py-3 text-sm font-semibold disabled:opacity-50">{busy ? "Menyiapkan…" : `Ekspor ${format}`}</button>
        </div>
      </div>
    </dialog>, document.body
  );
}
