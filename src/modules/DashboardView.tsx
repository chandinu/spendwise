import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Landmark,
  PiggyBank,
  Plus,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { CashFlowBarChart, CategoryDonutChart } from '../components/Charts';
import { DEMO_WELCOME_DISMISSED_KEY, IS_DEMO_ONLY } from '../config/edition';
import { useLedger } from '../context/LedgerContext';
import { ActiveModule } from '../types/finance';
import {
  computeBudgetStatuses,
  computeCategoryBreakdown,
  computeMonthlySeries,
  computePeriodSummary,
} from '../utils/ledger';
import {
  formatDateDisplay,
  formatMoney,
  formatMonthLabel,
  getCurrentMonthKey,
  getMonthDateRange,
  shiftMonthKey,
} from '../utils/money';

interface DashboardViewProps {
  onNavigate: (mod: ActiveModule) => void;
  onAddTransaction: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onAddTransaction,
}) => {
  const { ledger, edition, switchEdition, consolidatedTotals, demoResetNotice } =
    useLedger();
  const { currency, numberLocale, dateFormat } = ledger.settings;
  const [welcomeDismissed, setWelcomeDismissed] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(DEMO_WELCOME_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (demoResetNotice) {
      setWelcomeDismissed(false);
    }
  }, [demoResetNotice]);

  const dismissWelcome = () => {
    setWelcomeDismissed(true);
    try {
      window.sessionStorage.setItem(DEMO_WELCOME_DISMISSED_KEY, '1');
    } catch {
      // Ignore
    }
  };

  const currentMonth = getCurrentMonthKey();
  const prevMonth = shiftMonthKey(currentMonth, -1);

  const curRange = getMonthDateRange(currentMonth);
  const prevRange = getMonthDateRange(prevMonth);

  const currentSummary = useMemo(
    () => computePeriodSummary(ledger.transactions, curRange.start, curRange.end),
    [ledger.transactions, curRange.start, curRange.end]
  );

  const prevSummary = useMemo(
    () => computePeriodSummary(ledger.transactions, prevRange.start, prevRange.end),
    [ledger.transactions, prevRange.start, prevRange.end]
  );

  const monthlySeries = useMemo(
    () => computeMonthlySeries(ledger.accounts, ledger.transactions, 6, currentMonth),
    [ledger.accounts, ledger.transactions, currentMonth]
  );

  const spendingBreakdown = useMemo(
    () =>
      computeCategoryBreakdown(
        ledger.transactions,
        ledger.categories,
        curRange.start,
        curRange.end,
        'expense'
      ),
    [ledger.transactions, ledger.categories, curRange.start, curRange.end]
  );

  const budgetStatuses = useMemo(
    () =>
      computeBudgetStatuses(
        ledger.budgets,
        ledger.transactions,
        ledger.categories,
        currentMonth
      ),
    [ledger.budgets, ledger.transactions, ledger.categories, currentMonth]
  );

  const categoryMap = useMemo(
    () => new Map(ledger.categories.map((c) => [c.id, c])),
    [ledger.categories]
  );
  const accountMap = useMemo(
    () => new Map(ledger.accounts.map((a) => [a.id, a])),
    [ledger.accounts]
  );

  const recentTransactions = ledger.transactions.slice(0, 7);

  // Clean Empty State for brand-new Personal Edition (never fabricate data)
  if (ledger.accounts.length === 0 && ledger.transactions.length === 0) {
    return (
      <div className="max-w-3xl mx-auto py-8 space-y-6">
        <div className="p-8 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Personal Edition · Clean Ledger
            </p>
            <h2 className="text-2xl font-semibold text-slate-900 dark:text-white tracking-tight">
              Welcome to Spendwise
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
              Your personal workspace starts completely blank so no sample numbers are ever mixed into your records. Add your first financial account to begin tracking balances, cash flow, budgets, and goals in{' '}
              <span className="font-mono-num font-medium text-slate-800 dark:text-slate-200">
                {currency}
              </span>
              .
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('accounts')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
            >
              <Landmark className="w-4 h-4" />
              Add Your First Account
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-white/[0.1] hover:bg-slate-100 dark:hover:bg-white/[0.04] text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
            >
              Restore JSON Backup
            </button>
            {!IS_DEMO_ONLY && edition === 'personal' && (
              <button
                type="button"
                onClick={() => switchEdition('demo')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10 transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                Preview Public Demo Edition
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const incomeDelta = currentSummary.incomeCents - prevSummary.incomeCents;
  const expenseDelta = currentSummary.expenseCents - prevSummary.expenseCents;

  return (
    <div className="space-y-6">
      {(IS_DEMO_ONLY || edition === 'demo') && !welcomeDismissed && (
        <div className="p-4 rounded-xl bg-white dark:bg-[#181c26] border border-emerald-500/25 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              Interactive Portfolio Demo · Six Months of Fictional LKR Data
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Explore all ten modules freely—add transactions, adjust budgets, contribute to goals, or test analytics. Your edits stay isolated in your browser and can be restored anytime using Reset Demo Data.
            </p>
          </div>
          <button
            type="button"
            onClick={dismissWelcome}
            aria-label="Dismiss welcome message"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Financial Overview · {formatMonthLabel(currentMonth)}
          </p>
          <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white tracking-tight mt-0.5">
            Your Financial Position
          </h2>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>{ledger.accounts.filter((a) => !a.archived).length} active accounts</span>
          <span aria-hidden="true">·</span>
          <span>Default currency {currency}</span>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: Total Balance */}
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Balance</span>
            <Landmark className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-3 text-2xl font-semibold font-mono-num text-slate-900 dark:text-white">
            {formatMoney(consolidatedTotals.netWorthCents, currency, numberLocale)}
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            Available: {formatMoney(consolidatedTotals.availableBalanceCents, currency, numberLocale)}
          </div>
        </div>

        {/* KPI 2: Monthly Income */}
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Monthly Income</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-3 text-2xl font-semibold font-mono-num text-emerald-600 dark:text-emerald-400">
            {formatMoney(currentSummary.incomeCents, currency, numberLocale)}
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            {incomeDelta >= 0 ? '+' : ''}
            {formatMoney(incomeDelta, currency, numberLocale)} vs {formatMonthLabel(prevMonth).split(' ')[0]}
          </div>
        </div>

        {/* KPI 3: Monthly Expenses */}
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Monthly Expenses</span>
            <ArrowUpRight className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-3 text-2xl font-semibold font-mono-num text-slate-900 dark:text-white">
            {formatMoney(currentSummary.expenseCents, currency, numberLocale)}
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            {expenseDelta >= 0 ? '+' : ''}
            {formatMoney(expenseDelta, currency, numberLocale)} vs {formatMonthLabel(prevMonth).split(' ')[0]}
          </div>
        </div>

        {/* KPI 4: Monthly Cash Flow / Savings */}
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Monthly Net Savings</span>
            <PiggyBank className="w-4 h-4 text-teal-500" />
          </div>
          <div
            className={`mt-3 text-2xl font-semibold font-mono-num ${
              currentSummary.netCashFlowCents >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-500'
            }`}
          >
            {formatMoney(currentSummary.netCashFlowCents, currency, numberLocale, {
              showSign: true,
            })}
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            Savings rate: {currentSummary.savingsRatePercent}%
          </div>
        </div>
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 p-5 sm:p-6 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Income vs. Expenses (6 Months)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Hover a month to inspect net cash flow · Transfers excluded
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                Income
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-400 dark:bg-slate-500" />
                Expenses
              </span>
            </div>
          </div>
          <CashFlowBarChart
            data={monthlySeries}
            currency={currency}
            locale={numberLocale}
          />
        </section>

        <section className="lg:col-span-5 p-5 sm:p-6 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Spending Breakdown
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {formatMonthLabel(currentMonth)} expenses by category
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
            >
              Reports <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <CategoryDonutChart
            items={spendingBreakdown}
            currency={currency}
            locale={numberLocale}
            centerLabel="Total Spent"
          />
        </section>
      </div>

      {/* Budgets & Goals Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Budget Utilisation */}
        <section className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Budget Utilisation
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {formatMonthLabel(currentMonth)} limits vs. actual spending
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('budgets')}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
            >
              Manage <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {budgetStatuses.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No budgets set for {formatMonthLabel(currentMonth)}.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('budgets')}
                className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Create monthly budget
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {budgetStatuses.slice(0, 4).map((b) => {
                const clampedPct = Math.min(100, b.utilisationPercent);
                return (
                  <div key={b.budget.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                          {b.budget.name}
                        </span>
                        <span className="text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-medium shrink-0 ${
                            b.status === 'over'
                              ? 'text-rose-500'
                              : b.status === 'warning'
                              ? 'text-amber-500'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {b.status === 'over' ? (
                            <AlertTriangle className="w-3 h-3" />
                          ) : b.status === 'warning' ? (
                            <AlertTriangle className="w-3 h-3" />
                          ) : (
                            <CheckCircle2 className="w-3 h-3" />
                          )}
                          {b.status === 'over'
                            ? 'Over Budget'
                            : b.status === 'warning'
                            ? 'Approaching Limit'
                            : 'On Track'}
                        </span>
                      </div>
                      <span className="font-mono-num text-slate-600 dark:text-slate-300 shrink-0">
                        {formatMoney(b.spentCents, currency, numberLocale)} /{' '}
                        {formatMoney(b.budget.limitCents, currency, numberLocale)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${
                          b.status === 'over'
                            ? 'bg-rose-500'
                            : b.status === 'warning'
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${clampedPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Financial & Savings Goals Progress */}
        <section className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Savings & Financial Goals
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Progress toward targeted reserves & long-term milestones
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('goals')}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
            >
              All Goals <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {ledger.savingsGoals.length === 0 && ledger.financialGoals.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No savings or financial goals created yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('savings')}
                className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Create a goal
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {[
                ...ledger.savingsGoals.map((g) => ({
                  id: g.id,
                  name: g.name,
                  scopeLabel: 'Savings',
                  currentCents: g.currentCents,
                  targetCents: g.targetCents,
                  targetDate: g.targetDate,
                })),
                ...ledger.financialGoals.map((g) => ({
                  id: g.id,
                  name: g.name,
                  scopeLabel: 'Financial Plan',
                  currentCents: g.currentCents,
                  targetCents: g.targetCents,
                  targetDate: g.targetDate,
                })),
              ]
                .slice(0, 4)
                .map((goal) => {
                  const pct =
                    goal.targetCents > 0
                      ? Math.min(
                          100,
                          Math.round((goal.currentCents / goal.targetCents) * 1000) / 10
                        )
                      : 0;
                  return (
                    <div key={goal.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <Target className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                          <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                            {goal.name}
                          </span>
                          <span className="text-slate-400" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-500 dark:text-slate-400 shrink-0">
                            {goal.scopeLabel}
                          </span>
                        </div>
                        <span className="font-mono-num text-slate-700 dark:text-slate-300 shrink-0">
                          {pct}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-teal-500 transition-all duration-200"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                        <span>
                          {formatMoney(goal.currentCents, currency, numberLocale)} saved
                        </span>
                        <span>
                          Target {formatMoney(goal.targetCents, currency, numberLocale)}
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </section>
      </div>

      {/* Recent Transactions Table */}
      <section className="rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Recent Transactions
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Latest posted income, expenses, and internal transfers
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onAddTransaction}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            >
              <Plus className="w-3.5 h-3.5" /> Log Entry
            </button>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
            >
              View Ledger <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No transactions recorded yet. Use Add Transaction to record your first entry.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-white/[0.06]">
            {recentTransactions.map((tx) => {
              const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined;
              const fromAcc = accountMap.get(tx.accountId);
              const toAcc = tx.toAccountId ? accountMap.get(tx.toAccountId) : undefined;

              return (
                <div
                  key={tx.id}
                  className="px-5 sm:px-6 py-3 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        tx.type === 'income'
                          ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                          : tx.type === 'transfer'
                          ? 'bg-sky-500/12 text-sky-600 dark:text-sky-400'
                          : 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {tx.type === 'income' ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : tx.type === 'transfer' ? (
                        <ArrowLeftRight className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {tx.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono-num">
                          {formatDateDisplay(tx.date, dateFormat)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {tx.type === 'transfer'
                            ? `${fromAcc?.name ?? 'Account'} → ${toAcc?.name ?? 'Account'}`
                            : `${cat?.name ?? 'Uncategorized'} · ${fromAcc?.name ?? 'Account'}`}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div
                    className={`text-sm font-mono-num font-semibold shrink-0 text-right ${
                      tx.type === 'income'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : tx.type === 'transfer'
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {tx.type === 'income'
                      ? formatMoney(tx.amountCents, currency, numberLocale, { showSign: true })
                      : tx.type === 'expense'
                      ? formatMoney(-tx.amountCents, currency, numberLocale)
                      : formatMoney(tx.amountCents, currency, numberLocale)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
