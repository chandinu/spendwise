import React, { useMemo, useState } from 'react';
import {
  Check,
  Pause,
  Pencil,
  Play,
  Plus,
  SkipForward,
  Trash2,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { useLedger } from '../context/LedgerContext';
import {
  PaymentMethod,
  RecurrenceFrequency,
  RecurringRule,
} from '../types/finance';
import {
  formatDateDisplay,
  formatMoney,
  formatNumberInput,
  getTodayIso,
  parseMoneyInput,
} from '../utils/money';

const PAYMENT_METHODS: PaymentMethod[] = [
  'Bank Transfer',
  'Auto-Debit',
  'Debit Card',
  'Credit Card',
  'Digital Wallet',
  'Cash',
  'Other',
];

export const RecurringView: React.FC = () => {
  const {
    ledger,
    saveRecurringRule,
    deleteRecurringRule,
    postRecurringOccurrence,
    skipRecurringOccurrence,
    toggleRecurringPause,
  } = useLedger();
  const { currency, numberLocale, dateFormat } = ledger.settings;
  const activeAccounts = ledger.accounts.filter((a) => !a.archived);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringRule | null>(null);

  const [title, setTitle] = useState('');
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amountStr, setAmountStr] = useState('');
  const [frequency, setFrequency] = useState<RecurrenceFrequency>('monthly');
  const [startDate, setStartDate] = useState(getTodayIso());
  const [endDate, setEndDate] = useState('');
  const [nextDueDate, setNextDueDate] = useState(getTodayIso());
  const [accountId, setAccountId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Auto-Debit');
  const [autoPost, setAutoPost] = useState(false);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const accountMap = useMemo(
    () => new Map(ledger.accounts.map((a) => [a.id, a])),
    [ledger.accounts]
  );
  const categoryMap = useMemo(
    () => new Map(ledger.categories.map((c) => [c.id, c])),
    [ledger.categories]
  );

  const today = getTodayIso();

  const sortedRules = useMemo(
    () => [...ledger.recurringRules].sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate)),
    [ledger.recurringRules]
  );

  const monthlyCommittedIncome = ledger.recurringRules
    .filter((r) => r.status === 'active' && r.type === 'income' && r.frequency === 'monthly')
    .reduce((s, r) => s + r.amountCents, 0);

  const monthlyCommittedExpense = ledger.recurringRules
    .filter((r) => r.status === 'active' && r.type === 'expense' && r.frequency === 'monthly')
    .reduce((s, r) => s + r.amountCents, 0);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setType('expense');
    setAmountStr('');
    setFrequency('monthly');
    setStartDate(today);
    setEndDate('');
    setNextDueDate(today);
    setAccountId(activeAccounts[0]?.id ?? '');
    const defaultCat = ledger.categories.find(
      (c) => !c.archived && c.parentId === null && c.kind === 'expense'
    );
    setCategoryId(defaultCat?.id ?? '');
    setPaymentMethod('Auto-Debit');
    setAutoPost(false);
    setNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (rule: RecurringRule) => {
    setEditing(rule);
    setTitle(rule.title);
    setType(rule.type);
    setAmountStr(formatNumberInput(rule.amountCents));
    setFrequency(rule.frequency);
    setStartDate(rule.startDate);
    setEndDate(rule.endDate ?? '');
    setNextDueDate(rule.nextDueDate);
    setAccountId(rule.accountId);
    setCategoryId(rule.categoryId);
    setPaymentMethod(rule.paymentMethod);
    setAutoPost(rule.autoPost);
    setNotes(rule.notes ?? '');
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!title.trim()) {
      setFormError('Enter a schedule title.');
      return;
    }
    const cents = parseMoneyInput(amountStr);
    if (cents === null || cents <= 0) {
      setFormError('Enter a valid amount greater than zero.');
      return;
    }
    if (!accountId) {
      setFormError('Select an account.');
      return;
    }
    if (!categoryId) {
      setFormError('Select a category.');
      return;
    }

    saveRecurringRule({
      id: editing?.id,
      title: title.trim(),
      type,
      amountCents: cents,
      frequency,
      startDate,
      endDate: endDate || null,
      nextDueDate: editing ? nextDueDate : startDate,
      accountId,
      categoryId,
      paymentMethod,
      autoPost,
      status: editing?.status ?? 'active',
      notes: notes.trim() || undefined,
    });
    setModalOpen(false);
  };

  const parentCategories = ledger.categories.filter(
    (c) => !c.archived && c.parentId === null && c.kind === type
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Recurring Transactions
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Schedule daily, weekly, monthly, or yearly income and bills with duplicate-safe posting
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Schedule
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Active Schedules</p>
          <p className="mt-2 text-xl font-semibold font-mono-num text-slate-900 dark:text-white">
            {ledger.recurringRules.filter((r) => r.status === 'active').length}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Monthly Recurring Income</p>
          <p className="mt-2 text-xl font-semibold font-mono-num text-emerald-600 dark:text-emerald-400">
            {formatMoney(monthlyCommittedIncome, currency, numberLocale)}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Monthly Recurring Bills</p>
          <p className="mt-2 text-xl font-semibold font-mono-num text-slate-900 dark:text-white">
            {formatMoney(monthlyCommittedExpense, currency, numberLocale)}
          </p>
        </div>
      </div>

      {/* Upcoming & Scheduled Table */}
      <div className="rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] overflow-hidden">
        {sortedRules.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No recurring schedules created yet.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" /> Create Recurring Rule
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/[0.08] text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 px-4">Frequency</th>
                  <th className="py-3 px-4">Next Due</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/[0.06] text-xs">
                {sortedRules.map((rule) => {
                  const cat = categoryMap.get(rule.categoryId);
                  const acc = accountMap.get(rule.accountId);
                  const isDue = rule.status === 'active' && rule.nextDueDate <= today;
                  const alreadyProcessed = rule.processedDates.includes(rule.nextDueDate);

                  return (
                    <tr key={rule.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {rule.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {cat?.name ?? 'Category'} · {acc?.name ?? 'Account'} · {rule.paymentMethod}
                        </p>
                      </td>
                      <td className="py-3 px-4 capitalize text-slate-700 dark:text-slate-300">
                        {rule.frequency}
                        {rule.autoPost ? ' · Auto' : ' · Manual'}
                      </td>
                      <td className="py-3 px-4 font-mono-num text-slate-700 dark:text-slate-300">
                        {formatDateDisplay(rule.nextDueDate, dateFormat)}
                      </td>
                      <td className="py-3 px-4 font-medium">
                        {rule.status === 'paused' ? (
                          <span className="text-slate-500">Paused</span>
                        ) : rule.status === 'completed' ? (
                          <span className="text-slate-500">Completed</span>
                        ) : alreadyProcessed ? (
                          <span className="text-emerald-600 dark:text-emerald-400">Paid</span>
                        ) : isDue ? (
                          <span className="text-amber-500">Due Now</span>
                        ) : (
                          <span className="text-sky-600 dark:text-sky-400">Upcoming</span>
                        )}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono-num font-semibold ${
                          rule.type === 'income'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {rule.type === 'income'
                          ? formatMoney(rule.amountCents, currency, numberLocale, {
                              showSign: true,
                            })
                          : formatMoney(-rule.amountCents, currency, numberLocale)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {rule.status === 'active' && (
                            <>
                              <button
                                type="button"
                                onClick={() => postRecurringOccurrence(rule.id)}
                                title="Post occurrence now"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600/12 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600/20 font-medium"
                              >
                                <Check className="w-3 h-3" /> Post
                              </button>
                              <button
                                type="button"
                                onClick={() => skipRecurringOccurrence(rule.id)}
                                title="Skip occurrence"
                                className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                              >
                                <SkipForward className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleRecurringPause(rule.id)}
                            title={rule.status === 'paused' ? 'Resume' : 'Pause'}
                            className="p-1.5 rounded text-slate-500 hover:text-amber-500 hover:bg-amber-500/10"
                          >
                            {rule.status === 'paused' ? (
                              <Play className="w-3.5 h-3.5" />
                            ) : (
                              <Pause className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(rule)}
                            title="Edit schedule"
                            className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteRecurringRule(rule.id)}
                            title="Delete schedule"
                            className="p-1.5 rounded text-slate-500 hover:text-rose-500 hover:bg-rose-500/10"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Recurring Schedule' : 'New Recurring Schedule'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.06]">
            {(['expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setType(t);
                  const firstCat = ledger.categories.find(
                    (c) => !c.archived && c.parentId === null && c.kind === t
                  );
                  setCategoryId(firstCat?.id ?? '');
                }}
                className={`py-2 px-3 rounded-md text-xs font-medium capitalize transition-colors ${
                  type === t
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Apartment Monthly Rent"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Amount ({currency})
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Frequency
              </label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as RecurrenceFrequency)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {editing ? 'Next Due Date' : 'Start Date'}
              </label>
              <input
                type="date"
                value={editing ? nextDueDate : startDate}
                onChange={(e) =>
                  editing ? setNextDueDate(e.target.value) : setStartDate(e.target.value)
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                End Date (Optional)
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm font-mono-num"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Account
              </label>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm"
              >
                <option value="">Select account...</option>
                {activeAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm"
              >
                <option value="">Select category...</option>
                {parentCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={autoPost}
              onChange={(e) => setAutoPost(e.target.checked)}
              className="rounded border-slate-400 text-emerald-600"
            />
            Automatically post due occurrences on load (with duplicate prevention)
          </label>

          {formError && <p className="text-xs text-rose-500 font-medium">{formError}</p>}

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
              {editing ? 'Save Schedule' : 'Create Schedule'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
