import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, PieChart as PieChartIcon } from 'lucide-react';
import type { FinanceSummary } from '../types/finance';
import { formatIDR } from '../utils/finance';

interface SpendingChartsProps {
  summary: FinanceSummary;
  onLoadDemo: () => void;
}

function formatCompactAxis(value: number): string {
  if (value >= 1_000_000) {
    const jt = value / 1_000_000;
    return `Rp\u00A0${jt % 1 === 0 ? jt : jt.toFixed(1).replace('.', ',')}jt`;
  }
  if (value >= 1_000) {
    return `Rp\u00A0${Math.round(value / 1_000)}rb`;
  }
  return `Rp\u00A0${value}`;
}

interface CustomTooltipPayload {
  name?: string;
  value?: number;
  payload?: {
    category?: string;
    name?: string;
    percentage?: number;
    count?: number;
  };
}

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: CustomTooltipPayload[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0];
  const label = entry.payload?.category || entry.payload?.name || entry.name || '';
  const amount = Number(entry.value ?? 0);
  const pct = entry.payload?.percentage;
  const count = entry.payload?.count;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-md">
      <p className="font-semibold text-slate-900">{label}</p>
      <p className="mt-1 font-mono text-sm font-semibold text-emerald-700 tabular-nums">
        {formatIDR(amount)}
      </p>
      {(typeof pct === 'number' || typeof count === 'number') && (
        <p className="mt-0.5 text-slate-500 tabular-nums">
          {typeof pct === 'number' ? `${pct}% dari total` : ''}
          {typeof pct === 'number' && typeof count === 'number' ? ' · ' : ''}
          {typeof count === 'number' ? `${count} transaksi` : ''}
        </p>
      )}
    </div>
  );
}

export function SpendingCharts({ summary, onLoadDemo }: SpendingChartsProps) {
  const hasData = summary.totalSpent > 0;

  return (
    <section
      id="grafik"
      aria-label="Visualisasi grafik pengeluaran"
      className="scroll-mt-20 grid grid-cols-1 gap-6 lg:grid-cols-2"
    >
      {/* Donut Chart: Distribusi per Kategori */}
      <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              Distribusi per Kategori
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Proporsi pengeluaran berdasarkan 7 kategori harian
            </p>
          </div>
          <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
            {summary.categoryBreakdown.length} kategori aktif
          </span>
        </div>

        {!hasData ? (
          <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-6 py-12 text-center">
            <PieChartIcon className="h-7 w-7 text-slate-300" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-slate-800">
              Belum ada distribusi kategori
            </p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
              Catat pengeluaran pertama Anda atau muat data demo untuk melihat grafik proporsi per
              kategori secara otomatis.
            </p>
            <button
              type="button"
              onClick={onLoadDemo}
              className="mt-4 inline-flex h-9 items-center rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
            >
              Muat 8 Transaksi Demo
            </button>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
            <div className="h-60 sm:col-span-6" data-testid="category-donut-chart">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={summary.categoryBreakdown}
                    dataKey="amount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={2}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                  >
                    {summary.categoryBreakdown.map((item) => (
                      <Cell key={item.category} fill={item.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2.5 sm:col-span-6">
              {summary.categoryBreakdown.map((item) => (
                <div
                  key={item.category}
                  className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2 last:border-b-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-xs"
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                    <span className="truncate text-xs font-medium text-slate-700">
                      {item.category}
                    </span>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {formatIDR(item.amount)}
                    </span>
                    <span className="ml-2 font-mono text-xs text-slate-500 tabular-nums">
                      {item.percentage}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bar Chart: Perbandingan Kebutuhan vs. Keinginan */}
      <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              Kebutuhan vs. Keinginan
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Perbandingan pengeluaran esensial dan gaya hidup (IDR)
            </p>
          </div>
          {hasData && (
            <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
              {summary.needsPercent}% : {summary.wantsPercent}%
            </span>
          )}
        </div>

        {!hasData ? (
          <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-6 py-12 text-center">
            <BarChart3 className="h-7 w-7 text-slate-300" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-slate-800">
              Belum ada perbandingan klasifikasi
            </p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
              Setiap transaksi yang dicatat akan otomatis diklasifikasikan sebagai Kebutuhan atau
              Keinginan oleh AI.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-5 h-52" data-testid="needs-wants-bar-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={summary.classificationBreakdown}
                  margin={{ top: 8, right: 16, left: 4, bottom: 4 }}
                  barSize={56}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#334155', fontSize: 12, fontWeight: 600 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={84}
                    tickFormatter={formatCompactAxis}
                    tick={{ fill: '#64748B', fontSize: 11 }}
                  />
                  <Tooltip
                    cursor={{ fill: '#F8FAFC' }}
                    content={<ChartTooltip />}
                  />
                  <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                    {summary.classificationBreakdown.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 grid grid-cols-2 divide-x divide-slate-100 border-t border-slate-100 pt-4">
              {summary.classificationBreakdown.map((item) => (
                <div key={item.name} className="first:pr-4 last:pl-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span
                      className="h-2.5 w-2.5 rounded-xs"
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                    <span>{item.name}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{item.count}x</span>
                  </div>
                  <p className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {formatIDR(item.amount)}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      ({item.percentage}%)
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
