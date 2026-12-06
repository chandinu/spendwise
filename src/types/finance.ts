export type Edition = 'personal' | 'demo';

export type CurrencyCode =
  | 'LKR'
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'INR'
  | 'AUD'
  | 'SGD'
  | 'JPY'
  | 'CAD';

export type DateFormatOption =
  | 'YYYY-MM-DD'
  | 'DD/MM/YYYY'
  | 'MM/DD/YYYY'
  | 'DD MMM YYYY';

export type NumberLocaleOption = 'en-US' | 'en-IN' | 'de-DE';

export type ThemeMode = 'dark' | 'light';

export type AccountType =
  | 'cash'
  | 'bank'
  | 'savings'
  | 'wallet'
  | 'credit'
  | 'custom';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  institution?: string;
  openingBalanceCents: number;
  includeInNetWorth: boolean;
  archived: boolean;
  notes?: string;
  createdAt: string;
}

export type CategoryKind = 'income' | 'expense';

export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  parentId: string | null;
  color: string;
  isDefault: boolean;
  archived: boolean;
}

export type TransactionType = 'income' | 'expense' | 'transfer';

export type PaymentMethod =
  | 'Bank Transfer'
  | 'Debit Card'
  | 'Credit Card'
  | 'Cash'
  | 'Digital Wallet'
  | 'Auto-Debit'
  | 'Other';

export interface Transaction {
  id: string;
  type: TransactionType;
  amountCents: number; // Always positive integer minor units
  date: string; // ISO YYYY-MM-DD
  accountId: string;
  toAccountId?: string | null; // Required when type === 'transfer'
  categoryId?: string | null; // Parent or child category id for income/expense
  subcategoryId?: string | null;
  paymentMethod: PaymentMethod;
  description: string;
  notes?: string;
  recurringRuleId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  name: string;
  categoryId: string | null; // null = Overall monthly budget
  month: string; // YYYY-MM
  limitCents: number;
  alertThresholdPercent: number; // e.g., 80
  notes?: string;
  createdAt: string;
}

export interface GoalHistoryEntry {
  id: string;
  goalId: string;
  goalScope: 'savings' | 'financial';
  type: 'contribution' | 'withdrawal';
  amountCents: number;
  date: string; // YYYY-MM-DD
  accountId?: string | null; // Account earmarked / adjusted
  note?: string;
  createdAt: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetCents: number;
  currentCents: number;
  targetDate: string; // YYYY-MM-DD
  linkedAccountId?: string | null;
  notes?: string;
  createdAt: string;
}

export type FinancialGoalCategory =
  | 'emergency_fund'
  | 'major_purchase'
  | 'education'
  | 'travel'
  | 'debt_repayment'
  | 'retirement'
  | 'custom';

export type GoalPriority = 'high' | 'medium' | 'low';

export interface FinancialGoal {
  id: string;
  name: string;
  category: FinancialGoalCategory;
  priority: GoalPriority;
  targetCents: number;
  currentCents: number;
  monthlyTargetCents: number;
  targetDate: string; // YYYY-MM-DD
  linkedAccountId?: string | null;
  notes?: string;
  createdAt: string;
}

export type RecurrenceFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type RecurringStatus = 'active' | 'paused' | 'completed';

export interface RecurringRule {
  id: string;
  title: string;
  type: 'income' | 'expense';
  amountCents: number;
  frequency: RecurrenceFrequency;
  startDate: string; // YYYY-MM-DD
  endDate?: string | null;
  nextDueDate: string; // YYYY-MM-DD
  accountId: string;
  categoryId: string;
  subcategoryId?: string | null;
  paymentMethod: PaymentMethod;
  notes?: string;
  autoPost: boolean;
  status: RecurringStatus;
  processedDates: string[]; // Deduplication guard: ISO YYYY-MM-DD dates already posted/skipped
  createdAt: string;
}

export interface AppSettings {
  currency: CurrencyCode;
  dateFormat: DateFormatOption;
  numberLocale: NumberLocaleOption;
  theme: ThemeMode;
  budgetAlertDefault: number;
}

export interface SpendwiseLedger {
  schemaVersion: number;
  edition: Edition;
  settings: AppSettings;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  financialGoals: FinancialGoal[];
  goalHistory: GoalHistoryEntry[];
  recurringRules: RecurringRule[];
  lastUpdatedAt: string;
}

export type ActiveModule =
  | 'dashboard'
  | 'transactions'
  | 'accounts'
  | 'budgets'
  | 'savings'
  | 'goals'
  | 'analytics'
  | 'recurring'
  | 'categories'
  | 'settings';
