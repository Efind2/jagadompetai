export const CATEGORIES = [
  'Makan & Minum',
  'Transportasi',
  'Tagihan',
  'Belanja',
  'Hiburan',
  'Kesehatan',
  'Lainnya',
] as const;

export type Category = (typeof CATEGORIES)[number];

export type Classification = 'Kebutuhan' | 'Keinginan';

export type TransactionSource = 'text' | 'receipt' | 'demo';

export interface Transaction {
  id: string;
  name: string;
  amount: number;
  category: Category;
  classification: Classification;
  date: string; // YYYY-MM-DD
  source: TransactionSource;
  merchant?: string;
  itemSummary?: string;
  createdAt: string;
}

export type BudgetStatus = 'safe' | 'warning' | 'danger';

export interface CategorySummaryItem {
  category: Category;
  amount: number;
  percentage: number;
  count: number;
  color: string;
}

export interface ClassificationSummaryItem {
  name: Classification;
  amount: number;
  percentage: number;
  count: number;
  color: string;
}

export interface FinanceSummary {
  totalSpent: number;
  remainingBudget: number;
  usagePercent: number;
  budgetStatus: BudgetStatus;
  needsAmount: number;
  wantsAmount: number;
  needsPercent: number;
  wantsPercent: number;
  categoryBreakdown: CategorySummaryItem[];
  classificationBreakdown: ClassificationSummaryItem[];
}

export interface LeakPattern {
  title: string;
  pattern: string;
  estimatedImpact: string;
}

export interface SavingsTip {
  title: string;
  action: string;
  potentialSaving: string;
}

export interface LeakAnalysisResult {
  healthStatus: {
    level: 'Sehat' | 'Perlu Perhatian' | 'Waspada Bocor' | 'Kritis';
    headline: string;
    summary: string;
  };
  leaks: LeakPattern[];
  savingsTips: SavingsTip[];
  analyzedAt: string;
}
