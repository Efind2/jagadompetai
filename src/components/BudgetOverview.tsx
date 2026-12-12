import { useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Pencil, ShieldAlert, X } from 'lucide-react';
import type { FinanceSummary } from '../types/finance';
import { formatIDR, sanitizeBudgetInput } from '../utils/finance';

interface BudgetOverviewProps {
  monthlyBudget: number;
  transactionCount: number;
  summary: FinanceSummary;
  onUpdateBudget: (newBudget: number) => void;
}

export function BudgetOverview({
  monthlyBudget,
  transactionCount,
  summary,
  onUpdateBudget,
}: BudgetOverviewProps) {
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(String(monthlyBudget));
  const [budgetError, setBudgetError] = useState<string | null>(null);

  const clampedProgress = Math.min(100, Math.max(0, summary.usagePercent));
  const formattedPercent = summary.usagePercent.toFixed(1).replace('.', ',');

  const statusConfig = {
    safe: {
      label: 'Aman',
      detail: `${formattedPercent}% terpakai`,
      barClass: 'bg-emerald-600',
      textClass: 'text-emerald-700',
      Icon: CheckCircle2,
    },
    warning: {
      label: 'Waspada (>75%)',
      detail: `${formattedPercent}% terpakai`,
      barClass: 'bg-amber-500',
      textClass: 'text-amber-700',
      Icon: AlertTriangle,
    },
    danger: {
      label: 'Kritis (>90%)',
      detail: `${formattedPercent}% terpakai`,
      barClass: 'bg-red-600',
      textClass: 'text-red-700',
      Icon: ShieldAlert,
    },
  }[summary.budgetStatus];

  const StatusIcon = statusConfig.Icon;

  const handleStartEdit = () => {
    setBudgetDraft(String(monthlyBudget));
    setBudgetError(null);
    setIsEditingBudget(true);
  };

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = sanitizeBudgetInput(budgetDraft);
    if (!parsed) {
      setBudgetError('Masukkan target anggaran minimal Rp 50.000 (angka saja).');
      return;
    }
    onUpdateBudget(parsed);
    setBudgetError(null);
    setIsEditingBudget(false);
  };

  return (
    <section
      aria-labelledby="anggaran-heading"
      className="flex h-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
    >
      <div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">Target Anggaran Bulanan</p>
            {!isEditingBudget ? (
              <div className="mt-1.5 flex flex-wrap items-baseline gap-3">
                <h2
                  id="anggaran-heading"
                  className="font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-3xl"
                >
                  {formatIDR(monthlyBudget)}
                </h2>
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 transition-colors hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ubah Target</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleSaveBudget} className="mt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="budget-target-input" className="sr-only">
                    Target anggaran bulanan dalam Rupiah
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm font-medium text-slate-400">
                      Rp
                    </span>
                    <input
                      id="budget-target-input"
                      type="text"
                      inputMode="numeric"
                      value={budgetDraft}
                      onChange={(e) => {
                        setBudgetDraft(e.target.value);
                        setBudgetError(null);
                      }}
                      className="h-10 w-44 rounded-lg border border-slate-300 bg-white pl-9 pr-3 font-mono text-sm font-medium text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                      placeholder="3000000"
                      autoFocus
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex h-10 items-center gap-1 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Simpan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingBudget(false);
                      setBudgetError(null);
                    }}
                    className="inline-flex h-10 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Batal</span>
                  </button>
                </div>
                {budgetError && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                    {budgetError}
                  </p>
                )}
              </form>
            )}
          </div>

          <div
            data-testid="budget-status-indicator"
            data-status={summary.budgetStatus}
            className={`flex items-center gap-1.5 text-sm font-semibold ${statusConfig.textClass}`}
          >
            <StatusIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{statusConfig.label}</span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums">{statusConfig.detail}</span>
          </div>
        </div>

        <div className="mt-5">
          <div className="relative">
            <div
              role="progressbar"
              aria-label="Persentase penggunaan anggaran bulanan"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(clampedProgress)}
              className="h-3 w-full overflow-hidden rounded-full bg-slate-100"
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${statusConfig.barClass}`}
                style={{ width: `${clampedProgress}%` }}
              />
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 h-3 w-0.5 bg-white/90"
              style={{ left: '75%' }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 h-3 w-0.5 bg-white/90"
              style={{ left: '90%' }}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span className="font-mono tabular-nums">0%</span>
            <div className="flex items-center gap-3">
              <span>Waspada &gt;75%</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>Kritis &gt;90%</span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-4 py-3 text-xs text-slate-600">
          {summary.totalSpent > 0 && summary.categoryBreakdown[0] ? (
            <>
              <span>
                Pengeluaran terbesar:{' '}
                <strong className="font-semibold text-slate-900">
                  {summary.categoryBreakdown[0].category}
                </strong>{' '}
                <span className="font-mono tabular-nums">
                  ({formatIDR(summary.categoryBreakdown[0].amount)} ·{' '}
                  {summary.categoryBreakdown[0].percentage}%)
                </span>
              </span>
              <span className="font-mono text-slate-700 tabular-nums">
                {summary.remainingBudget > 0
                  ? `Batas aman ~${formatIDR(Math.floor(summary.remainingBudget / Math.max(1, 30 - new Date().getDate() + 1)))}/hari`
                  : 'Anggaran bulanan terlampaui'}
              </span>
            </>
          ) : (
            <>
              <span>Anggaran siap dipantau secara real-time untuk bulan ini.</span>
              <span className="font-mono text-slate-700 tabular-nums">
                Estimasi ~{formatIDR(Math.floor(monthlyBudget / 30))}/hari
              </span>
            </>
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 divide-y divide-slate-100 border-t border-slate-100 pt-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="pb-4 sm:pb-0 sm:pr-5">
          <p className="text-xs font-medium text-slate-500">Total Pengeluaran</p>
          <p
            data-testid="kpi-total-spent"
            className="mt-1.5 font-mono text-xl font-semibold text-slate-900 tabular-nums"
          >
            {formatIDR(summary.totalSpent)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {transactionCount} transaksi tercatat
          </p>
        </div>

        <div className="py-4 sm:px-5 sm:py-0">
          <p className="text-xs font-medium text-slate-500">Sisa Anggaran</p>
          <p
            data-testid="kpi-remaining-budget"
            className={`mt-1.5 font-mono text-xl font-semibold tabular-nums ${
              summary.remainingBudget < 0 ? 'text-red-600' : 'text-emerald-700'
            }`}
          >
            {formatIDR(summary.remainingBudget)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.remainingBudget < 0
              ? 'Melebihi target bulan ini'
              : 'Tersedia hingga akhir bulan'}
          </p>
        </div>

        <div className="pt-4 sm:pl-5 sm:pt-0">
          <p className="text-xs font-medium text-slate-500">Rasio Kebutuhan vs. Keinginan</p>
          <p
            data-testid="kpi-ratio"
            className="mt-1.5 font-mono text-xl font-semibold text-slate-900 tabular-nums"
          >
            {summary.totalSpent > 0 ? `${summary.needsPercent}% / ${summary.wantsPercent}%` : '0% / 0%'}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {summary.totalSpent > 0
              ? `Kebutuhan ${formatIDR(summary.needsAmount)} · Keinginan ${formatIDR(summary.wantsAmount)}`
              : 'Belum ada perbandingan'}
          </p>
        </div>
      </div>
    </section>
  );
}
