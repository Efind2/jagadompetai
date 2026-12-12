import { CATEGORIES, type Category, type LeakAnalysisResult, type Transaction } from '../types/finance';
import { DEFAULT_MONTHLY_BUDGET } from './finance';

const TRANSACTIONS_KEY = 'jagadompet_transactions_v1';
const BUDGET_KEY = 'jagadompet_monthly_budget_v1';
const INSIGHT_KEY = 'jagadompet_last_insight_v1';

const VALID_CATEGORY_SET = new Set<string>(CATEGORIES);

export function loadTransactions(): Transaction[] {
  try {
    const raw = window.localStorage.getItem(TRANSACTIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Transaction => {
        return (
          item &&
          typeof item === 'object' &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          typeof item.amount === 'number' &&
          Number.isFinite(item.amount) &&
          item.amount > 0 &&
          VALID_CATEGORY_SET.has(item.category) &&
          (item.classification === 'Kebutuhan' || item.classification === 'Keinginan') &&
          typeof item.date === 'string'
        );
      })
      .map((item) => ({
        ...item,
        category: item.category as Category,
      }));
  } catch {
    return [];
  }
}

export function saveTransactions(transactions: Transaction[]): void {
  try {
    window.localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function loadMonthlyBudget(): number {
  try {
    const raw = window.localStorage.getItem(BUDGET_KEY);
    if (!raw) return DEFAULT_MONTHLY_BUDGET;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 50_000) return DEFAULT_MONTHLY_BUDGET;
    return Math.round(parsed);
  } catch {
    return DEFAULT_MONTHLY_BUDGET;
  }
}

export function saveMonthlyBudget(budget: number): void {
  try {
    window.localStorage.setItem(BUDGET_KEY, String(Math.round(budget)));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function loadLastInsight(): LeakAnalysisResult | null {
  try {
    const raw = window.localStorage.getItem(INSIGHT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LeakAnalysisResult;
    if (!parsed?.healthStatus || !Array.isArray(parsed.leaks) || !Array.isArray(parsed.savingsTips)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveLastInsight(insight: LeakAnalysisResult | null): void {
  try {
    if (!insight) {
      window.localStorage.removeItem(INSIGHT_KEY);
      return;
    }
    window.localStorage.setItem(INSIGHT_KEY, JSON.stringify(insight));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function clearAllStorage(): void {
  try {
    window.localStorage.removeItem(TRANSACTIONS_KEY);
    window.localStorage.removeItem(BUDGET_KEY);
    window.localStorage.removeItem(INSIGHT_KEY);
  } catch {
    // Ignore storage issues safely
  }
}
