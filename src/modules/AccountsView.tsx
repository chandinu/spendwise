import React, { useState } from 'react';
import {
  Archive,
  ArrowLeftRight,
  Banknote,
  CreditCard,
  Landmark,
  Pencil,
  PiggyBank,
  Plus,
  Smartphone,
  Trash2,
  Wallet,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { useLedger } from '../context/LedgerContext';
import { Account, AccountType } from '../types/finance';
import { formatMoney, formatNumberInput, parseMoneyInput } from '../utils/money';

const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'bank', label: 'Bank Account' },
  { value: 'savings', label: 'Savings Account' },
  { value: 'cash', label: 'Cash' },
  { value: 'wallet', label: 'Digital Wallet' },
  { value: 'credit', label: 'Credit Card / Line' },
  { value: 'custom', label: 'Custom Account' },
];

function getAccountIcon(type: AccountType) {
  switch (type) {
    case 'cash':
      return Banknote;
    case 'savings':
      return PiggyBank;
    case 'wallet':
      return Smartphone;
    case 'credit':
      return CreditCard;
    case 'custom':
      return Wallet;
    case 'bank':
    default:
      return Landmark;
  }
}

interface AccountsViewProps {
  onStartTransfer: (fromAccountId: string) => void;
}

export const AccountsView: React.FC<AccountsViewProps> = ({ onStartTransfer }) => {
  const {
    ledger,
    accountBalances,
    consolidatedTotals,
    saveAccount,
    toggleArchiveAccount,
    deleteAccount,
  } = useLedger();

  const { currency, numberLocale } = ledger.settings;
  const [showArchived, setShowArchived] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [actionError, setActionError] = useState('');

  // Form state
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('bank');
  const [institution, setInstitution] = useState('');
  const [openingBalanceStr, setOpeningBalanceStr] = useState('0.00');
  const [includeInNetWorth, setIncludeInNetWorth] = useState(true);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const openCreate = () => {
    setEditing(null);
    setName('');
    setType('bank');
    setInstitution('');
    setOpeningBalanceStr('0.00');
    setIncludeInNetWorth(true);
    setNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (acc: Account) => {
    setEditing(acc);
    setName(acc.name);
    setType(acc.type);
    setInstitution(acc.institution ?? '');
    setOpeningBalanceStr(formatNumberInput(acc.openingBalanceCents));
    setIncludeInNetWorth(acc.includeInNetWorth);
    setNotes(acc.notes ?? '');
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!name.trim()) {
      setFormError('Account name is required.');
      return;
    }
    const cents = parseMoneyInput(openingBalanceStr, {
      allowZero: true,
      allowNegative: true,
    });
    if (cents === null) {
      setFormError('Enter a valid opening balance.');
      return;
    }

    saveAccount({
      id: editing?.id,
      name: name.trim(),
      type,
      institution: institution.trim() || undefined,
      openingBalanceCents: cents,
      includeInNetWorth,
      archived: editing?.archived ?? false,
      notes: notes.trim() || undefined,
    });
    setModalOpen(false);
  };

  const visibleAccounts = ledger.accounts.filter((a) =>
    showArchived ? true : !a.archived
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Financial Accounts
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Consolidated view across cash, bank accounts, savings vaults, and digital wallets
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/[0.1] text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.04]"
          >
            {showArchived ? 'Hide Archived' : 'Show Archived'}
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Account
          </button>
        </div>
      </div>

      {/* Consolidated Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Net Worth</p>
          <p className="mt-2 text-xl font-semibold font-mono-num text-slate-900 dark:text-white">
            {formatMoney(consolidatedTotals.netWorthCents, currency, numberLocale)}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Assets</p>
          <p className="mt-2 text-xl font-semibold font-mono-num text-emerald-600 dark:text-emerald-400">
            {formatMoney(consolidatedTotals.totalAssetsCents, currency, numberLocale)}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Allocated to Goals</p>
          <p className="mt-2 text-xl font-semibold font-mono-num text-teal-600 dark:text-teal-400">
            {formatMoney(consolidatedTotals.totalAllocatedCents, currency, numberLocale)}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Available Unallocated</p>
          <p className="mt-2 text-xl font-semibold font-mono-num text-slate-900 dark:text-white">
            {formatMoney(consolidatedTotals.availableBalanceCents, currency, numberLocale)}
          </p>
        </div>
      </div>

      {actionError && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-500 flex items-center justify-between">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError('')}
            className="font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Account Cards */}
      {visibleAccounts.length === 0 ? (
        <div className="p-10 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] text-center space-y-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No accounts configured yet. Add your cash wallet, bank account, or digital wallet to begin.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" /> Create First Account
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleAccounts.map((acc) => {
            const Icon = getAccountIcon(acc.type);
            const bal = accountBalances[acc.id] ?? {
              rawBalanceCents: acc.openingBalanceCents,
              allocatedToGoalsCents: 0,
              availableBalanceCents: acc.openingBalanceCents,
              transactionCount: 0,
              monthlyNetCents: 0,
            };
            const typeLabel =
              ACCOUNT_TYPES.find((t) => t.value === acc.type)?.label ?? 'Account';

            return (
              <div
                key={acc.id}
                className={`p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] space-y-4 ${
                  acc.archived ? 'opacity-65' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {acc.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {typeLabel}
                        {acc.institution ? ` · ${acc.institution}` : ''}
                        {acc.archived ? ' · Archived' : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!acc.archived && ledger.accounts.filter((a) => !a.archived).length > 1 && (
                      <button
                        type="button"
                        onClick={() => onStartTransfer(acc.id)}
                        title="Transfer from this account"
                        className="p-1.5 rounded text-slate-500 hover:text-sky-500 hover:bg-sky-500/10"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(acc)}
                      title="Edit account"
                      className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleArchiveAccount(acc.id)}
                      title={acc.archived ? 'Restore account' : 'Archive account'}
                      className="p-1.5 rounded text-slate-500 hover:text-amber-500 hover:bg-amber-500/10"
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = deleteAccount(acc.id);
                        if (!res.ok && res.error) setActionError(res.error);
                      }}
                      title="Delete account"
                      className="p-1.5 rounded text-slate-500 hover:text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-4 pt-2 border-t border-slate-200 dark:border-white/[0.06]">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Current Balance
                    </p>
                    <p
                      className={`text-xl font-semibold font-mono-num mt-0.5 ${
                        bal.rawBalanceCents < 0
                          ? 'text-rose-500'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {formatMoney(bal.rawBalanceCents, currency, numberLocale)}
                    </p>
                  </div>
                  <div className="text-right text-xs font-mono-num space-y-0.5">
                    <p className="text-slate-500 dark:text-slate-400">
                      Available:{' '}
                      <span className="text-slate-800 dark:text-slate-200">
                        {formatMoney(bal.availableBalanceCents, currency, numberLocale)}
                      </span>
                    </p>
                    <p
                      className={
                        bal.monthlyNetCents >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-500'
                      }
                    >
                      This month:{' '}
                      {formatMoney(bal.monthlyNetCents, currency, numberLocale, {
                        showSign: true,
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{bal.transactionCount} transactions</span>
                  <span>
                    {acc.includeInNetWorth ? 'Included in net worth' : 'Excluded from net worth'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Account Form Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Account' : 'Add Financial Account'}
        subtitle="Track cash, bank accounts, savings vaults, digital wallets, or custom accounts"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Account Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Commercial Bank Checking"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Account Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as AccountType)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
              >
                {ACCOUNT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Opening Balance ({currency})
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={openingBalanceStr}
                onChange={(e) => setOpeningBalanceStr(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm font-mono-num text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Institution / Provider (Optional)
            </label>
            <input
              type="text"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="e.g. Sampath Bank, FriMi, Cash"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeInNetWorth}
              onChange={(e) => setIncludeInNetWorth(e.target.checked)}
              className="rounded border-slate-400 text-emerald-600 focus:ring-emerald-500"
            />
            Include this account in consolidated Net Worth & Total Balance
          </label>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Account purpose or reference"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {formError && (
            <p className="text-xs text-rose-500 font-medium" role="alert">
              {formError}
            </p>
          )}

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
              {editing ? 'Save Account' : 'Create Account'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
