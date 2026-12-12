import { useEffect, useMemo, useRef, useState } from 'react';
import { Database, Download, RotateCcw } from 'lucide-react';
import { Header } from './components/Header';
import { BudgetOverview } from './components/BudgetOverview';
import { QuickExpensePanel } from './components/QuickExpensePanel';
import { SpendingCharts } from './components/SpendingCharts';
import { LeakDetectorPanel } from './components/LeakDetectorPanel';
import { TransactionHistory } from './components/TransactionHistory';
import { ResetConfirmModal } from './components/ResetConfirmModal';
import type { Category, LeakAnalysisResult, Transaction } from './types/finance';
import {
  DEFAULT_MONTHLY_BUDGET,
  calculateSummary,
  createDemoTransactions,
  filterTransactions,
  generateCsvContent,
  getTodayIsoDate,
} from './utils/finance';
import {
  clearAllStorage,
  loadLastInsight,
  loadMonthlyBudget,
  loadTransactions,
  saveLastInsight,
  saveMonthlyBudget,
  saveTransactions,
} from './utils/storage';
import { analyzeFinancialLeaks } from './services/api';

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => loadTransactions());
  const [monthlyBudget, setMonthlyBudget] = useState<number>(() => loadMonthlyBudget());
  const [selectedCategory, setSelectedCategory] = useState<Category | 'Semua'>('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  // AI Leak Detector state
  const [leakAnalysis, setLeakAnalysis] = useState<LeakAnalysisResult | null>(() =>
    loadLastInsight()
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Utility modal & status notice
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const quickInputRef = useRef<HTMLTextAreaElement | null>(null);

  // Sync to localStorage
  useEffect(() => {
    saveTransactions(transactions);
  }, [transactions]);

  useEffect(() => {
    saveMonthlyBudget(monthlyBudget);
  }, [monthlyBudget]);

  useEffect(() => {
    saveLastInsight(leakAnalysis);
  }, [leakAnalysis]);

  // Auto-dismiss transient action notice
  useEffect(() => {
    if (!actionNotice) return;
    const timer = window.setTimeout(() => setActionNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [actionNotice]);

  const summary = useMemo(
    () => calculateSummary(transactions, monthlyBudget),
    [transactions, monthlyBudget]
  );

  const filteredTransactions = useMemo(
    () => filterTransactions(transactions, selectedCategory, searchQuery),
    [transactions, selectedCategory, searchQuery]
  );

  const currentMonthLabel = useMemo(() => {
    return new Date().toLocaleDateString('id-ID', {
      month: 'long',
      year: 'numeric',
    });
  }, []);

  const handleFocusQuickInput = () => {
    const el = document.getElementById('catat-cepat');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => quickInputRef.current?.focus(), 200);
  };

  const handleAddTransactions = (newItems: Transaction[]) => {
    setTransactions((prev) => [...newItems, ...prev]);
    setAnalysisError(null);
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
  };

  const handleUpdateBudget = (newBudget: number) => {
    setMonthlyBudget(newBudget);
    setActionNotice('Target anggaran bulanan berhasil diperbarui.');
  };

  const handleLoadDemo = () => {
    const demoData = createDemoTransactions();
    setTransactions(demoData);
    setSelectedCategory('Semua');
    setSearchQuery('');
    setLeakAnalysis(null);
    setAnalysisError(null);
    setActionNotice('8 transaksi demo harian berhasil dimuat.');
  };

  const handleExportCsv = () => {
    if (transactions.length === 0) return;
    const csvContent = generateCsvContent(transactions);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jagadompet-pengeluaran-${getTodayIsoDate()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setActionNotice(`Berhasil mengekspor ${transactions.length} transaksi ke file CSV.`);
  };

  const handleConfirmReset = () => {
    clearAllStorage();
    setTransactions([]);
    setMonthlyBudget(DEFAULT_MONTHLY_BUDGET);
    setSelectedCategory('Semua');
    setSearchQuery('');
    setLeakAnalysis(null);
    setAnalysisError(null);
    setIsResetModalOpen(false);
    setActionNotice('Seluruh data transaksi dan target anggaran telah direset.');
  };

  const handleRunLeakAnalysis = async () => {
    if (transactions.length === 0) return;
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const result = await analyzeFinancialLeaks(transactions, monthlyBudget);
      setLeakAnalysis(result);
    } catch (err) {
      setAnalysisError(
        err instanceof Error
          ? err.message
          : 'Gagal menganalisis kebocoran keuangan. Silakan coba lagi.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header onFocusQuickInput={handleFocusQuickInput} />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Workspace Toolbar */}
        <div
          id="ringkasan"
          className="scroll-mt-20 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end"
        >
          <div>
            <p className="text-xs font-semibold text-emerald-700">
              Ringkasan Keuangan · {currentMonthLabel}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
              Kendalikan Pengeluaran Harian Tanpa Ribet
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleLoadDemo}
              className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <Database className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              <span>Muat Data Demo</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={transactions.length === 0}
              className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <Download className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
              <span>Ekspor CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setIsResetModalOpen(true)}
              disabled={transactions.length === 0 && monthlyBudget === DEFAULT_MONTHLY_BUDGET}
              className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-red-700 transition-colors hover:border-red-200 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Data</span>
            </button>
          </div>
        </div>

        {actionNotice && (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900"
          >
            {actionNotice}
          </div>
        )}

        {/* Primary Grid: Real-Time Budget Overview + 2-Mode Quick AI Input */}
        <div className="mt-6 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <BudgetOverview
              monthlyBudget={monthlyBudget}
              transactionCount={transactions.length}
              summary={summary}
              onUpdateBudget={handleUpdateBudget}
            />
          </div>
          <div className="lg:col-span-5">
            <QuickExpensePanel
              textInputRef={quickInputRef}
              onAddTransactions={handleAddTransactions}
            />
          </div>
        </div>

        {/* Interactive Charts Section */}
        <div className="mt-6">
          <SpendingCharts summary={summary} onLoadDemo={handleLoadDemo} />
        </div>

        {/* AI Smart Insight: Financial Leak Detector */}
        <div className="mt-6">
          <LeakDetectorPanel
            transactionCount={transactions.length}
            analysis={leakAnalysis}
            isLoading={isAnalyzing}
            error={analysisError}
            onRunAnalysis={handleRunLeakAnalysis}
          />
        </div>

        {/* Filterable Transaction Ledger */}
        <div className="mt-6">
          <TransactionHistory
            transactions={transactions}
            filteredTransactions={filteredTransactions}
            selectedCategory={selectedCategory}
            searchQuery={searchQuery}
            onSelectCategory={setSelectedCategory}
            onSearchChange={setSearchQuery}
            onDeleteTransaction={handleDeleteTransaction}
            onLoadDemo={handleLoadDemo}
          />
        </div>
      </main>

      <footer className="mt-10 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>JagaDompet AI — Pencatatan pengeluaran harian lokal tersimpan aman di browser Anda.</p>
          <p className="font-mono tabular-nums">Mata uang: Rupiah (IDR)</p>
        </div>
      </footer>

      <ResetConfirmModal
        isOpen={isResetModalOpen}
        transactionCount={transactions.length}
        onCancel={() => setIsResetModalOpen(false)}
        onConfirm={handleConfirmReset}
      />
    </div>
  );
}
