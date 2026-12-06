import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  GraduationCap,
  History,
  Home,
  Pencil,
  Plane,
  Plus,
  ShieldAlert,
  Target,
  Trash2,
  TrendingDown,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { useLedger } from '../context/LedgerContext';
import { FinancialGoal, FinancialGoalCategory, GoalPriority } from '../types/finance';
import {
  daysBetweenIso,
  formatDateDisplay,
  formatMoney,
  formatNumberInput,
  getTodayIso,
  parseMoneyInput,
} from '../utils/money';

const GOAL_CATEGORIES: {
  value: FinancialGoalCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: 'emergency_fund', label: 'Emergency Fund', icon: ShieldAlert },
  { value: 'major_purchase', label: 'Major Purchase', icon: Home },
  { value: 'education', label: 'Education', icon: GraduationCap },
  { value: 'travel', label: 'Travel', icon: Plane },
  { value: 'debt_repayment', label: 'Debt Repayment', icon: TrendingDown },
  { value: 'retirement', label: 'Retirement', icon: Target },
  { value: 'custom', label: 'Other Objective', icon: Target },
];

export const FinancialGoalsView: React.FC = () => {
  const { ledger, saveFinancialGoal, deleteFinancialGoal, recordGoalEntry } = useLedger();
  const { currency, numberLocale, dateFormat } = ledger.settings;
  const activeAccounts = ledger.accounts.filter((a) => !a.archived);

  const [categoryFilter, setCategoryFilter] = useState<'all' | FinancialGoalCategory>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FinancialGoal | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<FinancialGoalCategory>('emergency_fund');
  const [priority, setPriority] = useState<GoalPriority>('high');
  const [targetStr, setTargetStr] = useState('');
  const [initialStr, setInitialStr] = useState('0.00');
  const [monthlyTargetStr, setMonthlyTargetStr] = useState('0.00');
  const [targetDate, setTargetDate] = useState(getTodayIso());
  const [linkedAccountId, setLinkedAccountId] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Entry modal
  const [entryGoal, setEntryGoal] = useState<FinancialGoal | null>(null);
  const [entryType, setEntryType] = useState<'contribution' | 'withdrawal'>('contribution');
  const [entryAmountStr, setEntryAmountStr] = useState('');
  const [entryDate, setEntryDate] = useState(getTodayIso());
  const [entryAccountId, setEntryAccountId] = useState('');
  const [entryNote, setEntryNote] = useState('');
  const [entryError, setEntryError] = useState('');

  // History modal
  const [historyGoal, setHistoryGoal] = useState<FinancialGoal | null>(null);

  const filteredGoals = useMemo(() => {
    const list =
      categoryFilter === 'all'
        ? ledger.financialGoals
        : ledger.financialGoals.filter((g) => g.category === categoryFilter);
    const weight = { high: 0, medium: 1, low: 2 };
    return [...list].sort((a, b) => weight[a.priority] - weight[b.priority]);
  }, [ledger.financialGoals, categoryFilter]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setCategory('emergency_fund');
    setPriority('high');
    setTargetStr('');
    setInitialStr('0.00');
    setMonthlyTargetStr('0.00');
    setTargetDate(getTodayIso());
    setLinkedAccountId(activeAccounts[0]?.id ?? '');
    setNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (g: FinancialGoal) => {
    setEditing(g);
    setName(g.name);
    setCategory(g.category);
    setPriority(g.priority);
    setTargetStr(formatNumberInput(g.targetCents));
    setInitialStr(formatNumberInput(g.currentCents));
    setMonthlyTargetStr(formatNumberInput(g.monthlyTargetCents));
    setTargetDate(g.targetDate);
    setLinkedAccountId(g.linkedAccountId ?? '');
    setNotes(g.notes ?? '');
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!name.trim()) {
      setFormError('Enter a financial goal name.');
      return;
    }
    const targetCents = parseMoneyInput(targetStr);
    if (targetCents === null || targetCents <= 0) {
      setFormError('Enter a valid target amount greater than zero.');
      return;
    }
    const monthlyTargetCents =
      parseMoneyInput(monthlyTargetStr, { allowZero: true }) ?? 0;
    const initialCurrentCents = editing
      ? undefined
      : parseMoneyInput(initialStr, { allowZero: true }) ?? 0;

    saveFinancialGoal({
      id: editing?.id,
      name: name.trim(),
      category,
      priority,
      targetCents,
      monthlyTargetCents,
      initialCurrentCents,
      targetDate,
      linkedAccountId: linkedAccountId || null,
      notes: notes.trim() || undefined,
    });
    setModalOpen(false);
  };

  const openEntryModal = (g: FinancialGoal, type: 'contribution' | 'withdrawal') => {
    setEntryGoal(g);
    setEntryType(type);
    setEntryAmountStr('');
    setEntryDate(getTodayIso());
    setEntryAccountId(g.linkedAccountId ?? activeAccounts[0]?.id ?? '');
    setEntryNote('');
    setEntryError('');
  };

  const handleRecordEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryGoal) return;
    setEntryError('');
    const cents = parseMoneyInput(entryAmountStr);
    if (cents === null || cents <= 0) {
      setEntryError('Enter a valid amount greater than zero.');
      return;
    }
    const res = recordGoalEntry({
      goalId: entryGoal.id,
      goalScope: 'financial',
      type: entryType,
      amountCents: cents,
      date: entryDate,
      accountId: entryAccountId || null,
      note: entryNote.trim() || undefined,
    });
    if (!res.ok) {
      setEntryError(res.error ?? 'Could not update goal.');
      return;
    }
    setEntryGoal(null);
  };

  const totalCurrent = ledger.financialGoals.reduce((s, g) => s + g.currentCents, 0);
  const totalTarget = ledger.financialGoals.reduce((s, g) => s + g.targetCents, 0);
  const totalMonthlyPlan = ledger.financialGoals.reduce(
    (s, g) => s + g.monthlyTargetCents,
    0
  );
  const today = getTodayIso();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Financial Goals & Long-Term Planning
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Plan emergency funds, major purchases, education, travel, and debt payoff separately from monthly expense budgets
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Financial Goal
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Funded Toward Milestones</p>
          <p className="mt-2 text-xl font-semibold font-mono-num text-emerald-600 dark:text-emerald-400">
            {formatMoney(totalCurrent, currency, numberLocale)}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Long-Term Targets</p>
          <p className="mt-2 text-xl font-semibold font-mono-num text-slate-900 dark:text-white">
            {formatMoney(totalTarget, currency, numberLocale)}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Planned Monthly Allocation</p>
          <p className="mt-2 text-xl font-semibold font-mono-num text-slate-900 dark:text-white">
            {formatMoney(totalMonthlyPlan, currency, numberLocale)} / mo
          </p>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] w-fit">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
            categoryFilter === 'all'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          All Objectives
        </button>
        {GOAL_CATEGORIES.map((gc) => (
          <button
            key={gc.value}
            type="button"
            onClick={() => setCategoryFilter(gc.value)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              categoryFilter === gc.value
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {gc.label}
          </button>
        ))}
      </div>

      {/* Goals Grid */}
      {filteredGoals.length === 0 ? (
        <div className="p-10 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] text-center space-y-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No financial goals found in this view.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" /> Add Financial Goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredGoals.map((goal) => {
            const meta =
              GOAL_CATEGORIES.find((c) => c.value === goal.category) ?? GOAL_CATEGORIES[6];
            const Icon = meta.icon;
            const pct =
              goal.targetCents > 0
                ? Math.min(100, Math.round((goal.currentCents / goal.targetCents) * 1000) / 10)
                : 0;
            const daysLeft = daysBetweenIso(today, goal.targetDate);

            return (
              <div
                key={goal.id}
                className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {goal.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {meta.label} · Priority:{' '}
                        <span className="capitalize font-medium text-slate-700 dark:text-slate-200">
                          {goal.priority}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setHistoryGoal(goal)}
                      title="Goal history"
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
                      onClick={() => deleteFinancialGoal(goal.id)}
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
                      Target {formatMoney(goal.targetCents, currency, numberLocale)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                    <span>
                      Target: {formatDateDisplay(goal.targetDate, dateFormat)}
                      {daysLeft >= 0 ? ` (${daysLeft}d)` : ' (Due)'}
                    </span>
                    {goal.monthlyTargetCents > 0 && (
                      <span>
                        Plan: {formatMoney(goal.monthlyTargetCents, currency, numberLocale)}/mo
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => openEntryModal(goal, 'contribution')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-emerald-600/12 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600/20 text-xs font-semibold transition-colors"
                  >
                    <ArrowDownLeft className="w-3.5 h-3.5" /> Add Progress
                  </button>
                  <button
                    type="button"
                    onClick={() => openEntryModal(goal, 'withdrawal')}
                    disabled={goal.currentCents <= 0}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-slate-100 dark:bg-white/[0.05] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[0.08] text-xs font-medium transition-colors disabled:opacity-40"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" /> Drawdown
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Goal Form Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Financial Goal' : 'Create Financial Goal'}
        subtitle="Long-term planning objectives separate from monthly budgets"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Goal Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. 6-Month Emergency Runway"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Objective Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FinancialGoalCategory)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100"
              >
                {GOAL_CATEGORIES.map((gc) => (
                  <option key={gc.value} value={gc.value}>
                    {gc.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as GoalPriority)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
            </div>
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

            {!editing ? (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Current Progress ({currency})
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={initialStr}
                  onChange={(e) => setInitialStr(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm font-mono-num text-slate-900 dark:text-slate-100"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Monthly Target ({currency})
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={monthlyTargetStr}
                  onChange={(e) => setMonthlyTargetStr(e.target.value)}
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
            {!editing ? (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Monthly Target ({currency})
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={monthlyTargetStr}
                  onChange={(e) => setMonthlyTargetStr(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm font-mono-num text-slate-900 dark:text-slate-100"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Linked Account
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
            )}
          </div>

          {!editing && (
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
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Milestone Notes (Optional)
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
              onClick={() => setModalOpen(false)}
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
        open={Boolean(entryGoal)}
        onClose={() => setEntryGoal(null)}
        title={`${entryType === 'contribution' ? 'Add Progress to' : 'Withdraw from'} ${
          entryGoal?.name ?? ''
        }`}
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
              Earmarked Account
            </label>
            <select
              value={entryAccountId}
              onChange={(e) => setEntryAccountId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="">Track goal balance only</option>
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
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          {entryError && <p className="text-xs text-rose-500 font-medium">{entryError}</p>}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEntryGoal(null)}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              Save Entry
            </button>
          </div>
        </form>
      </Modal>

      {/* History Modal */}
      <Modal
        open={Boolean(historyGoal)}
        onClose={() => setHistoryGoal(null)}
        title={`Plan History · ${historyGoal?.name ?? ''}`}
      >
        {historyGoal && (
          <div className="divide-y divide-slate-200 dark:divide-white/[0.06]">
            {ledger.goalHistory.filter((h) => h.goalId === historyGoal.id).length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                No entries recorded yet.
              </p>
            ) : (
              ledger.goalHistory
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
                ))
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
