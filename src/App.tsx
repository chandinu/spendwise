import { useState } from 'react';
import { AppShell } from './components/AppShell';
import { TransactionModal } from './components/TransactionModal';
import { LedgerProvider } from './context/LedgerContext';
import { AccountsView } from './modules/AccountsView';
import { AnalyticsView } from './modules/AnalyticsView';
import { BudgetsView } from './modules/BudgetsView';
import { CategoriesView } from './modules/CategoriesView';
import { DashboardView } from './modules/DashboardView';
import { FinancialGoalsView } from './modules/FinancialGoalsView';
import { RecurringView } from './modules/RecurringView';
import { SavingsGoalsView } from './modules/SavingsGoalsView';
import { SettingsView } from './modules/SettingsView';
import { TransactionsView } from './modules/TransactionsView';
import { ActiveModule, Transaction, TransactionType } from './types/finance';

function SpendwiseWorkspace() {
  const [activeModule, setActiveModule] = useState<ActiveModule>('dashboard');
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [defaultTxType, setDefaultTxType] = useState<TransactionType>('expense');
  const [defaultTxAccountId, setDefaultTxAccountId] = useState<string | undefined>(
    undefined
  );

  const openNewTransaction = (
    type: TransactionType = 'expense',
    accountId?: string
  ) => {
    setEditingTx(null);
    setDefaultTxType(type);
    setDefaultTxAccountId(accountId);
    setTxModalOpen(true);
  };

  const openEditTransaction = (tx: Transaction) => {
    setEditingTx(tx);
    setDefaultTxType(tx.type);
    setDefaultTxAccountId(undefined);
    setTxModalOpen(true);
  };

  return (
    <AppShell
      activeModule={activeModule}
      onSelectModule={setActiveModule}
      onQuickAddTransaction={() => openNewTransaction('expense')}
    >
      {activeModule === 'dashboard' && (
        <DashboardView
          onNavigate={setActiveModule}
          onAddTransaction={() => openNewTransaction('expense')}
        />
      )}
      {activeModule === 'transactions' && (
        <TransactionsView
          onOpenNewTransaction={(t) => openNewTransaction(t ?? 'expense')}
          onEditTransaction={openEditTransaction}
        />
      )}
      {activeModule === 'accounts' && (
        <AccountsView
          onStartTransfer={(fromId) => openNewTransaction('transfer', fromId)}
        />
      )}
      {activeModule === 'budgets' && <BudgetsView />}
      {activeModule === 'savings' && <SavingsGoalsView />}
      {activeModule === 'goals' && <FinancialGoalsView />}
      {activeModule === 'analytics' && <AnalyticsView />}
      {activeModule === 'recurring' && <RecurringView />}
      {activeModule === 'categories' && <CategoriesView />}
      {activeModule === 'settings' && <SettingsView />}

      <TransactionModal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        editingTransaction={editingTx}
        defaultType={defaultTxType}
        defaultAccountId={defaultTxAccountId}
      />
    </AppShell>
  );
}

export default function App() {
  return (
    <LedgerProvider>
      <SpendwiseWorkspace />
    </LedgerProvider>
  );
}
