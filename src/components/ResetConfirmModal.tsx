import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';

interface ResetConfirmModalProps {
  isOpen: boolean;
  transactionCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ResetConfirmModal({
  isOpen,
  transactionCount,
  onCancel,
  onConfirm,
}: ResetConfirmModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
      aria-describedby="reset-modal-desc"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600"
            aria-hidden="true"
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 id="reset-modal-title" className="text-base font-bold text-slate-900">
              Reset Semua Data Keuangan?
            </h3>
            <p id="reset-modal-desc" className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Tindakan ini akan menghapus seluruh {transactionCount} riwayat transaksi, hasil
              analisis AI tersimpan, dan mengembalikan target anggaran ke Rp 3.000.000.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex h-10 items-center rounded-lg bg-red-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-red-700"
          >
            Ya, Reset Data
          </button>
        </div>
      </div>
    </div>
  );
}
