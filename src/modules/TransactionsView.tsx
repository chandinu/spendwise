import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useLedger } from '../context/LedgerContext';
import { Transaction, TransactionType } from '../types/finance';
import { computePeriodSummary } from '../utils/ledger';
import { formatDateDisplay, formatMoney, fromCents } from '../utils/money';

interface TransactionsViewProps {
  onOpenNewTransaction: (defaultType?: TransactionType) => void;
  onEditTransaction: (tx: Transaction) => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  onOpenNewTransaction,
  onEditTransaction,
}) => {
  const { ledger, deleteTransaction } = useLedger();
  const { currency, numberLocale, dateFormat } = ledger.settings;

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [accountFilter, setAccountFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>(
    'date-desc'
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const accountMap = useMemo(
    () => new Map(ledger.accounts.map((a) => [a.id, a])),
    [ledger.accounts]
  );
  const categoryMap = useMemo(
    () => new Map(ledger.categories.map((c) => [c.id, c])),
    [ledger.categories]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = ledger.transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (
        accountFilter !== 'all' &&
        tx.accountId !== accountFilter &&
        tx.toAccountId !== accountFilter
      ) {
        return false;
      }
      if (categoryFilter !== 'all') {
        if (tx.categoryId !== categoryFilter && tx.subcategoryId !== categoryFilter) {
          return false;
        }
      }
      if (dateFrom && tx.date < dateFrom) return false;
      if (dateTo && tx.date > dateTo) return false;

      if (q) {
        const catName = tx.categoryId
          ? categoryMap.get(tx.categoryId)?.name.toLowerCase() ?? ''
          : '';
        const subName = tx.subcategoryId
          ? categoryMap.get(tx.subcategoryId)?.name.toLowerCase() ?? ''
          : '';
        const accName = accountMap.get(tx.accountId)?.name.toLowerCase() ?? '';
        const match =
          tx.description.toLowerCase().includes(q) ||
          (tx.notes ?? '').toLowerCase().includes(q) ||
          catName.includes(q) ||
          subName.includes(q) ||
          accName.includes(q) ||
          tx.paymentMethod.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'date-asc') return a.date.localeCompare(b.date);
      if (sortBy === 'amount-desc') return b.amountCents - a.amountCents;
      if (sortBy === 'amount-asc') return a.amountCents - b.amountCents;
      return b.date.localeCompare(a.date);
    });
  }, [
    ledger.transactions,
    search,
    typeFilter,
    accountFilter,
    categoryFilter,
    dateFrom,
    dateTo,
    sortBy,
    categoryMap,
    accountMap,
  ]);

  const filteredSummary = useMemo(
    () => computePeriodSummary(filtered, '0000-01-01', '9999-12-31'),
    [filtered]
  );

  const exportCsv = () => {
    const headers = [
      'Date',
      'Type',
      'Description',
      'Category',
      'Subcategory',
      'Account',
      'Destination Account',
      'Payment Method',
      `Amount (${currency})`,
      'Notes',
    ];
    const rows = filtered.map((tx) => {
      const cat = tx.categoryId ? categoryMap.get(tx.categoryId)?.name ?? '' : '';
      const sub = tx.subcategoryId ? categoryMap.get(tx.subcategoryId)?.name ?? '' : '';
      const acc = accountMap.get(tx.accountId)?.name ?? '';
      const toAcc = tx.toAccountId ? accountMap.get(tx.toAccountId)?.name ?? '' : '';
      return [
        tx.date,
        tx.type,
        tx.description,
        cat,
        sub,
        acc,
        toAcc,
        tx.paymentMethod,
        fromCents(tx.amountCents).toFixed(2),
        tx.notes ?? '',
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spendwise-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Transactions Ledger
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track income, expenses, and internal transfers · Transfers never distort income or spending totals
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/[0.1] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.04] disabled:opacity-50 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => onOpenNewTransaction('transfer')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-[#232938] hover:bg-slate-800 dark:hover:bg-[#2c3345] text-white text-xs font-medium transition-colors"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            Transfer
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="p-4 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Segmented Type Filter */}
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.06]">
            {(['all', 'income', 'expense', 'transfer'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                  typeFilter === t
                    ? 'bg-white dark:bg-[#242a38] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search description, category, notes, payment method..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.08] text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            aria-label="Filter by account"
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.08] text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="all">All Accounts</option>
            {ledger.accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.08] text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="all">All Categories</option>
            {ledger.categories
              .filter((c) => c.parentId === null)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.kind})
                </option>
              ))}
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="From date"
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.08] text-xs font-mono-num text-slate-800 dark:text-slate-200"
          />

          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="To date"
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.08] text-xs font-mono-num text-slate-800 dark:text-slate-200"
          />

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort transactions"
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.08] text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="date-desc">Newest First</option>
            <option value="date-asc">Oldest First</option>
            <option value="amount-desc">Highest Amount</option>
            <option value="amount-asc">Lowest Amount</option>
          </select>
        </div>

        {/* Summary Strip */}
        <div className="pt-3 border-t border-slate-200 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-4 text-xs">
          <span className="text-slate-500 dark:text-slate-400">
            Showing <span className="font-mono-num font-semibold text-slate-800 dark:text-slate-200">{filtered.length}</span> entries
          </span>
          <div className="flex flex-wrap items-center gap-5 font-mono-num">
            <span className="text-emerald-600 dark:text-emerald-400">
              Income: {formatMoney(filteredSummary.incomeCents, currency, numberLocale)}
            </span>
            <span className="text-slate-700 dark:text-slate-300">
              Expenses: {formatMoney(filteredSummary.expenseCents, currency, numberLocale)}
            </span>
            <span className="text-sky-600 dark:text-sky-400">
              Transfers: {formatMoney(filteredSummary.transferVolumeCents, currency, numberLocale)}
            </span>
            <span
              className={`font-semibold ${
                filteredSummary.netCashFlowCents >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-500'
              }`}
            >
              Net:{' '}
              {formatMoney(filteredSummary.netCashFlowCents, currency, numberLocale, {
                showSign: true,
              })}
            </span>
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {ledger.transactions.length === 0
                ? 'No transactions have been logged yet.'
                : 'No transactions match your current filters.'}
            </p>
            <button
              type="button"
              onClick={() => onOpenNewTransaction('expense')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Transaction
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/[0.08] text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Category / Route</th>
                  <th className="py-3 px-4">Account & Method</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/[0.06] text-xs">
                {filtered.map((tx) => {
                  const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined;
                  const sub = tx.subcategoryId ? categoryMap.get(tx.subcategoryId) : undefined;
                  const fromAcc = accountMap.get(tx.accountId);
                  const toAcc = tx.toAccountId ? accountMap.get(tx.toAccountId) : undefined;

                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono-num text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {formatDateDisplay(tx.date, dateFormat)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-6 h-6 rounded flex items-center justify-center shrink-0 ${
                              tx.type === 'income'
                                ? 'bg-emerald-500/12 text-emerald-500'
                                : tx.type === 'transfer'
                                ? 'bg-sky-500/12 text-sky-500'
                                : 'bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-slate-300'
                            }`}
                          >
                            {tx.type === 'income' ? (
                              <ArrowDownLeft className="w-3.5 h-3.5" />
                            ) : tx.type === 'transfer' ? (
                              <ArrowLeftRight className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 dark:text-slate-100">
                              {tx.description}
                            </p>
                            {tx.notes && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-xs">
                                {tx.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {tx.type === 'transfer'
                          ? 'Internal Transfer'
                          : sub
                          ? `${cat?.name ?? ''} · ${sub.name}`
                          : cat?.name ?? 'Uncategorized'}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {tx.type === 'transfer'
                          ? `${fromAcc?.name ?? '?'} → ${toAcc?.name ?? '?'}`
                          : `${fromAcc?.name ?? '?'} · ${tx.paymentMethod}`}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono-num font-semibold whitespace-nowrap ${
                          tx.type === 'income'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : tx.type === 'transfer'
                            ? 'text-sky-600 dark:text-sky-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {tx.type === 'income'
                          ? formatMoney(tx.amountCents, currency, numberLocale, {
                              showSign: true,
                            })
                          : tx.type === 'expense'
                          ? formatMoney(-tx.amountCents, currency, numberLocale)
                          : formatMoney(tx.amountCents, currency, numberLocale)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {confirmDeleteId === tx.id ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                deleteTransaction(tx.id);
                                setConfirmDeleteId(null);
                              }}
                              className="text-rose-500 font-semibold hover:underline"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-slate-500 hover:underline"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditTransaction(tx)}
                              aria-label="Edit transaction"
                              className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(tx.id)}
                              aria-label="Delete transaction"
                              className="p-1.5 rounded text-slate-500 hover:text-rose-500 hover:bg-rose-500/10"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
