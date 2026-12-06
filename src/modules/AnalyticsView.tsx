import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  BalanceTrendLineChart,
  CashFlowBarChart,
  CategoryDonutChart,
} from '../components/Charts';
import { useLedger } from '../context/LedgerContext';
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
  fromCents,
  getCurrentMonthKey,
  getMonthDateRange,
  getTodayIso,
  shiftMonthKey,
} from '../utils/money';

type RangePreset = 'this-month' | '3m' | '6m' | '12m' | 'custom';

export const AnalyticsView: React.FC = () => {
  const { ledger } = useLedger();
  const { currency, numberLocale, dateFormat } = ledger.settings;

  const currentMonth = getCurrentMonthKey();
  const todayIso = getTodayIso();

  const [preset, setPreset] = useState<RangePreset>('6m');
  const [customStart, setCustomStart] = useState(
    getMonthDateRange(shiftMonthKey(currentMonth, -5)).start
  );
  const [customEnd, setCustomEnd] = useState(todayIso);

  const dateRange = useMemo(() => {
    if (preset === 'this-month') {
      return getMonthDateRange(currentMonth);
    }
    if (preset === '3m') {
      return {
        start: getMonthDateRange(shiftMonthKey(currentMonth, -2)).start,
        end: getMonthDateRange(currentMonth).end,
      };
    }
    if (preset === '6m') {
      return {
        start: getMonthDateRange(shiftMonthKey(currentMonth, -5)).start,
        end: getMonthDateRange(currentMonth).end,
      };
    }
    if (preset === '12m') {
      return {
        start: getMonthDateRange(shiftMonthKey(currentMonth, -11)).start,
        end: getMonthDateRange(currentMonth).end,
      };
    }
    return {
      start: customStart || '2000-01-01',
      end: customEnd || todayIso,
    };
  }, [preset, currentMonth, customStart, customEnd, todayIso]);

  const monthsCount = preset === '12m' ? 12 : preset === '3m' ? 3 : 6;

  const periodSummary = useMemo(
    () => computePeriodSummary(ledger.transactions, dateRange.start, dateRange.end),
    [ledger.transactions, dateRange]
  );

  const monthlySeries = useMemo(
    () =>
      computeMonthlySeries(
        ledger.accounts,
        ledger.transactions,
        monthsCount,
        currentMonth
      ),
    [ledger.accounts, ledger.transactions, monthsCount, currentMonth]
  );

  const expenseBreakdown = useMemo(
    () =>
      computeCategoryBreakdown(
        ledger.transactions,
        ledger.categories,
        dateRange.start,
        dateRange.end,
        'expense'
      ),
    [ledger.transactions, ledger.categories, dateRange]
  );

  const incomeBreakdown = useMemo(
    () =>
      computeCategoryBreakdown(
        ledger.transactions,
        ledger.categories,
        dateRange.start,
        dateRange.end,
        'income'
      ),
    [ledger.transactions, ledger.categories, dateRange]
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

  const exportReportCsv = () => {
    const lines: string[] = [
      `Spendwise Financial Report (${dateRange.start} to ${dateRange.end})`,
      `Currency,${currency}`,
      `Total Income,${fromCents(periodSummary.incomeCents).toFixed(2)}`,
      `Total Expenses,${fromCents(periodSummary.expenseCents).toFixed(2)}`,
      `Net Cash Flow,${fromCents(periodSummary.netCashFlowCents).toFixed(2)}`,
      `Savings Rate,${periodSummary.savingsRatePercent}%`,
      '',
      'Monthly Cash Flow',
      'Month,Income,Expenses,Net Cash Flow,Closing Net Worth',
      ...monthlySeries.map(
        (m) =>
          `${formatMonthLabel(m.monthKey)},${fromCents(m.incomeCents).toFixed(
            2
          )},${fromCents(m.expenseCents).toFixed(2)},${fromCents(
            m.netCashFlowCents
          ).toFixed(2)},${fromCents(m.endingBalanceCents).toFixed(2)}`
      ),
      '',
      'Spending by Category',
      'Category,Transactions,Amount,Share %',
      ...expenseBreakdown.map(
        (c) =>
          `"${c.categoryName}",${c.transactionCount},${fromCents(
            c.amountCents
          ).toFixed(2)},${c.percent}%`
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spendwise-report-${dateRange.start}-to-${dateRange.end}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Analytics & Reports
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Period: {formatDateDisplay(dateRange.start, dateFormat)} to{' '}
            {formatDateDisplay(dateRange.end, dateFormat)}
          </p>
        </div>

        <button
          type="button"
          onClick={exportReportCsv}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/[0.1] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.04]"
        >
          <Download className="w-3.5 h-3.5" />
          Export Report CSV
        </button>
      </div>

      {/* Date Range Controls */}
      <div className="p-4 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.06]">
          {[
            { id: 'this-month' as RangePreset, label: 'This Month' },
            { id: '3m' as RangePreset, label: '3 Months' },
            { id: '6m' as RangePreset, label: '6 Months' },
            { id: '12m' as RangePreset, label: '12 Months' },
            { id: 'custom' as RangePreset, label: 'Custom Range' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPreset(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                preset === item.id
                  ? 'bg-white dark:bg-[#242a38] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {preset === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.08] font-mono-num"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.08] font-mono-num"
            />
          </div>
        )}
      </div>

      {/* Period Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Period Income</p>
          <p className="mt-2 text-xl font-semibold font-mono-num text-emerald-600 dark:text-emerald-400">
            {formatMoney(periodSummary.incomeCents, currency, numberLocale)}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Period Expenses</p>
          <p className="mt-2 text-xl font-semibold font-mono-num text-slate-900 dark:text-white">
            {formatMoney(periodSummary.expenseCents, currency, numberLocale)}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Net Cash Flow</p>
          <p
            className={`mt-2 text-xl font-semibold font-mono-num ${
              periodSummary.netCashFlowCents >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-500'
            }`}
          >
            {formatMoney(periodSummary.netCashFlowCents, currency, numberLocale, {
              showSign: true,
            })}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Savings Rate</p>
          <p className="mt-2 text-xl font-semibold font-mono-num text-slate-900 dark:text-white">
            {periodSummary.savingsRatePercent}%
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Income vs. Expenses Trend
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Monthly cash flow comparison
            </p>
          </div>
          <CashFlowBarChart
            data={monthlySeries}
            currency={currency}
            locale={numberLocale}
          />
        </section>

        <section className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Net Worth / Balance History
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Closing consolidated balance across months
            </p>
          </div>
          <BalanceTrendLineChart
            data={monthlySeries}
            currency={currency}
            locale={numberLocale}
          />
        </section>
      </div>

      {/* Breakdown Donuts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Expenses by Category
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Selected period distribution
            </p>
          </div>
          <CategoryDonutChart
            items={expenseBreakdown}
            currency={currency}
            locale={numberLocale}
            centerLabel="Expenses"
          />
        </section>

        <section className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Income by Source
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Selected period distribution
            </p>
          </div>
          <CategoryDonutChart
            items={incomeBreakdown}
            currency={currency}
            locale={numberLocale}
            centerLabel="Income"
          />
        </section>
      </div>

      {/* Budget Performance Table */}
      <section className="rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08]">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Current Month Budget Performance ({formatMonthLabel(currentMonth)})
          </h3>
        </div>
        {budgetStatuses.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No budgets configured for {formatMonthLabel(currentMonth)}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/[0.08] text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5">Budget</th>
                  <th className="py-3 px-5 text-right">Limit</th>
                  <th className="py-3 px-5 text-right">Spent</th>
                  <th className="py-3 px-5 text-right">Remaining</th>
                  <th className="py-3 px-5 text-right">Utilisation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/[0.06] text-xs">
                {budgetStatuses.map((b) => (
                  <tr key={b.budget.id}>
                    <td className="py-3 px-5 font-medium text-slate-900 dark:text-slate-100">
                      {b.budget.name}
                    </td>
                    <td className="py-3 px-5 text-right font-mono-num text-slate-600 dark:text-slate-300">
                      {formatMoney(b.budget.limitCents, currency, numberLocale)}
                    </td>
                    <td className="py-3 px-5 text-right font-mono-num text-slate-900 dark:text-slate-100">
                      {formatMoney(b.spentCents, currency, numberLocale)}
                    </td>
                    <td
                      className={`py-3 px-5 text-right font-mono-num font-medium ${
                        b.remainingCents < 0
                          ? 'text-rose-500'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {formatMoney(b.remainingCents, currency, numberLocale)}
                    </td>
                    <td className="py-3 px-5 text-right font-mono-num">
                      {b.utilisationPercent}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
