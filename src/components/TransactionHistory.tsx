import { ReceiptText, Search, Trash2 } from 'lucide-react';
import { CATEGORIES, type Category, type Transaction } from '../types/finance';
import { formatIDR, formatShortDate } from '../utils/finance';

interface TransactionHistoryProps {
  transactions: Transaction[];
  filteredTransactions: Transaction[];
  selectedCategory: Category | 'Semua';
  searchQuery: string;
  onSelectCategory: (category: Category | 'Semua') => void;
  onSearchChange: (query: string) => void;
  onDeleteTransaction: (id: string) => void;
  onLoadDemo: () => void;
}

const FILTER_OPTIONS: Array<Category | 'Semua'> = ['Semua', ...CATEGORIES];

export function TransactionHistory({
  transactions,
  filteredTransactions,
  selectedCategory,
  searchQuery,
  onSelectCategory,
  onSearchChange,
  onDeleteTransaction,
  onLoadDemo,
}: TransactionHistoryProps) {
  const filteredTotal = filteredTransactions.reduce((sum, tx) => sum + tx.amount, 0);

  return (
    <section
      id="riwayat"
      aria-labelledby="riwayat-heading"
      className="scroll-mt-20 rounded-xl border border-slate-200 bg-white"
    >
      <div className="border-b border-slate-200 p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2
              id="riwayat-heading"
              className="text-base font-bold tracking-tight text-slate-900"
            >
              Riwayat Transaksi
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              Menampilkan {filteredTransactions.length} dari {transactions.length} transaksi ·
              Subtotal {formatIDR(filteredTotal)}
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <label htmlFor="transaction-search" className="sr-only">
              Cari riwayat transaksi
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="transaction-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari nama transaksi atau item..."
              className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
        </div>

        {/* Interactive Category Filter Bar */}
        <div
          role="group"
          aria-label="Filter transaksi per kategori"
          className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {FILTER_OPTIONS.map((category) => {
            const isActive = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelectCategory(category)}
                className={`h-9 shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      {transactions.length === 0 ? (
        <div className="px-6 py-14 text-center">
          <ReceiptText className="mx-auto h-8 w-8 text-slate-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-800">
            Belum ada pengeluaran tercatat
          </p>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
            Mulai dengan mengetik pengeluaran di panel Catat Cepat, unggah foto struk QRIS, atau
            muat data demo untuk mencoba seluruh fitur dashboard.
          </p>
          <button
            type="button"
            onClick={onLoadDemo}
            className="mt-4 inline-flex h-10 items-center rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            Muat 8 Data Demo
          </button>
        </div>
      ) : filteredTransactions.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-semibold text-slate-800">
            Tidak ada transaksi yang cocok dengan filter saat ini
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Coba ganti kategori filter atau hapus kata kunci pencarian.
          </p>
          <button
            type="button"
            onClick={() => {
              onSelectCategory('Semua');
              onSearchChange('');
            }}
            className="mt-4 inline-flex h-9 items-center rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            Tampilkan Semua Transaksi
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Ledger Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 pl-6 pr-4 font-semibold">Tanggal</th>
                  <th className="px-4 py-3 font-semibold">Transaksi</th>
                  <th className="px-4 py-3 font-semibold">Kategori & Klasifikasi</th>
                  <th className="px-4 py-3 text-right font-semibold">Nominal</th>
                  <th className="py-3 pl-4 pr-6 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredTransactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    <td className="whitespace-nowrap py-3.5 pl-6 pr-4 font-mono text-xs text-slate-500 tabular-nums">
                      {formatShortDate(tx.date)}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{tx.name}</p>
                      {tx.itemSummary && (
                        <p className="mt-0.5 text-xs text-slate-500">{tx.itemSummary}</p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs">
                      <span className="font-medium text-slate-700">{tx.category}</span>
                      <span className="mx-1.5 text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span
                        className={
                          tx.classification === 'Kebutuhan'
                            ? 'font-semibold text-emerald-700'
                            : 'font-semibold text-amber-700'
                        }
                      >
                        {tx.classification}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {formatIDR(tx.amount)}
                    </td>
                    <td className="whitespace-nowrap py-3.5 pl-4 pr-6 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteTransaction(tx.id)}
                        aria-label={`Hapus transaksi ${tx.name}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Responsive List */}
          <ul className="divide-y divide-slate-100 md:hidden">
            {filteredTransactions.map((tx) => (
              <li key={tx.id} className="flex items-start justify-between gap-3 px-4 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900">{tx.name}</p>
                  {tx.itemSummary && (
                    <p className="mt-0.5 text-xs text-slate-500">{tx.itemSummary}</p>
                  )}
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
                    <span className="font-mono tabular-nums">{formatShortDate(tx.date)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-700">{tx.category}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        tx.classification === 'Kebutuhan'
                          ? 'font-semibold text-emerald-700'
                          : 'font-semibold text-amber-700'
                      }
                    >
                      {tx.classification}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {formatIDR(tx.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteTransaction(tx.id)}
                    aria-label={`Hapus transaksi ${tx.name}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
