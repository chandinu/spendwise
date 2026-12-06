import {
  Account,
  Budget,
  Category,
  GoalHistoryEntry,
  RecurrenceFrequency,
  RecurringRule,
  SpendwiseLedger,
  Transaction,
} from '../types/finance';
import { getMonthDateRange, getMonthKey, getTodayIso, shiftMonthKey } from './money';

export interface ComputedAccountBalance {
  accountId: string;
  rawBalanceCents: number;
  allocatedToGoalsCents: number;
  availableBalanceCents: number;
  transactionCount: number;
  monthlyNetCents: number;
}

export interface PeriodSummary {
  incomeCents: number;
  expenseCents: number;
  transferVolumeCents: number;
  netCashFlowCents: number;
  savingsRatePercent: number;
  transactionCount: number;
}

export interface MonthlyComparisonPoint {
  monthKey: string;
  incomeCents: number;
  expenseCents: number;
  netCashFlowCents: number;
  endingBalanceCents: number;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  categoryName: string;
  color: string;
  amountCents: number;
  percent: number;
  transactionCount: number;
}

export interface BudgetStatus {
  budget: Budget;
  categoryName: string;
  categoryColor: string;
  spentCents: number;
  remainingCents: number;
  utilisationPercent: number;
  status: 'on-track' | 'warning' | 'over';
}

export function computeAccountBalances(
  accounts: Account[],
  transactions: Transaction[],
  goalHistory: GoalHistoryEntry[],
  currentMonthKey: string = getMonthKey(getTodayIso())
): Record<string, ComputedAccountBalance> {
  const result: Record<string, ComputedAccountBalance> = {};

  for (const acc of accounts) {
    result[acc.id] = {
      accountId: acc.id,
      rawBalanceCents: acc.openingBalanceCents,
      allocatedToGoalsCents: 0,
      availableBalanceCents: acc.openingBalanceCents,
      transactionCount: 0,
      monthlyNetCents: 0,
    };
  }

  for (const tx of transactions) {
    const inCurrentMonth = getMonthKey(tx.date) === currentMonthKey;

    if (tx.type === 'income') {
      const target = result[tx.accountId];
      if (target) {
        target.rawBalanceCents += tx.amountCents;
        target.transactionCount += 1;
        if (inCurrentMonth) target.monthlyNetCents += tx.amountCents;
      }
    } else if (tx.type === 'expense') {
      const target = result[tx.accountId];
      if (target) {
        target.rawBalanceCents -= tx.amountCents;
        target.transactionCount += 1;
        if (inCurrentMonth) target.monthlyNetCents -= tx.amountCents;
      }
    } else if (tx.type === 'transfer') {
      const from = result[tx.accountId];
      const to = tx.toAccountId ? result[tx.toAccountId] : undefined;
      if (from) {
        from.rawBalanceCents -= tx.amountCents;
        from.transactionCount += 1;
        if (inCurrentMonth) from.monthlyNetCents -= tx.amountCents;
      }
      if (to && tx.toAccountId !== tx.accountId) {
        to.rawBalanceCents += tx.amountCents;
        to.transactionCount += 1;
        if (inCurrentMonth) to.monthlyNetCents += tx.amountCents;
      }
    }
  }

  for (const entry of goalHistory) {
    if (!entry.accountId) continue;
    const acc = result[entry.accountId];
    if (!acc) continue;
    if (entry.type === 'contribution') {
      acc.allocatedToGoalsCents += entry.amountCents;
    } else {
      acc.allocatedToGoalsCents = Math.max(0, acc.allocatedToGoalsCents - entry.amountCents);
    }
  }

  for (const id of Object.keys(result)) {
    const item = result[id];
    item.availableBalanceCents = item.rawBalanceCents - item.allocatedToGoalsCents;
  }

  return result;
}

export function computeConsolidatedTotals(
  accounts: Account[],
  balances: Record<string, ComputedAccountBalance>
) {
  let totalAssetsCents = 0;
  let totalLiabilitiesCents = 0;
  let totalAllocatedCents = 0;
  let netWorthCents = 0;

  for (const acc of accounts) {
    if (acc.archived) continue;
    const bal = balances[acc.id]?.rawBalanceCents ?? acc.openingBalanceCents;
    const alloc = balances[acc.id]?.allocatedToGoalsCents ?? 0;
    totalAllocatedCents += alloc;

    if (!acc.includeInNetWorth) continue;
    if (acc.type === 'credit' || bal < 0) {
      if (bal < 0) {
        totalLiabilitiesCents += Math.abs(bal);
      } else {
        totalAssetsCents += bal;
      }
      netWorthCents += bal;
    } else {
      totalAssetsCents += bal;
      netWorthCents += bal;
    }
  }

  return {
    totalAssetsCents,
    totalLiabilitiesCents,
    netWorthCents,
    totalAllocatedCents,
    availableBalanceCents: netWorthCents - totalAllocatedCents,
  };
}

/**
 * Strictly excludes internal transfers from income/expense totals.
 */
export function computePeriodSummary(
  transactions: Transaction[],
  startDate: string,
  endDate: string
): PeriodSummary {
  let incomeCents = 0;
  let expenseCents = 0;
  let transferVolumeCents = 0;
  let transactionCount = 0;

  for (const tx of transactions) {
    if (tx.date < startDate || tx.date > endDate) continue;
    transactionCount += 1;
    if (tx.type === 'income') {
      incomeCents += tx.amountCents;
    } else if (tx.type === 'expense') {
      expenseCents += tx.amountCents;
    } else if (tx.type === 'transfer') {
      transferVolumeCents += tx.amountCents;
    }
  }

  const netCashFlowCents = incomeCents - expenseCents;
  const savingsRatePercent =
    incomeCents > 0 ? Math.round((netCashFlowCents / incomeCents) * 1000) / 10 : 0;

  return {
    incomeCents,
    expenseCents,
    transferVolumeCents,
    netCashFlowCents,
    savingsRatePercent,
    transactionCount,
  };
}

export function computeMonthlySeries(
  accounts: Account[],
  transactions: Transaction[],
  monthsCount: number,
  endMonthKey: string = getMonthKey(getTodayIso())
): MonthlyComparisonPoint[] {
  const monthKeys: string[] = [];
  for (let i = monthsCount - 1; i >= 0; i--) {
    monthKeys.push(shiftMonthKey(endMonthKey, -i));
  }

  const activeNetWorthAccountIds = new Set(
    accounts.filter((a) => !a.archived && a.includeInNetWorth).map((a) => a.id)
  );

  let baselineOpeningCents = accounts
    .filter((a) => !a.archived && a.includeInNetWorth)
    .reduce((sum, a) => sum + a.openingBalanceCents, 0);

  const firstRangeStart = getMonthDateRange(monthKeys[0]).start;
  for (const tx of transactions) {
    if (tx.date >= firstRangeStart) continue;
    if (tx.type === 'income' && activeNetWorthAccountIds.has(tx.accountId)) {
      baselineOpeningCents += tx.amountCents;
    } else if (tx.type === 'expense' && activeNetWorthAccountIds.has(tx.accountId)) {
      baselineOpeningCents -= tx.amountCents;
    } else if (tx.type === 'transfer') {
      const fromIn = activeNetWorthAccountIds.has(tx.accountId);
      const toIn = tx.toAccountId ? activeNetWorthAccountIds.has(tx.toAccountId) : false;
      if (fromIn && !toIn) baselineOpeningCents -= tx.amountCents;
      if (!fromIn && toIn) baselineOpeningCents += tx.amountCents;
    }
  }

  let runningBalance = baselineOpeningCents;

  return monthKeys.map((mk) => {
    const { start, end } = getMonthDateRange(mk);
    const summary = computePeriodSummary(transactions, start, end);

    let netWorthDelta = 0;
    for (const tx of transactions) {
      if (tx.date < start || tx.date > end) continue;
      if (tx.type === 'income' && activeNetWorthAccountIds.has(tx.accountId)) {
        netWorthDelta += tx.amountCents;
      } else if (tx.type === 'expense' && activeNetWorthAccountIds.has(tx.accountId)) {
        netWorthDelta -= tx.amountCents;
      } else if (tx.type === 'transfer') {
        const fromIn = activeNetWorthAccountIds.has(tx.accountId);
        const toIn = tx.toAccountId ? activeNetWorthAccountIds.has(tx.toAccountId) : false;
        if (fromIn && !toIn) netWorthDelta -= tx.amountCents;
        if (!fromIn && toIn) netWorthDelta += tx.amountCents;
      }
    }
    runningBalance += netWorthDelta;

    return {
      monthKey: mk,
      incomeCents: summary.incomeCents,
      expenseCents: summary.expenseCents,
      netCashFlowCents: summary.netCashFlowCents,
      endingBalanceCents: runningBalance,
    };
  });
}

export function computeCategoryBreakdown(
  transactions: Transaction[],
  categories: Category[],
  startDate: string,
  endDate: string,
  kind: 'expense' | 'income'
): CategoryBreakdownItem[] {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const totals = new Map<string, { amountCents: number; count: number }>();

  let grandTotal = 0;

  for (const tx of transactions) {
    if (tx.type !== kind) continue;
    if (tx.date < startDate || tx.date > endDate) continue;

    const rawCat = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined;
    const parentCat = rawCat?.parentId ? categoryMap.get(rawCat.parentId) ?? rawCat : rawCat;
    const key = parentCat?.id ?? 'uncategorized';

    const existing = totals.get(key) ?? { amountCents: 0, count: 0 };
    existing.amountCents += tx.amountCents;
    existing.count += 1;
    totals.set(key, existing);
    grandTotal += tx.amountCents;
  }

  const items: CategoryBreakdownItem[] = [];
  for (const [catId, data] of totals.entries()) {
    const cat = categoryMap.get(catId);
    items.push({
      categoryId: catId,
      categoryName: cat?.name ?? 'Uncategorized',
      color: cat?.color ?? '#64748b',
      amountCents: data.amountCents,
      percent: grandTotal > 0 ? Math.round((data.amountCents / grandTotal) * 1000) / 10 : 0,
      transactionCount: data.count,
    });
  }

  return items.sort((a, b) => b.amountCents - a.amountCents);
}

export function computeBudgetStatuses(
  budgets: Budget[],
  transactions: Transaction[],
  categories: Category[],
  monthKey: string
): BudgetStatus[] {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const { start, end } = getMonthDateRange(monthKey);

  const monthExpenses = transactions.filter(
    (tx) => tx.type === 'expense' && tx.date >= start && tx.date <= end
  );

  return budgets
    .filter((b) => b.month === monthKey)
    .map((budget) => {
      let spentCents = 0;

      if (!budget.categoryId) {
        spentCents = monthExpenses.reduce((sum, tx) => sum + tx.amountCents, 0);
      } else {
        const matchingIds = new Set<string>([budget.categoryId]);
        for (const cat of categories) {
          if (cat.parentId === budget.categoryId) {
            matchingIds.add(cat.id);
          }
        }
        spentCents = monthExpenses
          .filter(
            (tx) =>
              (tx.categoryId && matchingIds.has(tx.categoryId)) ||
              (tx.subcategoryId && matchingIds.has(tx.subcategoryId))
          )
          .reduce((sum, tx) => sum + tx.amountCents, 0);
      }

      const remainingCents = budget.limitCents - spentCents;
      const utilisationPercent =
        budget.limitCents > 0
          ? Math.round((spentCents / budget.limitCents) * 1000) / 10
          : 0;

      let status: 'on-track' | 'warning' | 'over' = 'on-track';
      if (spentCents > budget.limitCents) {
        status = 'over';
      } else if (utilisationPercent >= budget.alertThresholdPercent) {
        status = 'warning';
      }

      const cat = budget.categoryId ? categoryMap.get(budget.categoryId) : undefined;

      return {
        budget,
        categoryName: cat?.name ?? 'All Expenses',
        categoryColor: cat?.color ?? '#10b981',
        spentCents,
        remainingCents,
        utilisationPercent,
        status,
      };
    })
    .sort((a, b) => b.utilisationPercent - a.utilisationPercent);
}

export function advanceDateByFrequency(
  isoDate: string,
  frequency: RecurrenceFrequency
): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (frequency === 'daily') {
    const dt = new Date(Date.UTC(y, m - 1, d + 1));
    return dt.toISOString().slice(0, 10);
  }
  if (frequency === 'weekly') {
    const dt = new Date(Date.UTC(y, m - 1, d + 7));
    return dt.toISOString().slice(0, 10);
  }
  if (frequency === 'monthly') {
    const targetMonth = m; // 0-indexed next month = m
    const targetYear = y + Math.floor(targetMonth / 12);
    const normMonth = targetMonth % 12;
    const maxDay = new Date(Date.UTC(targetYear, normMonth + 1, 0)).getUTCDate();
    const clampedDay = Math.min(d, maxDay);
    return `${targetYear}-${String(normMonth + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
  }
  // yearly
  const targetYear = y + 1;
  const maxDay = new Date(Date.UTC(targetYear, m, 0)).getUTCDate();
  const clampedDay = Math.min(d, maxDay);
  return `${targetYear}-${String(m).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

/**
 * Safely materializes due auto-post recurring rules without duplicating any date.
 */
export function processAutoRecurringRules(
  ledger: SpendwiseLedger,
  asOfDate: string = getTodayIso()
): { ledger: SpendwiseLedger; createdCount: number } {
  let createdCount = 0;
  const newTransactions: Transaction[] = [...ledger.transactions];
  const updatedRules: RecurringRule[] = ledger.recurringRules.map((rule) => {
    if (!rule.autoPost || rule.status !== 'active') return rule;

    let currentDue = rule.nextDueDate;
    const processed = new Set(rule.processedDates);
    let iterations = 0;

    while (currentDue <= asOfDate && iterations < 24) {
      iterations += 1;
      if (rule.endDate && currentDue > rule.endDate) {
        return {
          ...rule,
          nextDueDate: currentDue,
          status: 'completed',
          processedDates: Array.from(processed),
        };
      }

      const alreadyExists =
        processed.has(currentDue) ||
        newTransactions.some(
          (tx) => tx.recurringRuleId === rule.id && tx.date === currentDue
        );

      if (!alreadyExists) {
        const nowIso = new Date().toISOString();
        newTransactions.push({
          id: `tx_rec_${rule.id}_${currentDue}`,
          type: rule.type,
          amountCents: rule.amountCents,
          date: currentDue,
          accountId: rule.accountId,
          toAccountId: null,
          categoryId: rule.categoryId,
          subcategoryId: rule.subcategoryId ?? null,
          paymentMethod: rule.paymentMethod,
          description: rule.title,
          notes: rule.notes ? `${rule.notes} (Scheduled)` : 'Scheduled recurring entry',
          recurringRuleId: rule.id,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        createdCount += 1;
      }

      processed.add(currentDue);
      currentDue = advanceDateByFrequency(currentDue, rule.frequency);
    }

    const nextStatus =
      rule.endDate && currentDue > rule.endDate ? 'completed' : rule.status;

    return {
      ...rule,
      nextDueDate: currentDue,
      status: nextStatus,
      processedDates: Array.from(processed),
    };
  });

  if (createdCount === 0 && updatedRules.every((r, idx) => r === ledger.recurringRules[idx])) {
    return { ledger, createdCount: 0 };
  }

  return {
    ledger: {
      ...ledger,
      transactions: newTransactions.sort((a, b) => b.date.localeCompare(a.date)),
      recurringRules: updatedRules,
      lastUpdatedAt: new Date().toISOString(),
    },
    createdCount,
  };
}
