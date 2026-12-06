import { AppSettings, Category, SpendwiseLedger } from '../types/finance';

export const DEFAULT_SETTINGS: AppSettings = {
  currency: 'LKR',
  dateFormat: 'DD MMM YYYY',
  numberLocale: 'en-US',
  theme: 'dark',
  budgetAlertDefault: 80,
};

export const DEFAULT_CATEGORIES: Category[] = [
  // Income Categories
  { id: 'cat_inc_salary', name: 'Salary & Payroll', kind: 'income', parentId: null, color: '#10b981', isDefault: true, archived: false },
  { id: 'cat_inc_freelance', name: 'Freelance & Consulting', kind: 'income', parentId: null, color: '#14b8a6', isDefault: true, archived: false },
  { id: 'cat_inc_invest', name: 'Investments & Dividends', kind: 'income', parentId: null, color: '#0ea5e9', isDefault: true, archived: false },
  { id: 'cat_inc_other', name: 'Other Income', kind: 'income', parentId: null, color: '#6366f1', isDefault: true, archived: false },

  // Expense Parent Categories
  { id: 'cat_exp_housing', name: 'Housing & Rent', kind: 'expense', parentId: null, color: '#f59e0b', isDefault: true, archived: false },
  { id: 'cat_exp_groceries', name: 'Groceries & Food', kind: 'expense', parentId: null, color: '#10b981', isDefault: true, archived: false },
  { id: 'cat_exp_dining', name: 'Dining & Coffee', kind: 'expense', parentId: null, color: '#fb7185', isDefault: true, archived: false },
  { id: 'cat_exp_transport', name: 'Transport & Fuel', kind: 'expense', parentId: null, color: '#38bdf8', isDefault: true, archived: false },
  { id: 'cat_exp_utilities', name: 'Utilities & Telecom', kind: 'expense', parentId: null, color: '#8b5cf6', isDefault: true, archived: false },
  { id: 'cat_exp_health', name: 'Healthcare', kind: 'expense', parentId: null, color: '#ef4444', isDefault: true, archived: false },
  { id: 'cat_exp_education', name: 'Education', kind: 'expense', parentId: null, color: '#06b6d4', isDefault: true, archived: false },
  { id: 'cat_exp_shopping', name: 'Shopping & Gear', kind: 'expense', parentId: null, color: '#f97316', isDefault: true, archived: false },
  { id: 'cat_exp_subs', name: 'Subscriptions', kind: 'expense', parentId: null, color: '#a855f7', isDefault: true, archived: false },
  { id: 'cat_exp_travel', name: 'Travel & Leisure', kind: 'expense', parentId: null, color: '#14b8a6', isDefault: true, archived: false },

  // Expense Subcategories
  { id: 'cat_exp_utilities_elec', name: 'Electricity & Water', kind: 'expense', parentId: 'cat_exp_utilities', color: '#8b5cf6', isDefault: true, archived: false },
  { id: 'cat_exp_utilities_net', name: 'Fiber & Mobile Data', kind: 'expense', parentId: 'cat_exp_utilities', color: '#8b5cf6', isDefault: true, archived: false },
  { id: 'cat_exp_transport_fuel', name: 'Fuel', kind: 'expense', parentId: 'cat_exp_transport', color: '#38bdf8', isDefault: true, archived: false },
  { id: 'cat_exp_transport_rides', name: 'Ride Hailing & Transit', kind: 'expense', parentId: 'cat_exp_transport', color: '#38bdf8', isDefault: true, archived: false },
  { id: 'cat_exp_groceries_super', name: 'Supermarket', kind: 'expense', parentId: 'cat_exp_groceries', color: '#10b981', isDefault: true, archived: false },
  { id: 'cat_exp_groceries_fresh', name: 'Fresh Produce', kind: 'expense', parentId: 'cat_exp_groceries', color: '#10b981', isDefault: true, archived: false },
];

export function createEmptyPersonalLedger(): SpendwiseLedger {
  return {
    schemaVersion: 1,
    edition: 'personal',
    settings: { ...DEFAULT_SETTINGS },
    accounts: [],
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    transactions: [],
    budgets: [],
    savingsGoals: [],
    financialGoals: [],
    goalHistory: [],
    recurringRules: [],
    lastUpdatedAt: new Date().toISOString(),
  };
}
