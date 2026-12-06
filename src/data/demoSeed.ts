import {
  Account,
  Budget,
  FinancialGoal,
  GoalHistoryEntry,
  RecurringRule,
  SavingsGoal,
  SpendwiseLedger,
  Transaction,
} from '../types/finance';
import {
  getCurrentMonthKey,
  getTodayIso,
  shiftMonthKey,
  toCents,
} from '../utils/money';
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from './defaults';

function clampDay(monthKey: string, day: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const maxDay = new Date(y, m, 0).getDate();
  const safe = Math.min(Math.max(1, day), maxDay);
  return `${monthKey}-${String(safe).padStart(2, '0')}`;
}

export function buildPublicDemoLedger(): SpendwiseLedger {
  const nowIso = new Date().toISOString();
  const todayIso = getTodayIso();
  const currentMonth = getCurrentMonthKey();
  const todayDay = Number(todayIso.slice(8, 10));

  const m0 = currentMonth;
  const m1 = shiftMonthKey(currentMonth, -1);
  const m2 = shiftMonthKey(currentMonth, -2);
  const m3 = shiftMonthKey(currentMonth, -3);
  const m4 = shiftMonthKey(currentMonth, -4);
  const m5 = shiftMonthKey(currentMonth, -5);

  const accounts: Account[] = [
    {
      id: 'demo_acc_checking',
      name: 'Commercial Bank Checking',
      type: 'bank',
      institution: 'Commercial Bank of Ceylon',
      openingBalanceCents: toCents(285000),
      includeInNetWorth: true,
      archived: false,
      notes: 'Primary salary & bill payment account',
      createdAt: nowIso,
    },
    {
      id: 'demo_acc_savings',
      name: 'Sampath Savings Vault',
      type: 'savings',
      institution: 'Sampath Bank',
      openingBalanceCents: toCents(640000),
      includeInNetWorth: true,
      archived: false,
      notes: 'High-yield personal reserve & emergency funds',
      createdAt: nowIso,
    },
    {
      id: 'demo_acc_wallet',
      name: 'FriMi Digital Wallet',
      type: 'wallet',
      institution: 'Nations Trust FriMi',
      openingBalanceCents: toCents(38500),
      includeInNetWorth: true,
      archived: false,
      notes: 'QR payments, utilities & ride hailing',
      createdAt: nowIso,
    },
    {
      id: 'demo_acc_cash',
      name: 'Cash Wallet',
      type: 'cash',
      institution: 'Physical Cash',
      openingBalanceCents: toCents(16500),
      includeInNetWorth: true,
      archived: false,
      notes: 'Day-to-day cash expenses & fresh markets',
      createdAt: nowIso,
    },
  ];

  const transactions: Transaction[] = [];
  const pushTx = (
    id: string,
    type: Transaction['type'],
    majorAmount: number,
    date: string,
    accountId: string,
    categoryId: string | null,
    description: string,
    paymentMethod: Transaction['paymentMethod'],
    toAccountId: string | null = null,
    subcategoryId: string | null = null,
    notes = ''
  ) => {
    transactions.push({
      id,
      type,
      amountCents: toCents(majorAmount),
      date,
      accountId,
      toAccountId,
      categoryId,
      subcategoryId,
      paymentMethod,
      description,
      notes,
      recurringRuleId: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  };

  // Historical months m5 -> m1 (5 complete past months)
  const historyMonths = [
    { key: m5, salary: 345000, freelance: 65000, rent: 75000, groceries: 48500, dining: 18400, fuel: 21000, utils: 14200, shopping: 22000, subs: 7900, health: 4500, saveTransfer: 85000 },
    { key: m4, salary: 345000, freelance: 48000, rent: 75000, groceries: 51200, dining: 22500, fuel: 19500, utils: 13800, shopping: 14500, subs: 7900, health: 11200, saveTransfer: 75000 },
    { key: m3, salary: 360000, freelance: 82000, rent: 75000, groceries: 49800, dining: 19200, fuel: 22400, utils: 15600, shopping: 31000, subs: 8400, health: 0, saveTransfer: 110000 },
    { key: m2, salary: 360000, freelance: 55000, rent: 75000, groceries: 53400, dining: 24800, fuel: 20500, utils: 14900, shopping: 18500, subs: 8400, health: 8900, saveTransfer: 90000 },
    { key: m1, salary: 360000, freelance: 94000, rent: 75000, groceries: 52100, dining: 21900, fuel: 23000, utils: 15200, shopping: 26400, subs: 8400, health: 6200, saveTransfer: 120000 },
  ];

  historyMonths.forEach((m, idx) => {
    pushTx(`demo_tx_${idx}_sal`, 'income', m.salary, clampDay(m.key, 1), 'demo_acc_checking', 'cat_inc_salary', 'Monthly Engineering Salary', 'Bank Transfer');
    pushTx(`demo_tx_${idx}_frl`, 'income', m.freelance, clampDay(m.key, 14), 'demo_acc_checking', 'cat_inc_freelance', 'Product Design Consulting', 'Bank Transfer');
    pushTx(`demo_tx_${idx}_div`, 'income', 12400 + idx * 900, clampDay(m.key, 21), 'demo_acc_savings', 'cat_inc_invest', 'Unit Trust Dividend Credit', 'Bank Transfer');
    pushTx(`demo_tx_${idx}_rnt`, 'expense', m.rent, clampDay(m.key, 2), 'demo_acc_checking', 'cat_exp_housing', 'Apartment Monthly Rent', 'Bank Transfer');
    pushTx(`demo_tx_${idx}_gro1`, 'expense', Math.round(m.groceries * 0.6), clampDay(m.key, 6), 'demo_acc_checking', 'cat_exp_groceries', 'Keells Super Weekly Provision', 'Debit Card', null, 'cat_exp_groceries_super');
    pushTx(`demo_tx_${idx}_gro2`, 'expense', Math.round(m.groceries * 0.4), clampDay(m.key, 19), 'demo_acc_cash', 'cat_exp_groceries', 'Fresh Produce & Market Run', 'Cash', null, 'cat_exp_groceries_fresh');
    pushTx(`demo_tx_${idx}_din`, 'expense', m.dining, clampDay(m.key, 11), 'demo_acc_wallet', 'cat_exp_dining', 'Coffee & Weekend Dining', 'Digital Wallet');
    pushTx(`demo_tx_${idx}_ful`, 'expense', m.fuel, clampDay(m.key, 15), 'demo_acc_checking', 'cat_exp_transport', 'Petrol Station Refill', 'Debit Card', null, 'cat_exp_transport_fuel');
    pushTx(`demo_tx_${idx}_utl`, 'expense', m.utils, clampDay(m.key, 17), 'demo_acc_wallet', 'cat_exp_utilities', 'CEB Electricity & SLT Fiber', 'Auto-Debit', null, 'cat_exp_utilities_elec');
    pushTx(`demo_tx_${idx}_shp`, 'expense', m.shopping, clampDay(m.key, 22), 'demo_acc_checking', 'cat_exp_shopping', 'Home & Desk Supplies', 'Debit Card');
    pushTx(`demo_tx_${idx}_sub`, 'expense', m.subs, clampDay(m.key, 24), 'demo_acc_checking', 'cat_exp_subs', 'Cloud Storage & Workspace Tools', 'Auto-Debit');
    if (m.health > 0) {
      pushTx(`demo_tx_${idx}_hlt`, 'expense', m.health, clampDay(m.key, 20), 'demo_acc_checking', 'cat_exp_health', 'Pharmacy & Dental Checkup', 'Debit Card');
    }
    pushTx(`demo_tx_${idx}_trf`, 'transfer', m.saveTransfer, clampDay(m.key, 25), 'demo_acc_checking', null, 'Monthly Savings Transfer', 'Bank Transfer', 'demo_acc_savings', null, 'Automated wealth allocation');
    pushTx(`demo_tx_${idx}_trfw`, 'transfer', 25000, clampDay(m.key, 5), 'demo_acc_checking', null, 'Top Up FriMi Wallet', 'Bank Transfer', 'demo_acc_wallet');
  });

  // Current Month (m0) realistic activity up to today
  const d1 = Math.min(todayDay, 1);
  const d2 = Math.min(todayDay, 2);
  const d3 = Math.min(todayDay, 3);
  const d4 = Math.min(todayDay, 4);
  const d5 = Math.min(todayDay, 5);
  const d6 = Math.min(todayDay, 6);

  pushTx('demo_cur_sal', 'income', 360000, clampDay(m0, d1), 'demo_acc_checking', 'cat_inc_salary', 'Monthly Engineering Salary', 'Bank Transfer');
  pushTx('demo_cur_rnt', 'expense', 75000, clampDay(m0, d2), 'demo_acc_checking', 'cat_exp_housing', 'Apartment Monthly Rent', 'Bank Transfer');
  pushTx('demo_cur_trfw', 'transfer', 30000, clampDay(m0, d2), 'demo_acc_checking', null, 'Top Up FriMi Digital Wallet', 'Bank Transfer', 'demo_acc_wallet');
  pushTx('demo_cur_gro1', 'expense', 26850, clampDay(m0, d3), 'demo_acc_checking', 'cat_exp_groceries', 'Cargills Food City Stock-up', 'Debit Card', null, 'cat_exp_groceries_super');
  pushTx('demo_cur_net', 'expense', 6900, clampDay(m0, d4), 'demo_acc_wallet', 'cat_exp_utilities', 'SLT Fiber Unlimited Plan', 'Auto-Debit', null, 'cat_exp_utilities_net');
  pushTx('demo_cur_din1', 'expense', 14600, clampDay(m0, d4), 'demo_acc_wallet', 'cat_exp_dining', 'Team Dinner at Ministry Square', 'Digital Wallet');
  pushTx('demo_cur_fuel', 'expense', 16500, clampDay(m0, d5), 'demo_acc_checking', 'cat_exp_transport', 'Lanka IOC Full Tank', 'Debit Card', null, 'cat_exp_transport_fuel');
  pushTx('demo_cur_gro2', 'expense', 9400, clampDay(m0, d5), 'demo_acc_cash', 'cat_exp_groceries', 'Weekend Organic Market', 'Cash', null, 'cat_exp_groceries_fresh');
  pushTx('demo_cur_din2', 'expense', 6800, clampDay(m0, d6), 'demo_acc_wallet', 'cat_exp_dining', 'Specialty Coffee & Pastries', 'Digital Wallet');
  pushTx('demo_cur_sub', 'expense', 8400, clampDay(m0, d6), 'demo_acc_checking', 'cat_exp_subs', 'Cloud & Productivity Suite', 'Auto-Debit');
  pushTx('demo_cur_trfs', 'transfer', 95000, clampDay(m0, d6), 'demo_acc_checking', null, 'Monthly Savings Transfer', 'Bank Transfer', 'demo_acc_savings');

  if (todayDay >= 10) {
    pushTx('demo_cur_frl', 'income', 78000, clampDay(m0, 10), 'demo_acc_checking', 'cat_inc_freelance', 'Design System Retainer', 'Bank Transfer');
  }
  if (todayDay >= 14) {
    pushTx('demo_cur_elec', 'expense', 9800, clampDay(m0, 14), 'demo_acc_wallet', 'cat_exp_utilities', 'CEB Monthly Electricity Bill', 'Auto-Debit', null, 'cat_exp_utilities_elec');
  }
  if (todayDay >= 18) {
    pushTx('demo_cur_shp', 'expense', 24500, clampDay(m0, 18), 'demo_acc_checking', 'cat_exp_shopping', 'Ergonomic Monitor Arm & Cables', 'Debit Card');
  }

  const budgets: Budget[] = [
    { id: 'demo_bdg_overall_m0', name: 'Monthly Spending Cap', categoryId: null, month: m0, limitCents: toCents(235000), alertThresholdPercent: 80, createdAt: nowIso },
    { id: 'demo_bdg_gro_m0', name: 'Groceries & Food', categoryId: 'cat_exp_groceries', month: m0, limitCents: toCents(55000), alertThresholdPercent: 80, createdAt: nowIso },
    { id: 'demo_bdg_din_m0', name: 'Dining & Coffee', categoryId: 'cat_exp_dining', month: m0, limitCents: toCents(20000), alertThresholdPercent: 80, createdAt: nowIso },
    { id: 'demo_bdg_trp_m0', name: 'Transport & Fuel', categoryId: 'cat_exp_transport', month: m0, limitCents: toCents(24000), alertThresholdPercent: 80, createdAt: nowIso },
    { id: 'demo_bdg_utl_m0', name: 'Utilities & Telecom', categoryId: 'cat_exp_utilities', month: m0, limitCents: toCents(18000), alertThresholdPercent: 85, createdAt: nowIso },
    // Prior month budgets for Budget History comparison
    { id: 'demo_bdg_overall_m1', name: 'Monthly Spending Cap', categoryId: null, month: m1, limitCents: toCents(235000), alertThresholdPercent: 80, createdAt: nowIso },
    { id: 'demo_bdg_gro_m1', name: 'Groceries & Food', categoryId: 'cat_exp_groceries', month: m1, limitCents: toCents(55000), alertThresholdPercent: 80, createdAt: nowIso },
    { id: 'demo_bdg_din_m1', name: 'Dining & Coffee', categoryId: 'cat_exp_dining', month: m1, limitCents: toCents(20000), alertThresholdPercent: 80, createdAt: nowIso },
  ];

  const savingsGoals: SavingsGoal[] = [
    {
      id: 'demo_sav_macbook',
      name: 'Workstation Upgrade Fund',
      targetCents: toCents(450000),
      currentCents: toCents(285000),
      targetDate: `${shiftMonthKey(m0, 4)}-15`,
      linkedAccountId: 'demo_acc_savings',
      notes: 'Saving monthly for next-gen developer laptop',
      createdAt: nowIso,
    },
    {
      id: 'demo_sav_home',
      name: 'Home Furnishing Reserve',
      targetCents: toCents(300000),
      currentCents: toCents(135000),
      targetDate: `${shiftMonthKey(m0, 6)}-01`,
      linkedAccountId: 'demo_acc_savings',
      notes: 'Living room & workspace upgrades',
      createdAt: nowIso,
    },
  ];

  const financialGoals: FinancialGoal[] = [
    {
      id: 'demo_fin_emerg',
      name: '6-Month Emergency Runway',
      category: 'emergency_fund',
      priority: 'high',
      targetCents: toCents(1200000),
      currentCents: toCents(780000),
      monthlyTargetCents: toCents(60000),
      targetDate: `${shiftMonthKey(m0, 7)}-01`,
      linkedAccountId: 'demo_acc_savings',
      notes: 'Covers 6 months of essential household expenses',
      createdAt: nowIso,
    },
    {
      id: 'demo_fin_edu',
      name: 'Postgraduate Certification',
      category: 'education',
      priority: 'medium',
      targetCents: toCents(520000),
      currentCents: toCents(260000),
      monthlyTargetCents: toCents(35000),
      targetDate: `${shiftMonthKey(m0, 8)}-01`,
      linkedAccountId: 'demo_acc_savings',
      notes: 'Executive systems architecture program',
      createdAt: nowIso,
    },
    {
      id: 'demo_fin_travel',
      name: 'Japan Autumn Trip',
      category: 'travel',
      priority: 'low',
      targetCents: toCents(680000),
      currentCents: toCents(190000),
      monthlyTargetCents: toCents(40000),
      targetDate: `${shiftMonthKey(m0, 11)}-10`,
      linkedAccountId: 'demo_acc_savings',
      notes: 'Flights, rail pass, and 10-day itinerary',
      createdAt: nowIso,
    },
    {
      id: 'demo_fin_debt',
      name: 'Vehicle Lease Early Payoff',
      category: 'debt_repayment',
      priority: 'high',
      targetCents: toCents(850000),
      currentCents: toCents(595000),
      monthlyTargetCents: toCents(55000),
      targetDate: `${shiftMonthKey(m0, 5)}-25`,
      linkedAccountId: 'demo_acc_checking',
      notes: 'Principal reduction to save remaining interest',
      createdAt: nowIso,
    },
  ];

  const goalHistory: GoalHistoryEntry[] = [
    { id: 'demo_gh_1', goalId: 'demo_sav_macbook', goalScope: 'savings', type: 'contribution', amountCents: toCents(95000), date: clampDay(m2, 25), accountId: 'demo_acc_savings', note: 'Initial allocation', createdAt: nowIso },
    { id: 'demo_gh_2', goalId: 'demo_sav_macbook', goalScope: 'savings', type: 'contribution', amountCents: toCents(190000), date: clampDay(m1, 25), accountId: 'demo_acc_savings', note: 'Freelance bonus allocation', createdAt: nowIso },
    { id: 'demo_gh_3', goalId: 'demo_sav_home', goalScope: 'savings', type: 'contribution', amountCents: toCents(135000), date: clampDay(m1, 26), accountId: 'demo_acc_savings', note: 'Monthly reserve', createdAt: nowIso },
    { id: 'demo_gh_4', goalId: 'demo_fin_emerg', goalScope: 'financial', type: 'contribution', amountCents: toCents(780000), date: clampDay(m3, 1), accountId: 'demo_acc_savings', note: 'Core emergency buffer consolidated', createdAt: nowIso },
    { id: 'demo_gh_5', goalId: 'demo_fin_edu', goalScope: 'financial', type: 'contribution', amountCents: toCents(260000), date: clampDay(m1, 15), accountId: 'demo_acc_savings', note: 'Tuition tranche 1', createdAt: nowIso },
    { id: 'demo_gh_6', goalId: 'demo_fin_travel', goalScope: 'financial', type: 'contribution', amountCents: toCents(190000), date: clampDay(m2, 10), accountId: 'demo_acc_savings', note: 'Early travel fund', createdAt: nowIso },
  ];

  const nextMonth = shiftMonthKey(m0, 1);
  const recurringRules: RecurringRule[] = [
    {
      id: 'demo_rec_salary',
      title: 'Monthly Engineering Salary',
      type: 'income',
      amountCents: toCents(360000),
      frequency: 'monthly',
      startDate: `${m5}-01`,
      endDate: null,
      nextDueDate: `${nextMonth}-01`,
      accountId: 'demo_acc_checking',
      categoryId: 'cat_inc_salary',
      paymentMethod: 'Bank Transfer',
      notes: 'Primary payroll deposit',
      autoPost: false,
      status: 'active',
      processedDates: [`${m0}-01`],
      createdAt: nowIso,
    },
    {
      id: 'demo_rec_rent',
      title: 'Apartment Monthly Rent',
      type: 'expense',
      amountCents: toCents(75000),
      frequency: 'monthly',
      startDate: `${m5}-02`,
      endDate: null,
      nextDueDate: `${nextMonth}-02`,
      accountId: 'demo_acc_checking',
      categoryId: 'cat_exp_housing',
      paymentMethod: 'Bank Transfer',
      notes: 'Landlord standing order',
      autoPost: false,
      status: 'active',
      processedDates: [`${m0}-02`],
      createdAt: nowIso,
    },
    {
      id: 'demo_rec_fiber',
      title: 'SLT Fiber Unlimited Plan',
      type: 'expense',
      amountCents: toCents(6900),
      frequency: 'monthly',
      startDate: `${m5}-04`,
      endDate: null,
      nextDueDate: `${nextMonth}-04`,
      accountId: 'demo_acc_wallet',
      categoryId: 'cat_exp_utilities',
      subcategoryId: 'cat_exp_utilities_net',
      paymentMethod: 'Auto-Debit',
      notes: 'Home broadband',
      autoPost: false,
      status: 'active',
      processedDates: [`${m0}-04`],
      createdAt: nowIso,
    },
    {
      id: 'demo_rec_cloud',
      title: 'Cloud & Productivity Suite',
      type: 'expense',
      amountCents: toCents(8400),
      frequency: 'monthly',
      startDate: `${m5}-24`,
      endDate: null,
      nextDueDate: todayDay >= 24 ? `${nextMonth}-24` : `${m0}-24`,
      accountId: 'demo_acc_checking',
      categoryId: 'cat_exp_subs',
      paymentMethod: 'Auto-Debit',
      notes: 'Workspace & backup subscriptions',
      autoPost: false,
      status: 'active',
      processedDates: [],
      createdAt: nowIso,
    },
  ];

  return {
    schemaVersion: 1,
    edition: 'demo',
    settings: { ...DEFAULT_SETTINGS },
    accounts,
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    transactions: transactions.sort((a, b) => b.date.localeCompare(a.date)),
    budgets,
    savingsGoals,
    financialGoals,
    goalHistory,
    recurringRules,
    lastUpdatedAt: nowIso,
  };
}
