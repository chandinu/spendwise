import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEMO_WELCOME_DISMISSED_KEY, IS_DEMO_ONLY } from '../config/edition';
import { createEmptyPersonalLedger, DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '../data/defaults';
import { buildPublicDemoLedger } from '../data/demoSeed';
import {
  Account,
  AppSettings,
  Budget,
  Category,
  Edition,
  FinancialGoal,
  GoalHistoryEntry,
  RecurringRule,
  SavingsGoal,
  SpendwiseLedger,
  Transaction,
} from '../types/finance';
import {
  advanceDateByFrequency,
  computeAccountBalances,
  computeConsolidatedTotals,
  ComputedAccountBalance,
  processAutoRecurringRules,
} from '../utils/ledger';
import { getTodayIso } from '../utils/money';

const STORAGE_KEY_DEMO = 'spendwise_public_demo_ledger_v1';

function parseDemoLedger(): SpendwiseLedger {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_DEMO);
    if (!raw) return buildPublicDemoLedger();
    const parsed = JSON.parse(raw) as Partial<SpendwiseLedger>;
    if (!parsed || typeof parsed !== 'object') return buildPublicDemoLedger();
    const base = buildPublicDemoLedger();
    return {
      schemaVersion: 1,
      edition: 'demo',
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : base.accounts,
      categories:
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : DEFAULT_CATEGORIES.map((c) => ({ ...c })),
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : base.transactions,
      budgets: Array.isArray(parsed.budgets) ? parsed.budgets : base.budgets,
      savingsGoals: Array.isArray(parsed.savingsGoals) ? parsed.savingsGoals : base.savingsGoals,
      financialGoals: Array.isArray(parsed.financialGoals)
        ? parsed.financialGoals
        : base.financialGoals,
      goalHistory: Array.isArray(parsed.goalHistory) ? parsed.goalHistory : base.goalHistory,
      recurringRules: Array.isArray(parsed.recurringRules)
        ? parsed.recurringRules
        : base.recurringRules,
      lastUpdatedAt: parsed.lastUpdatedAt ?? new Date().toISOString(),
    };
  } catch {
    return buildPublicDemoLedger();
  }
}

function readStoredLedger(edition: Edition): SpendwiseLedger {
  if (IS_DEMO_ONLY || edition === 'demo') {
    return parseDemoLedger();
  }
  const key = 'spendwise_personal_ledger_v1';
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return createEmptyPersonalLedger();
    }
    const parsed = JSON.parse(raw) as Partial<SpendwiseLedger>;
    if (!parsed || typeof parsed !== 'object') {
      return createEmptyPersonalLedger();
    }
    const base = createEmptyPersonalLedger();
    return {
      schemaVersion: 1,
      edition: 'personal',
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : base.accounts,
      categories:
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : DEFAULT_CATEGORIES.map((c) => ({ ...c })),
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : base.transactions,
      budgets: Array.isArray(parsed.budgets) ? parsed.budgets : base.budgets,
      savingsGoals: Array.isArray(parsed.savingsGoals) ? parsed.savingsGoals : base.savingsGoals,
      financialGoals: Array.isArray(parsed.financialGoals)
        ? parsed.financialGoals
        : base.financialGoals,
      goalHistory: Array.isArray(parsed.goalHistory) ? parsed.goalHistory : base.goalHistory,
      recurringRules: Array.isArray(parsed.recurringRules)
        ? parsed.recurringRules
        : base.recurringRules,
      lastUpdatedAt: parsed.lastUpdatedAt ?? new Date().toISOString(),
    };
  } catch {
    return createEmptyPersonalLedger();
  }
}

function detectInitialEdition(): Edition {
  if (IS_DEMO_ONLY) {
    return 'demo';
  }
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1' || params.get('edition') === 'demo') {
      return 'demo';
    }
    const saved = window.localStorage.getItem('spendwise_active_edition_v1');
    if (saved === 'demo' || saved === 'personal') {
      return saved;
    }
  } catch {
    // Ignore storage read failure
  }
  return 'personal';
}

interface LedgerContextValue {
  edition: Edition;
  ledger: SpendwiseLedger;
  accountBalances: Record<string, ComputedAccountBalance>;
  consolidatedTotals: ReturnType<typeof computeConsolidatedTotals>;
  switchEdition: (edition: Edition) => void;
  resetDemoData: () => void;
  clearPersonalData: () => void;
  demoResetConfirmOpen: boolean;
  demoResetNotice: string | null;
  requestDemoReset: () => void;
  cancelDemoReset: () => void;
  confirmDemoReset: () => void;
  dismissDemoResetNotice: () => void;
  updateSettings: (patch: Partial<AppSettings>) => void;

  // Accounts
  saveAccount: (account: Omit<Account, 'id' | 'createdAt'> & { id?: string }) => void;
  toggleArchiveAccount: (accountId: string) => void;
  deleteAccount: (accountId: string) => { ok: boolean; error?: string };

  // Transactions
  saveTransaction: (
    tx: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => void;
  deleteTransaction: (txId: string) => void;

  // Budgets
  saveBudget: (budget: Omit<Budget, 'id' | 'createdAt'> & { id?: string }) => void;
  deleteBudget: (budgetId: string) => void;

  // Savings Goals
  saveSavingsGoal: (
    goal: Omit<SavingsGoal, 'id' | 'createdAt' | 'currentCents'> & {
      id?: string;
      initialCurrentCents?: number;
    }
  ) => void;
  deleteSavingsGoal: (goalId: string) => void;

  // Financial Goals
  saveFinancialGoal: (
    goal: Omit<FinancialGoal, 'id' | 'createdAt' | 'currentCents'> & {
      id?: string;
      initialCurrentCents?: number;
    }
  ) => void;
  deleteFinancialGoal: (goalId: string) => void;

  // Goal Contributions / Withdrawals
  recordGoalEntry: (params: {
    goalId: string;
    goalScope: 'savings' | 'financial';
    type: 'contribution' | 'withdrawal';
    amountCents: number;
    date: string;
    accountId?: string | null;
    note?: string;
  }) => { ok: boolean; error?: string };

  // Recurring Rules
  saveRecurringRule: (
    rule: Omit<RecurringRule, 'id' | 'createdAt' | 'processedDates'> & { id?: string }
  ) => void;
  deleteRecurringRule: (ruleId: string) => void;
  postRecurringOccurrence: (ruleId: string, dateOverride?: string) => void;
  skipRecurringOccurrence: (ruleId: string) => void;
  toggleRecurringPause: (ruleId: string) => void;

  // Categories
  saveCategory: (category: Omit<Category, 'id' | 'isDefault'> & { id?: string }) => void;
  deleteCategory: (categoryId: string) => { ok: boolean; error?: string };

  // Backup / Restore
  exportBackupJson: () => string;
  importBackupJson: (jsonText: string) => { ok: boolean; error?: string; summary?: string };
}

const LedgerContext = createContext<LedgerContextValue | null>(null);

export const LedgerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [edition, setEdition] = useState<Edition>(() => detectInitialEdition());
  const [ledger, setLedger] = useState<SpendwiseLedger>(() => {
    const initialEdition = detectInitialEdition();
    const raw = readStoredLedger(initialEdition);
    return processAutoRecurringRules(raw).ledger;
  });
  const [demoResetConfirmOpen, setDemoResetConfirmOpen] = useState(false);
  const [demoResetNotice, setDemoResetNotice] = useState<string | null>(null);

  // Auto-dismiss reset success notification
  useEffect(() => {
    if (!demoResetNotice) return;
    const timer = window.setTimeout(() => setDemoResetNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [demoResetNotice]);

  // Sync theme class on <html>
  useEffect(() => {
    const isDark = ledger.settings.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    document.body.className = isDark
      ? 'bg-[#12151c] text-slate-100 antialiased selection:bg-emerald-500/25 selection:text-emerald-200'
      : 'bg-[#f6f7f9] text-slate-900 antialiased selection:bg-emerald-500/20 selection:text-emerald-900';
  }, [ledger.settings.theme]);

  // Persist strictly to edition-isolated key
  useEffect(() => {
    try {
      if (IS_DEMO_ONLY) {
        window.localStorage.setItem(STORAGE_KEY_DEMO, JSON.stringify(ledger));
      } else {
        const key =
          edition === 'demo' ? STORAGE_KEY_DEMO : 'spendwise_personal_ledger_v1';
        window.localStorage.setItem(key, JSON.stringify(ledger));
        window.localStorage.setItem('spendwise_active_edition_v1', edition);
      }
    } catch {
      // Ignore quota issues gracefully
    }
  }, [ledger, edition]);

  const mutateLedger = useCallback(
    (updater: (prev: SpendwiseLedger) => SpendwiseLedger) => {
      setLedger((prev) => {
        const next = updater(prev);
        return {
          ...next,
          lastUpdatedAt: new Date().toISOString(),
        };
      });
    },
    []
  );

  const switchEdition = useCallback((nextEdition: Edition) => {
    if (IS_DEMO_ONLY) return;
    setEdition(nextEdition);
    const loaded = readStoredLedger(nextEdition);
    setLedger(processAutoRecurringRules(loaded).ledger);
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = buildPublicDemoLedger();
    try {
      window.localStorage.setItem(STORAGE_KEY_DEMO, JSON.stringify(fresh));
      window.sessionStorage.removeItem(DEMO_WELCOME_DISMISSED_KEY);
    } catch {
      // Ignore
    }
    if (IS_DEMO_ONLY || edition === 'demo') {
      setLedger(fresh);
      setDemoResetNotice(
        'Demo data restored to the original six-month LKR sample dataset.'
      );
    }
  }, [edition]);

  const requestDemoReset = useCallback(() => {
    setDemoResetConfirmOpen(true);
  }, []);

  const cancelDemoReset = useCallback(() => {
    setDemoResetConfirmOpen(false);
  }, []);

  const confirmDemoReset = useCallback(() => {
    setDemoResetConfirmOpen(false);
    resetDemoData();
  }, [resetDemoData]);

  const dismissDemoResetNotice = useCallback(() => {
    setDemoResetNotice(null);
  }, []);

  const clearPersonalData = useCallback(() => {
    if (IS_DEMO_ONLY) return;
    const empty = createEmptyPersonalLedger();
    try {
      window.localStorage.setItem('spendwise_personal_ledger_v1', JSON.stringify(empty));
    } catch {
      // Ignore
    }
    if (edition === 'personal') {
      setLedger(empty);
    }
  }, [edition]);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      mutateLedger((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
    },
    [mutateLedger]
  );

  const saveAccount = useCallback(
    (input: Omit<Account, 'id' | 'createdAt'> & { id?: string }) => {
      mutateLedger((prev) => {
        if (input.id) {
          return {
            ...prev,
            accounts: prev.accounts.map((a) =>
              a.id === input.id ? { ...a, ...input, id: a.id } : a
            ),
          };
        }
        const created: Account = {
          ...input,
          id: `acc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          createdAt: new Date().toISOString(),
        };
        return { ...prev, accounts: [...prev.accounts, created] };
      });
    },
    [mutateLedger]
  );

  const toggleArchiveAccount = useCallback(
    (accountId: string) => {
      mutateLedger((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === accountId ? { ...a, archived: !a.archived } : a
        ),
      }));
    },
    [mutateLedger]
  );

  const deleteAccount = useCallback(
    (accountId: string): { ok: boolean; error?: string } => {
      const hasTx = ledger.transactions.some(
        (tx) => tx.accountId === accountId || tx.toAccountId === accountId
      );
      if (hasTx) {
        return {
          ok: false,
          error:
            'This account has recorded transactions. Archive it instead to preserve historical accuracy.',
        };
      }
      mutateLedger((prev) => ({
        ...prev,
        accounts: prev.accounts.filter((a) => a.id !== accountId),
      }));
      return { ok: true };
    },
    [ledger.transactions, mutateLedger]
  );

  const saveTransaction = useCallback(
    (input: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      const nowIso = new Date().toISOString();
      mutateLedger((prev) => {
        let nextTransactions: Transaction[];
        if (input.id) {
          nextTransactions = prev.transactions.map((tx) =>
            tx.id === input.id ? { ...tx, ...input, id: tx.id, updatedAt: nowIso } : tx
          );
        } else {
          const created: Transaction = {
            ...input,
            id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          nextTransactions = [created, ...prev.transactions];
        }
        return {
          ...prev,
          transactions: nextTransactions.sort((a, b) => b.date.localeCompare(a.date)),
        };
      });
    },
    [mutateLedger]
  );

  const deleteTransaction = useCallback(
    (txId: string) => {
      mutateLedger((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((tx) => tx.id !== txId),
      }));
    },
    [mutateLedger]
  );

  const saveBudget = useCallback(
    (input: Omit<Budget, 'id' | 'createdAt'> & { id?: string }) => {
      mutateLedger((prev) => {
        if (input.id) {
          return {
            ...prev,
            budgets: prev.budgets.map((b) =>
              b.id === input.id ? { ...b, ...input, id: b.id } : b
            ),
          };
        }
        const created: Budget = {
          ...input,
          id: `bdg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          createdAt: new Date().toISOString(),
        };
        return { ...prev, budgets: [...prev.budgets, created] };
      });
    },
    [mutateLedger]
  );

  const deleteBudget = useCallback(
    (budgetId: string) => {
      mutateLedger((prev) => ({
        ...prev,
        budgets: prev.budgets.filter((b) => b.id !== budgetId),
      }));
    },
    [mutateLedger]
  );

  const saveSavingsGoal = useCallback(
    (
      input: Omit<SavingsGoal, 'id' | 'createdAt' | 'currentCents'> & {
        id?: string;
        initialCurrentCents?: number;
      }
    ) => {
      mutateLedger((prev) => {
        if (input.id) {
          return {
            ...prev,
            savingsGoals: prev.savingsGoals.map((g) =>
              g.id === input.id
                ? {
                    ...g,
                    name: input.name,
                    targetCents: input.targetCents,
                    targetDate: input.targetDate,
                    linkedAccountId: input.linkedAccountId,
                    notes: input.notes,
                  }
                : g
            ),
          };
        }
        const initialAmount = input.initialCurrentCents ?? 0;
        const goalId = `sav_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const created: SavingsGoal = {
          id: goalId,
          name: input.name,
          targetCents: input.targetCents,
          currentCents: initialAmount,
          targetDate: input.targetDate,
          linkedAccountId: input.linkedAccountId ?? null,
          notes: input.notes,
          createdAt: new Date().toISOString(),
        };
        const nextHistory = [...prev.goalHistory];
        if (initialAmount > 0) {
          nextHistory.unshift({
            id: `gh_${Date.now()}`,
            goalId,
            goalScope: 'savings',
            type: 'contribution',
            amountCents: initialAmount,
            date: getTodayIso(),
            accountId: input.linkedAccountId ?? null,
            note: 'Opening savings balance',
            createdAt: new Date().toISOString(),
          });
        }
        return {
          ...prev,
          savingsGoals: [...prev.savingsGoals, created],
          goalHistory: nextHistory,
        };
      });
    },
    [mutateLedger]
  );

  const deleteSavingsGoal = useCallback(
    (goalId: string) => {
      mutateLedger((prev) => ({
        ...prev,
        savingsGoals: prev.savingsGoals.filter((g) => g.id !== goalId),
        goalHistory: prev.goalHistory.filter((h) => h.goalId !== goalId),
      }));
    },
    [mutateLedger]
  );

  const saveFinancialGoal = useCallback(
    (
      input: Omit<FinancialGoal, 'id' | 'createdAt' | 'currentCents'> & {
        id?: string;
        initialCurrentCents?: number;
      }
    ) => {
      mutateLedger((prev) => {
        if (input.id) {
          return {
            ...prev,
            financialGoals: prev.financialGoals.map((g) =>
              g.id === input.id
                ? {
                    ...g,
                    name: input.name,
                    category: input.category,
                    priority: input.priority,
                    targetCents: input.targetCents,
                    monthlyTargetCents: input.monthlyTargetCents,
                    targetDate: input.targetDate,
                    linkedAccountId: input.linkedAccountId,
                    notes: input.notes,
                  }
                : g
            ),
          };
        }
        const initialAmount = input.initialCurrentCents ?? 0;
        const goalId = `fin_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const created: FinancialGoal = {
          id: goalId,
          name: input.name,
          category: input.category,
          priority: input.priority,
          targetCents: input.targetCents,
          currentCents: initialAmount,
          monthlyTargetCents: input.monthlyTargetCents,
          targetDate: input.targetDate,
          linkedAccountId: input.linkedAccountId ?? null,
          notes: input.notes,
          createdAt: new Date().toISOString(),
        };
        const nextHistory = [...prev.goalHistory];
        if (initialAmount > 0) {
          nextHistory.unshift({
            id: `gh_${Date.now()}`,
            goalId,
            goalScope: 'financial',
            type: 'contribution',
            amountCents: initialAmount,
            date: getTodayIso(),
            accountId: input.linkedAccountId ?? null,
            note: 'Opening goal progress',
            createdAt: new Date().toISOString(),
          });
        }
        return {
          ...prev,
          financialGoals: [...prev.financialGoals, created],
          goalHistory: nextHistory,
        };
      });
    },
    [mutateLedger]
  );

  const deleteFinancialGoal = useCallback(
    (goalId: string) => {
      mutateLedger((prev) => ({
        ...prev,
        financialGoals: prev.financialGoals.filter((g) => g.id !== goalId),
        goalHistory: prev.goalHistory.filter((h) => h.goalId !== goalId),
      }));
    },
    [mutateLedger]
  );

  const recordGoalEntry = useCallback(
    (params: {
      goalId: string;
      goalScope: 'savings' | 'financial';
      type: 'contribution' | 'withdrawal';
      amountCents: number;
      date: string;
      accountId?: string | null;
      note?: string;
    }): { ok: boolean; error?: string } => {
      if (params.amountCents <= 0) {
        return { ok: false, error: 'Amount must be greater than zero.' };
      }

      const targetGoal =
        params.goalScope === 'savings'
          ? ledger.savingsGoals.find((g) => g.id === params.goalId)
          : ledger.financialGoals.find((g) => g.id === params.goalId);

      if (!targetGoal) {
        return { ok: false, error: 'Goal not found.' };
      }

      if (params.type === 'withdrawal' && params.amountCents > targetGoal.currentCents) {
        return {
          ok: false,
          error: 'Withdrawal cannot exceed the current saved amount in this goal.',
        };
      }

      const entry: GoalHistoryEntry = {
        id: `gh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        goalId: params.goalId,
        goalScope: params.goalScope,
        type: params.type,
        amountCents: params.amountCents,
        date: params.date,
        accountId: params.accountId ?? null,
        note: params.note,
        createdAt: new Date().toISOString(),
      };

      mutateLedger((prev) => {
        const delta =
          params.type === 'contribution' ? params.amountCents : -params.amountCents;

        return {
          ...prev,
          savingsGoals:
            params.goalScope === 'savings'
              ? prev.savingsGoals.map((g) =>
                  g.id === params.goalId
                    ? { ...g, currentCents: Math.max(0, g.currentCents + delta) }
                    : g
                )
              : prev.savingsGoals,
          financialGoals:
            params.goalScope === 'financial'
              ? prev.financialGoals.map((g) =>
                  g.id === params.goalId
                    ? { ...g, currentCents: Math.max(0, g.currentCents + delta) }
                    : g
                )
              : prev.financialGoals,
          goalHistory: [entry, ...prev.goalHistory],
        };
      });

      return { ok: true };
    },
    [ledger.financialGoals, ledger.savingsGoals, mutateLedger]
  );

  const saveRecurringRule = useCallback(
    (input: Omit<RecurringRule, 'id' | 'createdAt' | 'processedDates'> & { id?: string }) => {
      mutateLedger((prev) => {
        if (input.id) {
          return {
            ...prev,
            recurringRules: prev.recurringRules.map((r) =>
              r.id === input.id ? { ...r, ...input, id: r.id } : r
            ),
          };
        }
        const created: RecurringRule = {
          ...input,
          id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          processedDates: [],
          createdAt: new Date().toISOString(),
        };
        return { ...prev, recurringRules: [...prev.recurringRules, created] };
      });
    },
    [mutateLedger]
  );

  const deleteRecurringRule = useCallback(
    (ruleId: string) => {
      mutateLedger((prev) => ({
        ...prev,
        recurringRules: prev.recurringRules.filter((r) => r.id !== ruleId),
      }));
    },
    [mutateLedger]
  );

  const postRecurringOccurrence = useCallback(
    (ruleId: string, dateOverride?: string) => {
      mutateLedger((prev) => {
        const rule = prev.recurringRules.find((r) => r.id === ruleId);
        if (!rule) return prev;
        const postDate = dateOverride ?? rule.nextDueDate;

        // Deduplication check
        const alreadyExists =
          rule.processedDates.includes(postDate) ||
          prev.transactions.some(
            (tx) => tx.recurringRuleId === rule.id && tx.date === postDate
          );

        const nextDate = advanceDateByFrequency(postDate, rule.frequency);
        const nextStatus =
          rule.endDate && nextDate > rule.endDate ? 'completed' : rule.status;

        const nowIso = new Date().toISOString();
        const nextTransactions = alreadyExists
          ? prev.transactions
          : [
              {
                id: `tx_rec_${rule.id}_${postDate}`,
                type: rule.type,
                amountCents: rule.amountCents,
                date: postDate,
                accountId: rule.accountId,
                toAccountId: null,
                categoryId: rule.categoryId,
                subcategoryId: rule.subcategoryId ?? null,
                paymentMethod: rule.paymentMethod,
                description: rule.title,
                notes: rule.notes ?? 'Posted from recurring schedule',
                recurringRuleId: rule.id,
                createdAt: nowIso,
                updatedAt: nowIso,
              },
              ...prev.transactions,
            ].sort((a, b) => b.date.localeCompare(a.date));

        return {
          ...prev,
          transactions: nextTransactions,
          recurringRules: prev.recurringRules.map((r) =>
            r.id === ruleId
              ? {
                  ...r,
                  nextDueDate: nextDate,
                  status: nextStatus,
                  processedDates: Array.from(new Set([...r.processedDates, postDate])),
                }
              : r
          ),
        };
      });
    },
    [mutateLedger]
  );

  const skipRecurringOccurrence = useCallback(
    (ruleId: string) => {
      mutateLedger((prev) => {
        const rule = prev.recurringRules.find((r) => r.id === ruleId);
        if (!rule) return prev;
        const skippedDate = rule.nextDueDate;
        const nextDate = advanceDateByFrequency(skippedDate, rule.frequency);
        const nextStatus =
          rule.endDate && nextDate > rule.endDate ? 'completed' : rule.status;

        return {
          ...prev,
          recurringRules: prev.recurringRules.map((r) =>
            r.id === ruleId
              ? {
                  ...r,
                  nextDueDate: nextDate,
                  status: nextStatus,
                  processedDates: Array.from(new Set([...r.processedDates, skippedDate])),
                }
              : r
          ),
        };
      });
    },
    [mutateLedger]
  );

  const toggleRecurringPause = useCallback(
    (ruleId: string) => {
      mutateLedger((prev) => ({
        ...prev,
        recurringRules: prev.recurringRules.map((r) =>
          r.id === ruleId
            ? { ...r, status: r.status === 'paused' ? 'active' : 'paused' }
            : r
        ),
      }));
    },
    [mutateLedger]
  );

  const saveCategory = useCallback(
    (input: Omit<Category, 'id' | 'isDefault'> & { id?: string }) => {
      mutateLedger((prev) => {
        if (input.id) {
          return {
            ...prev,
            categories: prev.categories.map((c) =>
              c.id === input.id ? { ...c, ...input, id: c.id } : c
            ),
          };
        }
        const created: Category = {
          ...input,
          id: `cat_custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          isDefault: false,
        };
        return { ...prev, categories: [...prev.categories, created] };
      });
    },
    [mutateLedger]
  );

  const deleteCategory = useCallback(
    (categoryId: string): { ok: boolean; error?: string } => {
      const hasChildren = ledger.categories.some((c) => c.parentId === categoryId);
      if (hasChildren) {
        return {
          ok: false,
          error: 'Delete or reassign subcategories first before removing this parent category.',
        };
      }
      const usedInTx = ledger.transactions.some(
        (tx) => tx.categoryId === categoryId || tx.subcategoryId === categoryId
      );
      const usedInBudgets = ledger.budgets.some((b) => b.categoryId === categoryId);
      const usedInRecurring = ledger.recurringRules.some(
        (r) => r.categoryId === categoryId || r.subcategoryId === categoryId
      );
      if (usedInTx || usedInBudgets || usedInRecurring) {
        return {
          ok: false,
          error:
            'This category is referenced by existing transactions, budgets, or recurring rules. Archive it instead.',
        };
      }
      mutateLedger((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== categoryId),
      }));
      return { ok: true };
    },
    [ledger.budgets, ledger.categories, ledger.recurringRules, ledger.transactions, mutateLedger]
  );

  const exportBackupJson = useCallback(() => {
    return JSON.stringify(ledger, null, 2);
  }, [ledger]);

  const importBackupJson = useCallback(
    (jsonText: string): { ok: boolean; error?: string; summary?: string } => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<SpendwiseLedger>;
        if (!parsed || typeof parsed !== 'object') {
          return { ok: false, error: 'Invalid backup file format.' };
        }
        if (!Array.isArray(parsed.accounts) || !Array.isArray(parsed.transactions)) {
          return {
            ok: false,
            error: 'Backup JSON must contain valid accounts and transactions arrays.',
          };
        }
        const restored: SpendwiseLedger = {
          schemaVersion: 1,
          edition,
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
          accounts: parsed.accounts,
          categories:
            Array.isArray(parsed.categories) && parsed.categories.length > 0
              ? parsed.categories
              : DEFAULT_CATEGORIES.map((c) => ({ ...c })),
          transactions: parsed.transactions,
          budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
          savingsGoals: Array.isArray(parsed.savingsGoals) ? parsed.savingsGoals : [],
          financialGoals: Array.isArray(parsed.financialGoals)
            ? parsed.financialGoals
            : [],
          goalHistory: Array.isArray(parsed.goalHistory) ? parsed.goalHistory : [],
          recurringRules: Array.isArray(parsed.recurringRules)
            ? parsed.recurringRules
            : [],
          lastUpdatedAt: new Date().toISOString(),
        };
        setLedger(restored);
        return {
          ok: true,
          summary: `Restored ${restored.accounts.length} accounts and ${restored.transactions.length} transactions.`,
        };
      } catch {
        return { ok: false, error: 'Could not parse JSON backup file.' };
      }
    },
    [edition]
  );

  const accountBalances = useMemo(
    () =>
      computeAccountBalances(
        ledger.accounts,
        ledger.transactions,
        ledger.goalHistory
      ),
    [ledger.accounts, ledger.transactions, ledger.goalHistory]
  );

  const consolidatedTotals = useMemo(
    () => computeConsolidatedTotals(ledger.accounts, accountBalances),
    [ledger.accounts, accountBalances]
  );

  const value: LedgerContextValue = {
    edition: IS_DEMO_ONLY ? 'demo' : edition,
    ledger,
    accountBalances,
    consolidatedTotals,
    switchEdition,
    resetDemoData,
    clearPersonalData,
    demoResetConfirmOpen,
    demoResetNotice,
    requestDemoReset,
    cancelDemoReset,
    confirmDemoReset,
    dismissDemoResetNotice,
    updateSettings,
    saveAccount,
    toggleArchiveAccount,
    deleteAccount,
    saveTransaction,
    deleteTransaction,
    saveBudget,
    deleteBudget,
    saveSavingsGoal,
    deleteSavingsGoal,
    saveFinancialGoal,
    deleteFinancialGoal,
    recordGoalEntry,
    saveRecurringRule,
    deleteRecurringRule,
    postRecurringOccurrence,
    skipRecurringOccurrence,
    toggleRecurringPause,
    saveCategory,
    deleteCategory,
    exportBackupJson,
    importBackupJson,
  };

  return <LedgerContext.Provider value={value}>{children}</LedgerContext.Provider>;
};

export function useLedger(): LedgerContextValue {
  const ctx = useContext(LedgerContext);
  if (!ctx) {
    throw new Error('useLedger must be used inside LedgerProvider');
  }
  return ctx;
}
