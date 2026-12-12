import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const VALID_CATEGORIES = [
  'Makan & Minum',
  'Transportasi',
  'Tagihan',
  'Belanja',
  'Hiburan',
  'Kesehatan',
  'Lainnya',
] as const;

const VALID_CLASSIFICATIONS = ['Kebutuhan', 'Keinginan'] as const;

const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const status = (error as { status?: number })?.status;
      const isRetryable = status === 429 || (typeof status === 'number' && status >= 500);
      if (!isRetryable || attempt === maxRetries) {
        throw error;
      }
      const delayMs = 600 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function normalizeCategory(value: unknown): (typeof VALID_CATEGORIES)[number] {
  if (typeof value === 'string') {
    const match = VALID_CATEGORIES.find(
      (category) => category.toLowerCase() === value.trim().toLowerCase()
    );
    if (match) return match;
  }
  return 'Lainnya';
}

function normalizeClassification(value: unknown): (typeof VALID_CLASSIFICATIONS)[number] {
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase();
    if (lower === 'kebutuhan') return 'Kebutuhan';
    if (lower === 'keinginan') return 'Keinginan';
  }
  return 'Keinginan';
}

function normalizeDate(value: unknown, fallbackDate: string): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return value.trim();
  }
  return fallbackDate;
}

function formatApiError(error: unknown, fallbackMessage: string): { status: number; message: string } {
  if (error instanceof Error && error.message === 'GEMINI_API_KEY_MISSING') {
    return {
      status: 503,
      message:
        'Kunci API Gemini belum dikonfigurasi pada server. Silakan periksa pengaturan Secrets terlebih dahulu.',
    };
  }
  const errObj = error as { status?: number; message?: string };
  const status = typeof errObj?.status === 'number' ? errObj.status : 500;

  if (status === 400 || status === 403) {
    return {
      status,
      message:
        'Akses Gemini API ditolak atau kunci API tidak valid. Periksa kunci API di panel Settings > Secrets.',
    };
  }
  if (status === 429) {
    return {
      status: 429,
      message:
        'Batas permintaan AI sedang penuh. Tunggu beberapa saat lalu coba lagi.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: fallbackMessage,
  };
}

const app = express();
app.use(express.json({ limit: '15mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/expenses/parse-text', async (req: Request, res: Response) => {
  try {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const todayDate =
      typeof req.body?.todayDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.todayDate)
        ? req.body.todayDate
        : new Date().toISOString().slice(0, 10);

    if (!rawText) {
      res.status(400).json({
        error: 'Tuliskan minimal satu pengeluaran terlebih dahulu, misalnya "es kopi 22rb, parkir 2000".',
      });
      return;
    }

    if (rawText.length > 1500) {
      res.status(400).json({
        error: 'Teks terlalu panjang. Mohon ringkas di bawah 1.500 karakter.',
      });
      return;
    }

    const ai = getGeminiClient();

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Tanggal hari ini: ${todayDate}\nCatatan pengeluaran pengguna: "${rawText}"`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Kamu adalah asisten pencatat keuangan harian Indonesia untuk aplikasi JagaDompet AI. ' +
            'Pecah kalimat santai pengguna menjadi daftar transaksi terpisah dalam mata uang Rupiah (IDR integer tanpa titik/koma, contoh: "22rb" -> 22000, "35k" -> 35000, "1.5jt" -> 1500000). ' +
            'Kategori WAJIB salah satu dari: "Makan & Minum", "Transportasi", "Tagihan", "Belanja", "Hiburan", "Kesehatan", "Lainnya". ' +
            'Klasifikasi WAJIB "Kebutuhan" (pengeluaran esensial seperti makan pokok, transport kerja, parkir, listrik/internet/tagihan, obat) atau "Keinginan" (pengeluaran gaya hidup/tersier seperti kopi kekinian, boba, jajan snack, bioskop, belanja impulsif). ' +
            'Jika pengguna menyebut "kemarin", kurangi 1 hari dari tanggal hari ini; jika tidak disebut, gunakan tanggal hari ini. ' +
            'Jika teks sama sekali tidak mengandung informasi pengeluaran atau nominal yang jelas, kembalikan array transactions kosong dan berikan pesan errorReason yang ramah dalam Bahasa Indonesia.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              errorReason: {
                type: Type.STRING,
                description:
                  'Isi hanya jika teks tidak memuat transaksi yang bisa diproses, selain itu string kosong.',
              },
              transactions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: {
                      type: Type.STRING,
                      description: 'Nama transaksi yang singkat, rapi, dan jelas dalam Bahasa Indonesia.',
                    },
                    amount: {
                      type: Type.INTEGER,
                      description: 'Nominal pengeluaran dalam angka bulat IDR positif.',
                    },
                    category: {
                      type: Type.STRING,
                      enum: [...VALID_CATEGORIES],
                    },
                    classification: {
                      type: Type.STRING,
                      enum: [...VALID_CLASSIFICATIONS],
                    },
                    date: {
                      type: Type.STRING,
                      description: 'Tanggal transaksi format YYYY-MM-DD.',
                    },
                  },
                  required: ['name', 'amount', 'category', 'classification', 'date'],
                },
              },
            },
            required: ['transactions'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      errorReason?: string;
      transactions?: Array<{
        name?: string;
        amount?: number;
        category?: string;
        classification?: string;
        date?: string;
      }>;
    };

    const cleaned = (parsed.transactions ?? [])
      .map((item) => ({
        name: typeof item.name === 'string' ? item.name.trim() : '',
        amount: Math.round(Number(item.amount) || 0),
        category: normalizeCategory(item.category),
        classification: normalizeClassification(item.classification),
        date: normalizeDate(item.date, todayDate),
      }))
      .filter((item) => item.name.length > 0 && item.amount > 0);

    if (cleaned.length === 0) {
      res.status(422).json({
        error:
          parsed.errorReason?.trim() ||
          'Kami tidak menemukan nominal pengeluaran yang jelas dari teks tersebut. Coba tulis seperti: "es kopi 22rb, parkir 2000, makan siang 35rb".',
      });
      return;
    }

    res.json({ transactions: cleaned });
  } catch (error) {
    console.error('Error parsing text expense:', error);
    const { status, message } = formatApiError(
      error,
      'Gagal memproses teks pengeluaran dengan AI. Silakan coba lagi sebentar lagi.'
    );
    res.status(status).json({ error: message });
  }
});

app.post('/api/expenses/scan-receipt', async (req: Request, res: Response) => {
  try {
    const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : '';
    const todayDate =
      typeof req.body?.todayDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.todayDate)
        ? req.body.todayDate
        : new Date().toISOString().slice(0, 10);

    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!imageBase64 || !allowedMimes.includes(mimeType)) {
      res.status(400).json({
        error: 'Format gambar tidak didukung. Mohon unggah foto struk atau screenshot QRIS berformat JPG atau PNG.',
      });
      return;
    }

    const ai = getGeminiClient();

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: imageBase64,
              },
            },
            {
              text:
                `Tanggal hari ini sebagai referensi jika tanggal tidak terbaca di struk: ${todayDate}. ` +
                'Ekstrak informasi transaksi dari foto struk belanja atau screenshot bukti pembayaran QRIS/e-wallet/m-banking ini.',
            },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Kamu adalah sistem OCR & klasifikasi keuangan untuk JagaDompet AI. ' +
            'Analisis gambar struk belanja atau screenshot bukti transfer/QRIS (GoPay, OVO, DANA, ShopeePay, BCA, Mandiri, Livin, BRImo, dll). ' +
            'Jika gambar buram, terpotong parah, tidak memuat total pembayaran, atau bukan struk/bukti pembayaran, set readable=false dan tuliskan errorReason yang ramah dalam Bahasa Indonesia agar pengguna bisa memfoto ulang. ' +
            'Jika terbaca dengan jelas, set readable=true dan ekstrak: merchant (nama toko/penerima), date (format YYYY-MM-DD, gunakan tanggal hari ini jika tidak tertera), itemSummary (ringkasan singkat item yang dibeli atau jenis pembayaran), totalAmount (angka integer IDR total yang dibayar), category (wajib salah satu: "Makan & Minum", "Transportasi", "Tagihan", "Belanja", "Hiburan", "Kesehatan", "Lainnya"), dan classification ("Kebutuhan" atau "Keinginan").',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              readable: {
                type: Type.BOOLEAN,
                description: 'True jika struk/bukti bayar terbaca jelas dan memiliki nominal total.',
              },
              errorReason: {
                type: Type.STRING,
                description: 'Penjelasan ramah dalam Bahasa Indonesia jika gambar buram atau gagal dibaca.',
              },
              merchant: {
                type: Type.STRING,
                description: 'Nama toko, restoran, atau merchant QRIS.',
              },
              date: {
                type: Type.STRING,
                description: 'Tanggal transaksi dalam format YYYY-MM-DD.',
              },
              itemSummary: {
                type: Type.STRING,
                description: 'Ringkasan item yang dibeli (misalnya: "2x Es Kopi Susu, 1x Croissant").',
              },
              totalAmount: {
                type: Type.INTEGER,
                description: 'Total harga akhir yang dibayar dalam angka bulat IDR.',
              },
              category: {
                type: Type.STRING,
                enum: [...VALID_CATEGORIES],
              },
              classification: {
                type: Type.STRING,
                enum: [...VALID_CLASSIFICATIONS],
              },
            },
            required: ['readable'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      readable?: boolean;
      errorReason?: string;
      merchant?: string;
      date?: string;
      itemSummary?: string;
      totalAmount?: number;
      category?: string;
      classification?: string;
    };

    const amount = Math.round(Number(parsed.totalAmount) || 0);
    if (!parsed.readable || amount <= 0) {
      res.status(422).json({
        error:
          parsed.errorReason?.trim() ||
          'Foto struk terlihat buram atau nominal total tidak terbaca dengan jelas. Coba unggah foto yang lebih terang dan fokus.',
      });
      return;
    }

    const merchant = parsed.merchant?.trim() || 'Transaksi Struk / QRIS';
    const itemSummary = parsed.itemSummary?.trim() || 'Pembayaran tercatat dari struk';

    res.json({
      transaction: {
        name: merchant,
        merchant,
        itemSummary,
        amount,
        category: normalizeCategory(parsed.category),
        classification: normalizeClassification(parsed.classification),
        date: normalizeDate(parsed.date, todayDate),
      },
    });
  } catch (error) {
    console.error('Error scanning receipt:', error);
    const { status, message } = formatApiError(
      error,
      'Gagal membaca foto struk saat ini. Pastikan gambar jelas dan coba lagi.'
    );
    res.status(status).json({ error: message });
  }
});

app.post('/api/insights/analyze', async (req: Request, res: Response) => {
  try {
    const transactions = Array.isArray(req.body?.transactions) ? req.body.transactions : [];
    const monthlyBudget = Number(req.body?.monthlyBudget) || 3000000;

    if (transactions.length === 0) {
      res.status(400).json({
        error: 'Belum ada transaksi untuk dianalisis. Catat minimal satu pengeluaran atau muat data demo.',
      });
      return;
    }

    const totalSpent = transactions.reduce(
      (sum: number, tx: { amount?: number }) => sum + (Number(tx.amount) || 0),
      0
    );
    const needsTotal = transactions
      .filter((tx: { classification?: string }) => tx.classification === 'Kebutuhan')
      .reduce((sum: number, tx: { amount?: number }) => sum + (Number(tx.amount) || 0), 0);
    const wantsTotal = totalSpent - needsTotal;

    const compactTx = transactions.slice(0, 60).map((tx: Record<string, unknown>) => ({
      nama: tx.name,
      nominal: tx.amount,
      kategori: tx.category,
      klasifikasi: tx.classification,
      tanggal: tx.date,
    }));

    const ai = getGeminiClient();

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: JSON.stringify(
          {
            targetAnggaranBulananIDR: monthlyBudget,
            totalPengeluaranIDR: totalSpent,
            persentaseTerpakai: Math.round((totalSpent / monthlyBudget) * 100),
            totalKebutuhanIDR: needsTotal,
            totalKeinginanIDR: wantsTotal,
            jumlahTransaksi: transactions.length,
            daftarTransaksi: compactTx,
          },
          null,
          2
        ),
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Kamu adalah penasihat keuangan personal untuk anak muda dan pekerja Indonesia di JagaDompet AI. ' +
            'Analisis daftar transaksi nyata pengguna secara tajam, empatik, dan berbasis angka Rupiah nyata dari data yang diberikan (jangan mengarang transaksi yang tidak ada). ' +
            'Berikan output JSON terstruktur berisi: ' +
            '(1) healthStatus: status kesehatan pengeluaran (level wajib salah satu dari "Sehat", "Perlu Perhatian", "Waspada Bocor", "Kritis"; headline singkat; summary 2 kalimat berbasis rasio anggaran & Kebutuhan vs Keinginan), ' +
            '(2) leaks: 2 hingga 3 pola "kebocoran halus" yang benar-benar terlihat dari data transaksi pengguna (contoh: jajan kopi/boba kecil yang menumpuk, belanja impulsif, hiburan berlebih), sertakan angka nominal nyata dalam IDR, ' +
            '(3) savingsTips: tepat 2 saran penghematan konkret dan realistis berbasis angka nyata pengguna beserta estimasi penghematan bulanan dalam IDR.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              healthStatus: {
                type: Type.OBJECT,
                properties: {
                  level: {
                    type: Type.STRING,
                    enum: ['Sehat', 'Perlu Perhatian', 'Waspada Bocor', 'Kritis'],
                  },
                  headline: {
                    type: Type.STRING,
                    description: 'Judul singkat kondisi keuangan pengguna.',
                  },
                  summary: {
                    type: Type.STRING,
                    description: 'Ringkasan 1-2 kalimat yang mengutip angka nyata pengguna.',
                  },
                },
                required: ['level', 'headline', 'summary'],
              },
              leaks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: {
                      type: Type.STRING,
                      description: 'Nama pola kebocoran halus.',
                    },
                    pattern: {
                      type: Type.STRING,
                      description: 'Penjelasan pola berdasarkan transaksi nyata pengguna.',
                    },
                    estimatedImpact: {
                      type: Type.STRING,
                      description: 'Dampak angka nyata dalam format Rupiah, misal "Rp 82.000 tercatat".',
                    },
                  },
                  required: ['title', 'pattern', 'estimatedImpact'],
                },
              },
              savingsTips: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: {
                      type: Type.STRING,
                      description: 'Judul langkah penghematan konkret.',
                    },
                    action: {
                      type: Type.STRING,
                      description: 'Langkah spesifik yang langsung bisa dilakukan minggu ini.',
                    },
                    potentialSaving: {
                      type: Type.STRING,
                      description: 'Estimasi penghematan konkret dalam Rupiah, misal "Hemat ~Rp 180.000/bulan".',
                    },
                  },
                  required: ['title', 'action', 'potentialSaving'],
                },
              },
            },
            required: ['healthStatus', 'leaks', 'savingsTips'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      healthStatus?: { level: string; headline: string; summary: string };
      leaks?: Array<{ title: string; pattern: string; estimatedImpact: string }>;
      savingsTips?: Array<{ title: string; action: string; potentialSaving: string }>;
    };

    if (!parsed.healthStatus || !Array.isArray(parsed.leaks) || !Array.isArray(parsed.savingsTips)) {
      res.status(502).json({
        error: 'Format hasil analisis AI tidak lengkap. Silakan coba tekan tombol analisis sekali lagi.',
      });
      return;
    }

    res.json({
      analysis: {
        healthStatus: parsed.healthStatus,
        leaks: parsed.leaks.slice(0, 3),
        savingsTips: parsed.savingsTips.slice(0, 2),
        analyzedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error analyzing leaks:', error);
    const { status, message } = formatApiError(
      error,
      'Gagal menganalisis kebocoran keuangan saat ini. Silakan coba beberapa saat lagi.'
    );
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const distDir = path.resolve(process.cwd(), 'dist');
  const isProduction =
    process.env.NODE_ENV === 'production' ||
    (process.env.npm_lifecycle_event === 'start' && fs.existsSync(path.join(distDir, 'index.html')));

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`JagaDompet AI server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
