import React, { useEffect, useState } from 'react';
import { useLedger } from '../context/LedgerContext';
import { PaymentMethod, Transaction, TransactionType } from '../types/finance';
import { formatNumberInput, getTodayIso, parseMoneyInput } from '../utils/money';
import { Modal } from './Modal';

const PAYMENT_METHODS: PaymentMethod[] = [
  'Bank Transfer',
  'Debit Card',
  'Credit Card',
  'Cash',
  'Digital Wallet',
  'Auto-Debit',
  'Other',
];

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  editingTransaction?: Transaction | null;
  defaultType?: TransactionType;
  defaultAccountId?: string;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  onClose,
  editingTransaction,
  defaultType = 'expense',
  defaultAccountId,
}) => {
  const { ledger, saveTransaction } = useLedger();
  const activeAccounts = ledger.accounts.filter((a) => !a.archived);

  const [type, setType] = useState<TransactionType>(defaultType);
  const [amountStr, setAmountStr] = useState('');
  const [date, setDate] = useState(getTodayIso());
  const [accountId, setAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Bank Transfer');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmountStr(formatNumberInput(editingTransaction.amountCents));
      setDate(editingTransaction.date);
      setAccountId(editingTransaction.accountId);
      setToAccountId(editingTransaction.toAccountId ?? '');
      setCategoryId(editingTransaction.categoryId ?? '');
      setSubcategoryId(editingTransaction.subcategoryId ?? '');
      setPaymentMethod(editingTransaction.paymentMethod);
      setDescription(editingTransaction.description);
      setNotes(editingTransaction.notes ?? '');
    } else {
      const initialType = defaultType;
      setType(initialType);
      setAmountStr('');
      setDate(getTodayIso());
      const firstAcc = defaultAccountId ?? activeAccounts[0]?.id ?? '';
      const secondAcc = activeAccounts.find((a) => a.id !== firstAcc)?.id ?? '';
      setAccountId(firstAcc);
      setToAccountId(secondAcc);
      const matchingCats = ledger.categories.filter(
        (c) =>
          !c.archived &&
          c.parentId === null &&
          c.kind === (initialType === 'income' ? 'income' : 'expense')
      );
      setCategoryId(matchingCats[0]?.id ?? '');
      setSubcategoryId('');
      setPaymentMethod('Bank Transfer');
      setDescription('');
      setNotes('');
    }
  }, [open, editingTransaction, defaultType, defaultAccountId]);

  const parentCategories = ledger.categories.filter(
    (c) =>
      !c.archived &&
      c.parentId === null &&
      c.kind === (type === 'income' ? 'income' : 'expense')
  );

  const subcategories = ledger.categories.filter(
    (c) => !c.archived && c.parentId === categoryId
  );

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    if (nextType !== 'transfer') {
      const cats = ledger.categories.filter(
        (c) => !c.archived && c.parentId === null && c.kind === nextType
      );
      setCategoryId(cats[0]?.id ?? '');
      setSubcategoryId('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (activeAccounts.length === 0) {
      setError('Please create an account first before logging a transaction.');
      return;
    }

    const cents = parseMoneyInput(amountStr);
    if (cents === null || cents <= 0) {
      setError('Enter a valid amount greater than zero.');
      return;
    }

    if (!accountId) {
      setError('Select a source account.');
      return;
    }

    if (type === 'transfer') {
      if (!toAccountId) {
        setError('Select a destination account for the transfer.');
        return;
      }
      if (toAccountId === accountId) {
        setError('Source and destination accounts must be different.');
        return;
      }
    } else if (!categoryId) {
      setError('Select a category.');
      return;
    }

    if (!description.trim()) {
      setError('Enter a short description for this entry.');
      return;
    }

    saveTransaction({
      id: editingTransaction?.id,
      type,
      amountCents: cents,
      date,
      accountId,
      toAccountId: type === 'transfer' ? toAccountId : null,
      categoryId: type === 'transfer' ? null : categoryId,
      subcategoryId: type === 'transfer' || !subcategoryId ? null : subcategoryId,
      paymentMethod,
      description: description.trim(),
      notes: notes.trim() || undefined,
      recurringRuleId: editingTransaction?.recurringRuleId ?? null,
    });

    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTransaction ? 'Edit Transaction' : 'Record Transaction'}
      subtitle={`Currency: ${ledger.settings.currency} · Transfers never inflate income or expenses`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Segmented Type Selector */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.06]">
          {(['expense', 'income', 'transfer'] as TransactionType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => handleTypeChange(t)}
              className={`py-2 px-3 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                type === t
                  ? t === 'income'
                    ? 'bg-emerald-600 text-white'
                    : t === 'transfer'
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-900 dark:bg-[#262c3a] text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {activeAccounts.length === 0 && (
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-600 dark:text-amber-300">
            No active accounts found. Visit the Accounts module first to add your cash, bank, or wallet account.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Amount ({ledger.settings.currency})
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              placeholder="0.00"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm font-mono-num text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm font-mono-num text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
            Description
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              type === 'transfer'
                ? 'e.g. Monthly Savings Transfer'
                : type === 'income'
                ? 'e.g. Monthly Salary'
                : 'e.g. Keells Super Groceries'
            }
            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              {type === 'transfer'
                ? 'From Account'
                : type === 'income'
                ? 'Deposit Into Account'
                : 'Paid From Account'}
            </label>
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            >
              <option value="">Select account...</option>
              {activeAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>
          </div>

          {type === 'transfer' ? (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                To Account
              </label>
              <select
                value={toAccountId}
                onChange={(e) => setToAccountId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="">Select destination...</option>
                {activeAccounts
                  .filter((a) => a.id !== accountId)
                  .map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setSubcategoryId('');
                }}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="">Select category...</option>
                {parentCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {type !== 'transfer' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Subcategory (Optional)
              </label>
              <select
                value={subcategoryId}
                onChange={(e) => setSubcategoryId(e.target.value)}
                disabled={subcategories.length === 0}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500 disabled:opacity-50"
              >
                <option value="">
                  {subcategories.length === 0 ? 'No subcategories' : 'None'}
                </option>
                {subcategories.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
            Notes (Optional)
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Receipt reference, context, or memo..."
            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500 resize-none"
          />
        </div>

        {error && (
          <p className="text-xs text-rose-500 font-medium" role="alert">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={activeAccounts.length === 0}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors disabled:opacity-50"
          >
            {editingTransaction ? 'Save Changes' : 'Save Transaction'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
