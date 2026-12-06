import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { useLedger } from '../context/LedgerContext';
import { Budget } from '../types/finance';
import { computeBudgetStatuses } from '../utils/ledger';
import {
  formatMoney,
  formatMonthLabel,
  formatNumberInput,
  getCurrentMonthKey,
  parseMoneyInput,
  shiftMonthKey,
} from '../utils/money';

export const BudgetsView: React.FC = () => {
  const { ledger, saveBudget, deleteBudget } = useLedger();
  const { currency, numberLocale, budgetAlertDefault } = ledger.settings;

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [limitStr, setLimitStr] = useState('');
  const [alertThreshold, setAlertThreshold] = useState(String(budgetAlertDefault));
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const statuses = useMemo(
    () =>
      computeBudgetStatuses(
        ledger.budgets,
        ledger.transactions,
        ledger.categories,
        selectedMonth
      ),
    [ledger.budgets, ledger.transactions, ledger.categories, selectedMonth]
  );

  // Compute monthly budget history across all months that have budgets
  const budgetHistory = useMemo(() => {
    const months = Array.from(new Set(ledger.budgets.map((b) => b.month))).sort((a, b) =>
      b.localeCompare(a)
    );
    return months.map((m) => {
      const mStatuses = computeBudgetStatuses(
        ledger.budgets,
        ledger.transactions,
        ledger.categories,
        m
      );
      const overall = mStatuses.find((s) => s.budget.categoryId === null);
      const categoryOnly = mStatuses.filter((s) => s.budget.categoryId !== null);
      const totalLimitCents = overall
        ? overall.budget.limitCents
        : categoryOnly.reduce((sum, s) => sum + s.budget.limitCents, 0);
      const totalSpentCents = overall
        ? overall.spentCents
        : categoryOnly.reduce((sum, s) => sum + s.spentCents, 0);
      const alertsCount = mStatuses.filter((s) => s.status !== 'on-track').length;

      return {
        month: m,
        budgetCount: mStatuses.length,
        totalLimitCents,
        totalSpentCents,
        varianceCents: totalLimitCents - totalSpentCents,
        alertsCount,
      };
    });
  }, [ledger.budgets, ledger.transactions, ledger.categories]);

  const expenseCategories = ledger.categories.filter(
    (c) => !c.archived && c.kind === 'expense' && c.parentId === null
  );

  const openCreate = () => {
    setEditing(null);
    setName('');
    setCategoryId('');
    setLimitStr('');
    setAlertThreshold(String(budgetAlertDefault));
    setNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (b: Budget) => {
    setEditing(b);
    setName(b.name);
    setCategoryId(b.categoryId ?? '');
    setLimitStr(formatNumberInput(b.limitCents));
    setAlertThreshold(String(b.alertThresholdPercent));
    setNotes(b.notes ?? '');
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const limitCents = parseMoneyInput(limitStr);
    if (limitCents === null || limitCents <= 0) {
      setFormError('Enter a valid spending limit greater than zero.');
      return;
    }
    const threshold = Math.max(10, Math.min(100, Number(alertThreshold) || 80));
    const cat = expenseCategories.find((c) => c.id === categoryId);
    const resolvedName =
      name.trim() || (cat ? cat.name : 'Overall Monthly Spending Limit');

    saveBudget({
      id: editing?.id,
      name: resolvedName,
      categoryId: categoryId || null,
      month: editing?.month ?? selectedMonth,
      limitCents,
      alertThresholdPercent: threshold,
      notes: notes.trim() || undefined,
    });
    setModalOpen(false);
  };

  const copyFromPreviousMonth = () => {
    const prev = shiftMonthKey(selectedMonth, -1);
    const prevBudgets = ledger.budgets.filter((b) => b.month === prev);
    for (const b of prevBudgets) {
      const exists = ledger.budgets.some(
        (cur) => cur.month === selectedMonth && cur.categoryId === b.categoryId
      );
      if (!exists) {
        saveBudget({
          name: b.name,
          categoryId: b.categoryId,
          month: selectedMonth,
          limitCents: b.limitCents,
          alertThresholdPercent: b.alertThresholdPercent,
          notes: b.notes,
        });
      }
    }
  };

  const prevMonthHasBudgets = ledger.budgets.some(
    (b) => b.month === shiftMonthKey(selectedMonth, -1)
  );

  // Aggregate summary for selected month (prefer overall budget if set, otherwise sum of categories)
  const overallBudget = statuses.find((s) => s.budget.categoryId === null);
  const categoryBudgets = statuses.filter((s) => s.budget.categoryId !== null);
  const summaryLimit = overallBudget
    ? overallBudget.budget.limitCents
    : categoryBudgets.reduce((sum, s) => sum + s.budget.limitCents, 0);
  const summarySpent = overallBudget
    ? overallBudget.spentCents
    : categoryBudgets.reduce((sum, s) => sum + s.spentCents, 0);
  const summaryRemaining = summaryLimit - summarySpent;
  const alertCount = statuses.filter((s) => s.status !== 'on-track').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Budgets & Spending Limits
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Monthly spending caps, category budgets, configurable alert thresholds, and budget history
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#181c26]">
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftMonthKey(m, -1))}
              aria-label="Previous month"
              className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.04]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-medium font-mono-num text-slate-900 dark:text-slate-100 min-w-[92px] text-center">
              {formatMonthLabel(selectedMonth)}
            </span>
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftMonthKey(m, 1))}
              aria-label="Next month"
              className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.04]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Budget
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {overallBudget ? 'Overall Monthly Cap' : 'Combined Category Limits'}
          </p>
          <p className="mt-2 text-xl font-semibold font-mono-num text-slate-900 dark:text-white">
            {formatMoney(summaryLimit, currency, numberLocale)}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Spent This Month</p>
          <p className="mt-2 text-xl font-semibold font-mono-num text-slate-900 dark:text-white">
            {formatMoney(summarySpent, currency, numberLocale)}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Remaining</p>
          <p
            className={`mt-2 text-xl font-semibold font-mono-num ${
              summaryRemaining < 0
                ? 'text-rose-500'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {formatMoney(summaryRemaining, currency, numberLocale)}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Active Alerts</p>
          <p
            className={`mt-2 text-xl font-semibold font-mono-num ${
              alertCount > 0 ? 'text-amber-500' : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {alertCount} {alertCount === 1 ? 'Budget' : 'Budgets'}
          </p>
        </div>
      </div>

      {/* Budgets List */}
      {statuses.length === 0 ? (
        <div className="p-10 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] text-center space-y-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No budgets defined for {formatMonthLabel(selectedMonth)}.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" /> Create Budget
            </button>
            {prevMonthHasBudgets && (
              <button
                type="button"
                onClick={copyFromPreviousMonth}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-white/[0.1] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.04]"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy {formatMonthLabel(shiftMonthKey(selectedMonth, -1))} Budgets
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {statuses.map((item) => {
            const clampedPct = Math.min(100, item.utilisationPercent);
            return (
              <div
                key={item.budget.id}
                className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {item.budget.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {item.categoryName} · Alert at {item.budget.alertThresholdPercent}%
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(item.budget)}
                      aria-label="Edit budget"
                      className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteBudget(item.budget.id)}
                      aria-label="Delete budget"
                      className="p-1.5 rounded text-slate-500 hover:text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`inline-flex items-center gap-1.5 font-medium ${
                        item.status === 'over'
                          ? 'text-rose-500'
                          : item.status === 'warning'
                          ? 'text-amber-500'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {item.status === 'on-track' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      )}
                      {item.status === 'over'
                        ? 'Over Budget'
                        : item.status === 'warning'
                        ? 'Approaching Limit'
                        : 'On Track'}
                    </span>
                    <span className="font-mono-num font-semibold text-slate-700 dark:text-slate-200">
                      {item.utilisationPercent}%
                    </span>
                  </div>

                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        item.status === 'over'
                          ? 'bg-rose-500'
                          : item.status === 'warning'
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${clampedPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs font-mono-num pt-1">
                  <span className="text-slate-600 dark:text-slate-300">
                    Spent: {formatMoney(item.spentCents, currency, numberLocale)}
                  </span>
                  <span
                    className={
                      item.remainingCents < 0
                        ? 'text-rose-500 font-semibold'
                        : 'text-slate-600 dark:text-slate-300'
                    }
                  >
                    {item.remainingCents < 0 ? 'Over by ' : 'Left: '}
                    {formatMoney(Math.abs(item.remainingCents), currency, numberLocale)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Budget History Table */}
      <section className="rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08]">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Budget History
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Monthly comparison of planned limits against actual spending
          </p>
        </div>

        {budgetHistory.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            Budget history will appear as monthly budgets are tracked.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/[0.08] text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5">Month</th>
                  <th className="py-3 px-5">Budgets</th>
                  <th className="py-3 px-5 text-right">Planned Limit</th>
                  <th className="py-3 px-5 text-right">Actual Spent</th>
                  <th className="py-3 px-5 text-right">Variance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/[0.06] text-xs">
                {budgetHistory.map((row) => (
                  <tr
                    key={row.month}
                    onClick={() => setSelectedMonth(row.month)}
                    className="hover:bg-slate-50 dark:hover:bg-white/[0.02] cursor-pointer"
                  >
                    <td className="py-3 px-5 font-medium text-slate-900 dark:text-slate-100">
                      {formatMonthLabel(row.month)}
                    </td>
                    <td className="py-3 px-5 text-slate-600 dark:text-slate-400">
                      {row.budgetCount} configured · {row.alertsCount} alerts
                    </td>
                    <td className="py-3 px-5 text-right font-mono-num text-slate-700 dark:text-slate-300">
                      {formatMoney(row.totalLimitCents, currency, numberLocale)}
                    </td>
                    <td className="py-3 px-5 text-right font-mono-num text-slate-900 dark:text-slate-100">
                      {formatMoney(row.totalSpentCents, currency, numberLocale)}
                    </td>
                    <td
                      className={`py-3 px-5 text-right font-mono-num font-semibold ${
                        row.varianceCents >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-500'
                      }`}
                    >
                      {formatMoney(row.varianceCents, currency, numberLocale, {
                        showSign: true,
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Budget Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Budget' : `New Budget (${formatMonthLabel(selectedMonth)})`}
        subtitle="Set a monthly overall limit or category-specific spending limit"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Scope / Category
            </label>
            <select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                if (!editing && !name.trim()) {
                  const found = expenseCategories.find((c) => c.id === e.target.value);
                  setName(found ? found.name : 'Monthly Spending Cap');
                }
              }}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="">All Expenses (Overall Monthly Budget)</option>
              {expenseCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Budget Label
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Groceries & Food"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Monthly Limit ({currency})
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={limitStr}
                onChange={(e) => setLimitStr(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm font-mono-num text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Alert Threshold (%)
              </label>
              <input
                type="number"
                min={10}
                max={100}
                value={alertThreshold}
                onChange={(e) => setAlertThreshold(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm font-mono-num text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any budget guidelines or reminders"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          {formError && (
            <p className="text-xs text-rose-500 font-medium" role="alert">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              {editing ? 'Save Budget' : 'Create Budget'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
