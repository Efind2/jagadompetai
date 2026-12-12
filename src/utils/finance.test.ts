import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSummary,
  createDemoTransactions,
  filterTransactions,
  formatIDR,
  generateCsvContent,
  getBudgetStatus,
  sanitizeBudgetInput,
} from './finance';

test('formatIDR formats Indonesian Rupiah cleanly for positive, zero, and negative values', () => {
  assert.equal(formatIDR(3000000), 'Rp 3.000.000');
  assert.equal(formatIDR(0), 'Rp 0');
  assert.equal(formatIDR(-125500), '-Rp 125.500');
});

test('getBudgetStatus enforces >75% warning and >90% danger thresholds', () => {
  assert.equal(getBudgetStatus(0), 'safe');
  assert.equal(getBudgetStatus(75), 'safe');
  assert.equal(getBudgetStatus(75.1), 'warning');
  assert.equal(getBudgetStatus(90), 'warning');
  assert.equal(getBudgetStatus(90.1), 'danger');
  assert.equal(getBudgetStatus(120), 'danger');
});

test('createDemoTransactions returns 8 realistic Indonesian entries with valid totals', () => {
  const demo = createDemoTransactions();
  assert.equal(demo.length, 8);
  const summary = calculateSummary(demo, 3000000);
  assert.equal(summary.totalSpent, 800000);
  assert.equal(summary.remainingBudget, 2200000);
  assert.equal(summary.budgetStatus, 'safe');
  assert.equal(summary.needsAmount + summary.wantsAmount, 800000);
  assert.equal(summary.needsPercent + summary.wantsPercent, 100);
  assert.ok(summary.categoryBreakdown.length >= 5);
});

test('calculateSummary transitions budget status properly as budget tightens', () => {
  const demo = createDemoTransactions(); // total 800,000
  const warningSummary = calculateSummary(demo, 1000000); // 80%
  assert.equal(warningSummary.budgetStatus, 'warning');
  assert.equal(warningSummary.remainingBudget, 200000);

  const dangerSummary = calculateSummary(demo, 850000); // ~94.1%
  assert.equal(dangerSummary.budgetStatus, 'danger');
  assert.equal(dangerSummary.remainingBudget, 50000);
});

test('filterTransactions filters accurately by category and search query', () => {
  const demo = createDemoTransactions();
  const makan = filterTransactions(demo, 'Makan & Minum');
  assert.equal(makan.length, 3);
  const searchKopi = filterTransactions(demo, 'Semua', 'kopi');
  assert.equal(searchKopi.length, 1);
  assert.match(searchKopi[0].name, /Kopi Kenangan/i);
});

test('sanitizeBudgetInput parses formatted Rupiah strings and rejects invalid amounts', () => {
  assert.equal(sanitizeBudgetInput('Rp 4.500.000'), 4500000);
  assert.equal(sanitizeBudgetInput('2500000'), 2500000);
  assert.equal(sanitizeBudgetInput(''), null);
  assert.equal(sanitizeBudgetInput('1000'), null);
});

test('generateCsvContent outputs UTF-8 BOM, headers, and properly escaped rows', () => {
  const demo = createDemoTransactions();
  const csv = generateCsvContent(demo);
  assert.ok(csv.startsWith('\uFEFFTanggal,Nama Transaksi,Kategori,Klasifikasi,Nominal (IDR)'));
  const lines = csv.split('\r\n');
  assert.equal(lines.length, 9); // header + 8 demo rows
});
