import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import type { LeakAnalysisResult } from '../types/finance';

interface LeakDetectorPanelProps {
  transactionCount: number;
  analysis: LeakAnalysisResult | null;
  isLoading: boolean;
  error: string | null;
  onRunAnalysis: () => void;
}

export function LeakDetectorPanel({
  transactionCount,
  analysis,
  isLoading,
  error,
  onRunAnalysis,
}: LeakDetectorPanelProps) {
  const getHealthAppearance = (
    level: LeakAnalysisResult['healthStatus']['level']
  ) => {
    switch (level) {
      case 'Sehat':
        return {
          textClass: 'text-emerald-700',
          surfaceClass: 'bg-emerald-50/70 border-emerald-200',
          Icon: CheckCircle2,
        };
      case 'Perlu Perhatian':
        return {
          textClass: 'text-amber-700',
          surfaceClass: 'bg-amber-50/70 border-amber-200',
          Icon: AlertTriangle,
        };
      case 'Waspada Bocor':
        return {
          textClass: 'text-amber-800',
          surfaceClass: 'bg-amber-50 border-amber-300',
          Icon: AlertTriangle,
        };
      case 'Kritis':
        return {
          textClass: 'text-red-700',
          surfaceClass: 'bg-red-50/80 border-red-200',
          Icon: ShieldAlert,
        };
    }
  };

  return (
    <section
      id="analisis-ai"
      aria-labelledby="leak-detector-heading"
      className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2
            id="leak-detector-heading"
            className="text-base font-bold tracking-tight text-slate-900"
          >
            Detektor Kebocoran Keuangan (AI Smart Insight)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Analisis otomatis pola pengeluaran halus yang diam-diam menguras anggaran bulanan Anda.
          </p>
        </div>

        <button
          type="button"
          onClick={onRunAnalysis}
          disabled={isLoading || transactionCount === 0}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Menganalisis Data...</span>
            </>
          ) : analysis ? (
            <>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Analisis Ulang Kebocoran</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Analisis Kebocoran Keuangan</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <p>{error}</p>
        </div>
      )}

      {isLoading && (
        <div
          aria-live="polite"
          className="mt-6 space-y-5"
          data-testid="leak-analysis-loading"
        >
          <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-700">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-600" aria-hidden="true" />
            <span>
              AI sedang mengevaluasi {transactionCount} transaksi nyata Anda untuk mendeteksi
              kebocoran halus dan menyusun saran penghematan...
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="h-28 rounded-lg bg-slate-100" />
            <div className="h-28 rounded-lg bg-slate-100" />
            <div className="h-28 rounded-lg bg-slate-100" />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="h-24 rounded-lg bg-slate-100" />
            <div className="h-24 rounded-lg bg-slate-100" />
          </div>
        </div>
      )}

      {!isLoading && !analysis && !error && (
        <div className="mt-6 rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-6 py-8 text-center">
          <TrendingDown className="mx-auto h-6 w-6 text-slate-400" aria-hidden="true" />
          <p className="mt-2.5 text-sm font-semibold text-slate-800">
            {transactionCount === 0
              ? 'Tambahkan transaksi terlebih dahulu untuk menjalankan deteksi kebocoran'
              : `Siap menganalisis ${transactionCount} transaksi nyata Anda`}
          </p>
          <p className="mx-auto mt-1 max-w-lg text-xs leading-relaxed text-slate-500">
            AI akan mengevaluasi status kesehatan pengeluaran, mengungkap 2–3 pola kebocoran halus
            seperti jajan kecil yang menumpuk, serta menyusun 2 saran penghematan konkret berbasis
            angka Rupiah Anda.
          </p>
        </div>
      )}

      {!isLoading && analysis && (
        <div className="mt-6 space-y-6" data-testid="leak-analysis-result">
          {/* (a) Status Kesehatan Pengeluaran */}
          {(() => {
            const style = getHealthAppearance(analysis.healthStatus.level);
            const HealthIcon = style.Icon;
            return (
              <div className={`rounded-lg border p-4 sm:p-5 ${style.surfaceClass}`}>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <HealthIcon className={`h-4 w-4 ${style.textClass}`} aria-hidden="true" />
                  <span className={style.textClass}>
                    Status Kesehatan Pengeluaran: {analysis.healthStatus.level}
                  </span>
                </div>
                <h3 className="mt-2 text-base font-bold text-slate-900">
                  {analysis.healthStatus.headline}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-700">
                  {analysis.healthStatus.summary}
                </p>
              </div>
            );
          })()}

          {/* (b) Pola Kebocoran Halus */}
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Pola Kebocoran Halus Terdeteksi ({analysis.leaks.length})
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
              {analysis.leaks.map((leak, idx) => (
                <article
                  key={`${leak.title}-${idx}`}
                  className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/40 p-4"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      0{idx + 1}. Kebocoran Terdeteksi
                    </p>
                    <h4 className="mt-1 text-sm font-bold text-slate-900">{leak.title}</h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{leak.pattern}</p>
                  </div>
                  <p className="mt-3 border-t border-slate-200/80 pt-2.5 font-mono text-xs font-semibold text-amber-800 tabular-nums">
                    {leak.estimatedImpact}
                  </p>
                </article>
              ))}
            </div>
          </div>

          {/* (c) Saran Penghematan Konkret */}
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Saran Penghematan Konkret Berbasis Data Anda
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
              {analysis.savingsTips.map((tip, idx) => (
                <article
                  key={`${tip.title}-${idx}`}
                  className="flex flex-col justify-between rounded-lg border border-emerald-200/80 bg-emerald-50/40 p-4"
                >
                  <div>
                    <p className="text-xs font-semibold text-emerald-700">
                      0{idx + 1}. Langkah Penghematan
                    </p>
                    <h4 className="mt-1 text-sm font-bold text-slate-900">{tip.title}</h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{tip.action}</p>
                  </div>
                  <p className="mt-3 border-t border-emerald-200/70 pt-2.5 font-mono text-xs font-semibold text-emerald-800 tabular-nums">
                    {tip.potentialSaving}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
