import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  History,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { useLedger } from '../context/LedgerContext';
import { SavingsGoal } from '../types/finance';
import {
  daysBetweenIso,
  formatDateDisplay,
  formatMoney,
  formatNumberInput,
  getTodayIso,
  parseMoneyInput,
} from '../utils/money';

export const SavingsGoalsView: React.FC = () => {
  const { ledger, saveSavingsGoal, deleteSavingsGoal, recordGoalEntry } = useLedger();
  const { currency, numberLocale, dateFormat } = ledger.settings;
  const activeAccounts = ledger.accounts.filter((a) => !a.archived);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [targetStr, setTargetStr] = useState('');
  const [initialStr, setInitialStr] = useState('0.00');
  const [targetDate, setTargetDate] = useState(getTodayIso());
  const [linkedAccountId, setLinkedAccountId] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Contribution / Withdrawal modal
  const [entryModalGoal, setEntryModalGoal] = useState<SavingsGoal | null>(null);
  const [entryType, setEntryType] = useState<'contribution' | 'withdrawal'>('contribution');
  const [entryAmountStr, setEntryAmountStr] = useState('');
  const [entryDate, setEntryDate] = useState(getTodayIso());
  const [entryAccountId, setEntryAccountId] = useState('');
  const [entryNote, setEntryNote] = useState('');
  const [entryError, setEntryError] = useState('');

  // History modal
  const [historyGoal, setHistoryGoal] = useState<SavingsGoal | null>(null);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setTargetStr('');
    setInitialStr('0.00');
    setTargetDate(getTodayIso());
    setLinkedAccountId(activeAccounts[0]?.id ?? '');
    setNotes('');
    setFormError('');
    setGoalModalOpen(true);
  };

  const openEdit = (g: SavingsGoal) => {
    setEditing(g);
    setName(g.name);
    setTargetStr(formatNumberInput(g.targetCents));
    setInitialStr(formatNumberInput(g.currentCents));
    setTargetDate(g.targetDate);
    setLinkedAccountId(g.linkedAccountId ?? '');
    setNotes(g.notes ?? '');
    setFormError('');
    setGoalModalOpen(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!name.trim()) {
      setFormError('Enter a savings goal name.');
      return;
    }
    const targetCents = parseMoneyInput(targetStr);
    if (targetCents === null || targetCents <= 0) {
      setFormError('Enter a valid target amount greater than zero.');
      return;
    }
    const initialCurrentCents = editing
      ? undefined
      : parseMoneyInput(initialStr, { allowZero: true }) ?? 0;

    saveSavingsGoal({
      id: editing?.id,
      name: name.trim(),
      targetCents,
      initialCurrentCents,
      targetDate,
      linkedAccountId: linkedAccountId || null,
      notes: notes.trim() || undefined,
    });
    setGoalModalOpen(false);
  };

  const openEntryModal = (g: SavingsGoal, type: 'contribution' | 'withdrawal') => {
    setEntryModalGoal(g);
    setEntryType(type);
    setEntryAmountStr('');
    setEntryDate(getTodayIso());
    setEntryAccountId(g.linkedAccountId ?? activeAccounts[0]?.id ?? '');
    setEntryNote('');
    setEntryError('');
  };

  const handleRecordEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryModalGoal) return;
    setEntryError('');
    const cents = parseMoneyInput(entryAmountStr);
    if (cents === null || cents <= 0) {
      setEntryError('Enter a valid amount greater than zero.');
      return;
    }
    const res = recordGoalEntry({
      goalId: entryModalGoal.id,
      goalScope: 'savings',
      type: entryType,
      amountCents: cents,
      date: entryDate,
      accountId: entryAccountId || null,
      note: entryNote.trim() || undefined,
    });
    if (!res.ok) {
      setEntryError(res.error ?? 'Could not record entry.');
      return;
    }
    setEntryModalGoal(null);
  };

  const totalSavedCents = ledger.savingsGoals.reduce((s, g) => s + g.currentCents, 0);
  const totalTargetCents = ledger.savingsGoals.reduce((s, g) => s + g.targetCents, 0);
  const overallPct =
    totalTargetCents > 0
      ? Math.round((totalSavedCents / totalTargetCents) * 1000) / 10
      : 0;

  const accountMap = new Map(ledger.accounts.map((a) => [a.id, a]));
  const today = getTodayIso();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Savings Goals
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track dedicated savings targets, contributions, withdrawals, and reserve history without double-counting expenses
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Savings Goal
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Saved Across Goals</p>
          <p className="mt-2 text-xl font-semibold font-mono-num text-emerald-600 dark:text-emerald-400">
            {formatMoney(totalSavedCents, currency, numberLocale)}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Combined Targets</p>
          <p className="mt-2 text-xl font-semibold font-mono-num text-slate-900 dark:text-white">
            {formatMoney(totalTargetCents, currency, numberLocale)}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Overall Progress</p>
          <p className="mt-2 text-xl font-semibold font-mono-num text-slate-900 dark:text-white">
            {overallPct}%
          </p>
        </div>
      </div>

      {ledger.savingsGoals.length === 0 ? (
        <div className="p-10 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] text-center space-y-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No savings goals created yet. Set a target amount and target date to track your progress.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" /> Create Savings Goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ledger.savingsGoals.map((goal) => {
            const pct =
              goal.targetCents > 0
                ? Math.min(100, Math.round((goal.currentCents / goal.targetCents) * 1000) / 10)
                : 0;
            const remaining = Math.max(0, goal.targetCents - goal.currentCents);
            const daysLeft = daysBetweenIso(today, goal.targetDate);
            const linkedAcc = goal.linkedAccountId
              ? accountMap.get(goal.linkedAccountId)
              : undefined;

            return (
              <div
                key={goal.id}
                className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-lg bg-teal-500/12 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                      <PiggyBank className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {goal.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Target {formatDateDisplay(goal.targetDate, dateFormat)}
                        {daysLeft >= 0 ? ` · ${daysLeft} days left` : ' · Target date passed'}
                        {linkedAcc ? ` · ${linkedAcc.name}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setHistoryGoal(goal)}
                      title="View goal history"
                      className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                    >
                      <History className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(goal)}
                      title="Edit goal"
                      className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSavingsGoal(goal.id)}
                      title="Delete goal"
                      className="p-1.5 rounded text-slate-500 hover:text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between text-xs font-mono-num">
                    <span className="text-base font-semibold text-slate-900 dark:text-white">
                      {formatMoney(goal.currentCents, currency, numberLocale)}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      of {formatMoney(goal.targetCents, currency, numberLocale)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-teal-500 transition-all duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                    {remaining === 0
                      ? 'Goal fully funded'
                      : `${formatMoney(remaining, currency, numberLocale)} remaining`}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => openEntryModal(goal, 'contribution')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-emerald-600/12 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600/20 text-xs font-semibold transition-colors"
                  >
                    <ArrowDownLeft className="w-3.5 h-3.5" /> Contribute
                  </button>
                  <button
                    type="button"
                    onClick={() => openEntryModal(goal, 'withdrawal')}
                    disabled={goal.currentCents <= 0}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-slate-100 dark:bg-white/[0.05] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[0.08] text-xs font-medium transition-colors disabled:opacity-40"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" /> Withdraw
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Savings Goal Modal */}
      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={editing ? 'Edit Savings Goal' : 'Create Savings Goal'}
      >
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Goal Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Workstation Upgrade Fund"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Target Amount ({currency})
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={targetStr}
                onChange={(e) => setTargetStr(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm font-mono-num text-slate-900 dark:text-slate-100"
              />
            </div>

            {!editing && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Initial Saved ({currency})
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={initialStr}
                  onChange={(e) => setInitialStr(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm font-mono-num text-slate-900 dark:text-slate-100"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Target Date
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm font-mono-num text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Linked Account (Optional)
              </label>
              <select
                value={linkedAccountId}
                onChange={(e) => setLinkedAccountId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="">None</option>
                {activeAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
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
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          {formError && <p className="text-xs text-rose-500 font-medium">{formError}</p>}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setGoalModalOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              {editing ? 'Save Changes' : 'Create Goal'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Contribution / Withdrawal Modal */}
      <Modal
        open={Boolean(entryModalGoal)}
        onClose={() => setEntryModalGoal(null)}
        title={
          entryType === 'contribution'
            ? `Contribute to ${entryModalGoal?.name ?? ''}`
            : `Withdraw from ${entryModalGoal?.name ?? ''}`
        }
        subtitle="Earmarks funds cleanly without distorting your expense reports"
      >
        <form onSubmit={handleRecordEntry} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Amount ({currency})
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={entryAmountStr}
                onChange={(e) => setEntryAmountStr(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm font-mono-num text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Date
              </label>
              <input
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm font-mono-num text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Account Earmarked
            </label>
            <select
              value={entryAccountId}
              onChange={(e) => setEntryAccountId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="">Track goal balance only (unlinked)</option>
              {activeAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Note (Optional)
            </label>
            <input
              type="text"
              value={entryNote}
              onChange={(e) => setEntryNote(e.target.value)}
              placeholder="e.g. Monthly savings allocation"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          {entryError && <p className="text-xs text-rose-500 font-medium">{entryError}</p>}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEntryModalGoal(null)}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              {entryType === 'contribution' ? 'Record Contribution' : 'Record Withdrawal'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Goal History Modal */}
      <Modal
        open={Boolean(historyGoal)}
        onClose={() => setHistoryGoal(null)}
        title={`Goal History · ${historyGoal?.name ?? ''}`}
        subtitle="Complete log of contributions and withdrawals"
      >
        {historyGoal && (
          <div className="space-y-3">
            {ledger.goalHistory.filter((h) => h.goalId === historyGoal.id).length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                No contributions or withdrawals recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                {ledger.goalHistory
                  .filter((h) => h.goalId === historyGoal.id)
                  .map((h) => (
                    <div key={h.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100 capitalize">
                          {h.type}
                          {h.note ? ` · ${h.note}` : ''}
                        </p>
                        <p className="text-slate-500 dark:text-slate-400 font-mono-num">
                          {formatDateDisplay(h.date, dateFormat)}
                          {h.accountId && accountMap.get(h.accountId)
                            ? ` · ${accountMap.get(h.accountId)?.name}`
                            : ''}
                        </p>
                      </div>
                      <span
                        className={`font-mono-num font-semibold ${
                          h.type === 'contribution'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-500'
                        }`}
                      >
                        {formatMoney(
                          h.type === 'contribution' ? h.amountCents : -h.amountCents,
                          currency,
                          numberLocale,
                          { showSign: true }
                        )}
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
