import { Plus, ShieldCheck } from 'lucide-react';

interface HeaderProps {
  onFocusQuickInput: () => void;
}

export function Header({ onFocusQuickInput }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#ringkasan"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 rounded-md"
        >
          <span
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white"
            aria-hidden="true"
          >
            <ShieldCheck className="h-4.5 w-4.5" strokeWidth={2.2} />
          </span>
          <span className="text-base font-bold tracking-tight">JagaDompet AI</span>
        </a>

        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex"
        >
          <a
            href="#ringkasan"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
          >
            Ringkasan
          </a>
          <a
            href="#grafik"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
          >
            Visualisasi
          </a>
          <a
            href="#analisis-ai"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
          >
            Detektor AI
          </a>
          <a
            href="#riwayat"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
          >
            Riwayat
          </a>
        </nav>

        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={onFocusQuickInput}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Catat Cepat</span>
          </button>
        </div>
      </div>
    </header>
  );
}
