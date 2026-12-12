import type { Category, Classification, LeakAnalysisResult, Transaction } from '../types/finance';
import { getTodayIsoDate } from '../utils/finance';

export interface ParsedExpenseItem {
  name: string;
  amount: number;
  category: Category;
  classification: Classification;
  date: string;
  merchant?: string;
  itemSummary?: string;
}

export async function parseNaturalLanguageExpense(text: string): Promise<ParsedExpenseItem[]> {
  const response = await fetch('/api/expenses/parse-text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text,
      todayDate: getTodayIsoDate(),
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    transactions?: ParsedExpenseItem[];
    error?: string;
  };

  if (!response.ok) {
    throw new Error(data.error || 'Gagal memproses catatan pengeluaran. Silakan coba lagi.');
  }

  return data.transactions ?? [];
}

export async function scanReceiptImage(
  imageBase64: string,
  mimeType: string
): Promise<ParsedExpenseItem> {
  const response = await fetch('/api/expenses/scan-receipt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageBase64,
      mimeType,
      todayDate: getTodayIsoDate(),
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    transaction?: ParsedExpenseItem;
    error?: string;
  };

  if (!response.ok || !data.transaction) {
    throw new Error(
      data.error ||
        'Foto struk tidak dapat dibaca dengan jelas. Pastikan pencahayaan cukup dan nominal total terlihat.'
    );
  }

  return data.transaction;
}

export async function analyzeFinancialLeaks(
  transactions: Transaction[],
  monthlyBudget: number
): Promise<LeakAnalysisResult> {
  const response = await fetch('/api/insights/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      transactions,
      monthlyBudget,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    analysis?: LeakAnalysisResult;
    error?: string;
  };

  if (!response.ok || !data.analysis) {
    throw new Error(
      data.error || 'Gagal menjalankan analisis kebocoran keuangan. Silakan coba lagi.'
    );
  }

  return data.analysis;
}

export async function prepareImageForUpload(
  file: File
): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Format file harus JPG atau PNG. Silakan pilih foto struk atau screenshot QRIS.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Ukuran gambar terlalu besar (maksimal 12 MB).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  // Compress oversized images cleanly while keeping receipt text crisp (max 1600px)
  if (file.size > 1.5 * 1024 * 1024) {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('Gambar tidak valid.'));
        image.src = dataUrl;
      });
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressedUrl = canvas.toDataURL('image/jpeg', 0.86);
        const base64 = compressedUrl.split(',')[1] ?? '';
        return { base64, mimeType: 'image/jpeg', previewUrl: compressedUrl };
      }
    } catch {
      // Fall back to original file data URL
    }
  }

  const base64 = dataUrl.split(',')[1] ?? '';
  return { base64, mimeType: file.type, previewUrl: dataUrl };
}
