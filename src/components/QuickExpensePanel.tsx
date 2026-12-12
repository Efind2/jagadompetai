import { useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ImagePlus,
  Loader2,
  MessageSquareText,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { Transaction } from '../types/finance';
import { formatIDR } from '../utils/finance';
import {
  parseNaturalLanguageExpense,
  prepareImageForUpload,
  scanReceiptImage,
} from '../services/api';

type InputMode = 'text' | 'receipt';

interface QuickExpensePanelProps {
  textInputRef: React.RefObject<HTMLTextAreaElement | null>;
  onAddTransactions: (items: Transaction[]) => void;
}

const EXAMPLE_PROMPTS = [
  'Tadi beli es kopi 22rb, parkir 2000, sama makan siang 35rb',
  'Bayar WiFi kos 150rb, naik ojol ke kantor 19rb, jajan martabak 45rb',
];

export function QuickExpensePanel({
  textInputRef,
  onAddTransactions,
}: QuickExpensePanelProps) {
  const [mode, setMode] = useState<InputMode>('text');
  const [textValue, setTextValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recentAdded, setRecentAdded] = useState<Transaction[]>([]);

  // Receipt mode state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedImage, setSelectedImage] = useState<{
    fileName: string;
    base64: string;
    mimeType: string;
    previewUrl: string;
  } | null>(null);

  const handleModeSwitch = (nextMode: InputMode) => {
    setMode(nextMode);
    setErrorMsg(null);
  };

  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = textValue.trim();
    if (!trimmed) {
      setErrorMsg('Tuliskan pengeluaran terlebih dahulu, misalnya "es kopi 22rb, parkir 2000".');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    setRecentAdded([]);

    try {
      const parsedItems = await parseNaturalLanguageExpense(trimmed);
      const nowIso = new Date().toISOString();
      const newTransactions: Transaction[] = parsedItems.map((item, idx) => ({
        id: `tx-text-${Date.now()}-${idx}`,
        name: item.name,
        amount: item.amount,
        category: item.category,
        classification: item.classification,
        date: item.date,
        source: 'text',
        createdAt: nowIso,
      }));
      onAddTransactions(newTransactions);
      setRecentAdded(newTransactions);
      setTextValue('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal memproses catatan pengeluaran. Silakan coba lagi.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setRecentAdded([]);
    try {
      const prepared = await prepareImageForUpload(file);
      setSelectedImage({
        fileName: file.name,
        ...prepared,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'File gambar tidak dapat dibaca.');
    }
  };

  const handleScanReceipt = async () => {
    if (!selectedImage) {
      setErrorMsg('Pilih atau seret foto struk belanja / screenshot QRIS terlebih dahulu.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    setRecentAdded([]);

    try {
      const extracted = await scanReceiptImage(selectedImage.base64, selectedImage.mimeType);
      const newTx: Transaction = {
        id: `tx-receipt-${Date.now()}`,
        name: extracted.name,
        amount: extracted.amount,
        category: extracted.category,
        classification: extracted.classification,
        date: extracted.date,
        source: 'receipt',
        merchant: extracted.merchant,
        itemSummary: extracted.itemSummary,
        createdAt: new Date().toISOString(),
      };
      onAddTransactions([newTx]);
      setRecentAdded([newTx]);
      setSelectedImage(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Struk terlihat buram atau gagal dibaca. Coba unggah foto yang lebih jelas.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section
      id="catat-cepat"
      aria-labelledby="quick-input-heading"
      className="scroll-mt-20 flex h-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="quick-input-heading"
              className="text-base font-bold tracking-tight text-slate-900"
            >
              Catat Pengeluaran Super Cepat
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              AI otomatis memecah item, kategori, dan label Kebutuhan/Keinginan.
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Pilih mode input pengeluaran"
          className="mt-4 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1"
        >
          <button
            type="button"
            role="tab"
            id="tab-ketik-santai"
            aria-selected={mode === 'text'}
            aria-controls="panel-ketik-santai"
            onClick={() => handleModeSwitch('text')}
            className={`flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors ${
              mode === 'text'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageSquareText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Ketik Santai</span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-scan-struk"
            aria-selected={mode === 'receipt'}
            aria-controls="panel-scan-struk"
            onClick={() => handleModeSwitch('receipt')}
            className={`flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors ${
              mode === 'receipt'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Camera className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Scan Struk / QRIS</span>
          </button>
        </div>

        {mode === 'text' ? (
          <form
            id="panel-ketik-santai"
            role="tabpanel"
            aria-labelledby="tab-ketik-santai"
            onSubmit={handleTextSubmit}
            className="mt-4 space-y-3"
          >
            <div>
              <label htmlFor="natural-expense-input" className="sr-only">
                Ketik pengeluaran harian dengan bahasa santai
              </label>
              <textarea
                ref={textInputRef}
                id="natural-expense-input"
                rows={3}
                value={textValue}
                onChange={(e) => {
                  setTextValue(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                disabled={isLoading}
                placeholder='Contoh: "tadi beli es kopi 22rb, parkir 2000, sama makan siang 35rb"'
                className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 disabled:bg-slate-50"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500">Coba contoh:</span>
              {EXAMPLE_PROMPTS.map((example, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setTextValue(example);
                    setErrorMsg(null);
                    textInputRef.current?.focus();
                  }}
                  className="max-w-full truncate text-left font-medium text-emerald-700 underline decoration-emerald-300 underline-offset-2 transition-colors hover:text-emerald-800"
                >
                  {idx === 0 ? 'Kopi + parkir + makan siang' : 'WiFi + ojol + martabak'}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>AI sedang memecah transaksi...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Ekstrak & Catat Otomatis</span>
                </>
              )}
            </button>
          </form>
        ) : (
          <div
            id="panel-scan-struk"
            role="tabpanel"
            aria-labelledby="tab-scan-struk"
            className="mt-4 space-y-3"
          >
            <input
              ref={fileInputRef}
              id="receipt-file-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
            />

            {!selectedImage ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  void handleFileSelected(e.dataTransfer.files?.[0]);
                }}
                className={`flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-6 text-center transition-colors ${
                  isDragging
                    ? 'border-emerald-600 bg-emerald-50/60'
                    : 'border-slate-300 bg-slate-50/70 hover:border-slate-400'
                }`}
              >
                <ImagePlus className="h-6 w-6 text-slate-400" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-slate-800">
                  Unggah foto struk atau screenshot QRIS
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Mendukung JPG atau PNG (GoPay, OVO, DANA, m-banking, struk kasir)
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-3 inline-flex h-9 items-center rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                >
                  Pilih Gambar dari Perangkat
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <img
                  src={selectedImage.previewUrl}
                  alt="Pratinjau foto struk yang akan dipindai"
                  className="h-16 w-16 shrink-0 rounded-md border border-slate-200 object-cover bg-white"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {selectedImage.fileName}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Siap diekstrak nama toko, tanggal, item, dan total harga
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Hapus gambar struk terpilih"
                  disabled={isLoading}
                  onClick={() => {
                    setSelectedImage(null);
                    setErrorMsg(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleScanReceipt}
              disabled={isLoading || !selectedImage}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>AI sedang membaca struk & nominal...</span>
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>Pindai Struk & Catat Otomatis</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <p className="leading-relaxed">{errorMsg}</p>
        </div>
      )}

      {recentAdded.length > 0 && !errorMsg && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-950"
        >
          <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>{recentAdded.length} transaksi berhasil dicatat otomatis</span>
          </div>
          <ul className="mt-1.5 space-y-1 text-slate-700">
            {recentAdded.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2">
                <span className="truncate">
                  {item.name} · {item.category} ({item.classification})
                </span>
                <span className="shrink-0 font-mono font-semibold text-slate-900 tabular-nums">
                  {formatIDR(item.amount)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
