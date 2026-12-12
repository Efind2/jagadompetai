import {
  CATEGORIES,
  type BudgetStatus,
  type Category,
  type CategorySummaryItem,
  type ClassificationSummaryItem,
  type FinanceSummary,
  type Transaction,
} from '../types/finance';

export const DEFAULT_MONTHLY_BUDGET = 3_000_000;

export const CATEGORY_COLORS: Record<Category, string> = {
  'Makan & Minum': '#059669', // emerald-600
  Transportasi: '#0F172A', // slate-900
  Tagihan: '#334155', // slate-700
  Belanja: '#0D9488', // teal-600
  Hiburan: '#D97706', // amber-600
  Kesehatan: '#0284C7', // sky-600
  Lainnya: '#64748B', // slate-500
};

export function formatIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const isNegative = safe < 0;
  const formatted = Math.abs(safe).toLocaleString('id-ID');
  return `${isNegative ? '-' : ''}Rp ${formatted}`;
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const date = new Date(year, month, day);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getRelativeIsoDate(daysAgo: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getBudgetStatus(usagePercent: number): BudgetStatus {
  if (usagePercent > 90) return 'danger';
  if (usagePercent > 75) return 'warning';
  return 'safe';
}

export function calculateSummary(
  transactions: Transaction[],
  monthlyBudget: number
): FinanceSummary {
  const safeBudget = monthlyBudget > 0 ? monthlyBudget : DEFAULT_MONTHLY_BUDGET;
  const totalSpent = transactions.reduce((sum, tx) => sum + Math.max(0, Math.round(tx.amount)), 0);
  const remainingBudget = safeBudget - totalSpent;
  const usagePercent = safeBudget > 0 ? (totalSpent / safeBudget) * 100 : 0;
  const budgetStatus = getBudgetStatus(usagePercent);

  let needsAmount = 0;
  let wantsAmount = 0;
  let needsCount = 0;
  let wantsCount = 0;

  const categoryTotals = new Map<Category, { amount: number; count: number }>();
  for (const category of CATEGORIES) {
    categoryTotals.set(category, { amount: 0, count: 0 });
  }

  for (const tx of transactions) {
    const amount = Math.max(0, Math.round(tx.amount));
    if (tx.classification === 'Kebutuhan') {
      needsAmount += amount;
      needsCount += 1;
    } else {
      wantsAmount += amount;
      wantsCount += 1;
    }

    const entry = categoryTotals.get(tx.category) ?? { amount: 0, count: 0 };
    entry.amount += amount;
    entry.count += 1;
    categoryTotals.set(tx.category, entry);
  }

  const needsPercent = totalSpent > 0 ? Math.round((needsAmount / totalSpent) * 100) : 0;
  const wantsPercent = totalSpent > 0 ? 100 - needsPercent : 0;

  const categoryBreakdown: CategorySummaryItem[] = CATEGORIES.map((category) => {
    const data = categoryTotals.get(category) ?? { amount: 0, count: 0 };
    return {
      category,
      amount: data.amount,
      count: data.count,
      percentage: totalSpent > 0 ? Math.round((data.amount / totalSpent) * 100) : 0,
      color: CATEGORY_COLORS[category],
    };
  })
    .filter((item) => item.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const classificationBreakdown: ClassificationSummaryItem[] = [
    {
      name: 'Kebutuhan',
      amount: needsAmount,
      percentage: needsPercent,
      count: needsCount,
      color: '#059669',
    },
    {
      name: 'Keinginan',
      amount: wantsAmount,
      percentage: wantsPercent,
      count: wantsCount,
      color: '#334155',
    },
  ];

  return {
    totalSpent,
    remainingBudget,
    usagePercent,
    budgetStatus,
    needsAmount,
    wantsAmount,
    needsPercent,
    wantsPercent,
    categoryBreakdown,
    classificationBreakdown,
  };
}

export function filterTransactions(
  transactions: Transaction[],
  categoryFilter: Category | 'Semua',
  searchQuery = ''
): Transaction[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  return transactions.filter((tx) => {
    const matchesCategory = categoryFilter === 'Semua' || tx.category === categoryFilter;
    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;
    return (
      tx.name.toLowerCase().includes(normalizedQuery) ||
      tx.category.toLowerCase().includes(normalizedQuery) ||
      tx.classification.toLowerCase().includes(normalizedQuery) ||
      (tx.itemSummary?.toLowerCase().includes(normalizedQuery) ?? false) ||
      (tx.merchant?.toLowerCase().includes(normalizedQuery) ?? false)
    );
  });
}

export function sanitizeBudgetInput(rawValue: string): number | null {
  const digitsOnly = rawValue.replace(/[^\d]/g, '');
  if (!digitsOnly) return null;
  const parsed = Number.parseInt(digitsOnly, 10);
  if (!Number.isFinite(parsed) || parsed < 50_000 || parsed > 1_000_000_000) {
    return null;
  }
  return parsed;
}

function escapeCsvCell(value: string | number): string {
  const text = String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function generateCsvContent(transactions: Transaction[]): string {
  const headers = [
    'Tanggal',
    'Nama Transaksi',
    'Kategori',
    'Klasifikasi',
    'Nominal (IDR)',
    'Sumber Input',
    'Ringkasan Item',
  ];

  const rows = transactions.map((tx) => [
    escapeCsvCell(tx.date),
    escapeCsvCell(tx.name),
    escapeCsvCell(tx.category),
    escapeCsvCell(tx.classification),
    escapeCsvCell(Math.round(tx.amount)),
    escapeCsvCell(
      tx.source === 'receipt' ? 'Scan Struk / QRIS' : tx.source === 'text' ? 'Ketik Santai' : 'Data Demo'
    ),
    escapeCsvCell(tx.itemSummary ?? ''),
  ]);

  const csvBody = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  return `\uFEFF${csvBody}`;
}

export function createDemoTransactions(): Transaction[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'demo-1',
      name: 'Es Kopi Susu Gula Aren — Kopi Kenangan',
      amount: 24000,
      category: 'Makan & Minum',
      classification: 'Keinginan',
      date: getRelativeIsoDate(0),
      source: 'demo',
      merchant: 'Kopi Kenangan',
      itemSummary: '1x Kopi Kenangan Mantan Regular (QRIS)',
      createdAt: nowIso,
    },
    {
      id: 'demo-2',
      name: 'Makan Siang Nasi Padang + Es Teh',
      amount: 34000,
      category: 'Makan & Minum',
      classification: 'Kebutuhan',
      date: getRelativeIsoDate(0),
      source: 'demo',
      itemSummary: 'Nasi rendang, sayur nangka, es teh tawar',
      createdAt: nowIso,
    },
    {
      id: 'demo-3',
      name: 'GoRide Berangkat & Pulang Kantor',
      amount: 38000,
      category: 'Transportasi',
      classification: 'Kebutuhan',
      date: getRelativeIsoDate(1),
      source: 'demo',
      itemSummary: '2x perjalanan harian + parkir stasiun',
      createdAt: nowIso,
    },
    {
      id: 'demo-4',
      name: 'Jajan Boba Brown Sugar & Croffle Sore',
      amount: 62000,
      category: 'Makan & Minum',
      classification: 'Keinginan',
      date: getRelativeIsoDate(1),
      source: 'demo',
      itemSummary: 'Camilan sore bersama rekan kerja (QRIS)',
      createdAt: nowIso,
    },
    {
      id: 'demo-5',
      name: 'Token Listrik & Paket Internet Bulanan',
      amount: 275000,
      category: 'Tagihan',
      classification: 'Kebutuhan',
      date: getRelativeIsoDate(2),
      source: 'demo',
      itemSummary: 'Token PLN Rp 150.000 + Paket Data Rp 125.000',
      createdAt: nowIso,
    },
    {
      id: 'demo-6',
      name: 'Checkout Flash Sale Kaos & Totebag',
      amount: 185000,
      category: 'Belanja',
      classification: 'Keinginan',
      date: getRelativeIsoDate(3),
      source: 'demo',
      itemSummary: 'Belanja e-commerce promo tengah malam',
      createdAt: nowIso,
    },
    {
      id: 'demo-7',
      name: 'Nonton Bioskop XXI + Popcorn Caramel',
      amount: 115000,
      category: 'Hiburan',
      classification: 'Keinginan',
      date: getRelativeIsoDate(4),
      source: 'demo',
      itemSummary: 'Tiket akhir pekan + snack bioskop',
      createdAt: nowIso,
    },
    {
      id: 'demo-8',
      name: 'Vitamin C & Obat Flu — Apotek K-24',
      amount: 67000,
      category: 'Kesehatan',
      classification: 'Kebutuhan',
      date: getRelativeIsoDate(5),
      source: 'demo',
      merchant: 'Apotek K-24',
      itemSummary: 'Suplemen harian dan obat pereda flu',
      createdAt: nowIso,
    },
  ];
}
