import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  FolderTree,
  Landmark,
  LayoutDashboard,
  Menu,
  PiggyBank,
  Plus,
  RotateCcw,
  Settings,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { IS_DEMO_ONLY } from '../config/edition';
import { useLedger } from '../context/LedgerContext';
import { ActiveModule } from '../types/finance';
import { Modal } from './Modal';

interface NavItem {
  id: ActiveModule;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'core' | 'planning' | 'system';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'core' },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight, group: 'core' },
  { id: 'accounts', label: 'Accounts', icon: Landmark, group: 'core' },
  { id: 'budgets', label: 'Budgets', icon: Wallet, group: 'planning' },
  { id: 'savings', label: 'Savings Goals', icon: PiggyBank, group: 'planning' },
  { id: 'goals', label: 'Financial Goals', icon: Target, group: 'planning' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, group: 'planning' },
  { id: 'recurring', label: 'Recurring', icon: CalendarClock, group: 'system' },
  { id: 'categories', label: 'Categories', icon: FolderTree, group: 'system' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'system' },
];

interface AppShellProps {
  activeModule: ActiveModule;
  onSelectModule: (mod: ActiveModule) => void;
  onQuickAddTransaction: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeModule,
  onSelectModule,
  onQuickAddTransaction,
  children,
}) => {
  const {
    edition,
    switchEdition,
    ledger,
    demoResetConfirmOpen,
    demoResetNotice,
    requestDemoReset,
    cancelDemoReset,
    confirmDemoReset,
    dismissDemoResetNotice,
  } = useLedger();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeItem = NAV_ITEMS.find((n) => n.id === activeModule) ?? NAV_ITEMS[0];

  const handleNav = (id: ActiveModule) => {
    onSelectModule(id);
    setMobileMenuOpen(false);
  };

  const renderNavGroup = (group: NavItem['group'], heading: string) => (
    <div className="space-y-1">
      <div className="px-3 pb-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
        {heading}
      </div>
      {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
        const Icon = item.icon;
        const isActive = activeModule === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleNav(item.id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              isActive
                ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-white/[0.04]'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f6f7f9] dark:bg-[#12151c] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[248px] lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#161a23]">
        <div className="h-16 px-5 flex items-center border-b border-slate-200 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 flex items-center gap-2.5"
          >
            <span className="w-7 h-7 rounded-lg bg-emerald-600 flex items-center justify-center text-white text-xs font-bold">
              S
            </span>
            <span>Spendwise</span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          {renderNavGroup('core', 'Overview & Ledger')}
          {renderNavGroup('planning', 'Planning & Insights')}
          {renderNavGroup('system', 'Configuration')}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-white/[0.08] text-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span>Workspace</span>
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {edition === 'demo' ? 'Public Demo' : 'Personal'}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span>Currency</span>
            <span className="font-mono-num font-medium text-slate-700 dark:text-slate-200">
              {ledger.settings.currency}
            </span>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/70"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside className="w-72 max-w-[85vw] h-full bg-white dark:bg-[#161a23] border-r border-slate-200 dark:border-white/[0.08] flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-white/[0.08]">
              <span className="text-base font-bold text-slate-900 dark:text-white">
                Spendwise
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
              {renderNavGroup('core', 'Overview & Ledger')}
              {renderNavGroup('planning', 'Planning & Insights')}
              {renderNavGroup('system', 'Configuration')}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-[248px] flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb/Title — 1 Primary Action */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-white/[0.08] bg-white/95 dark:bg-[#12151c]/95 backdrop-blur-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 dark:text-slate-400">
                Spendwise
              </span>
              <span className="hidden sm:inline text-slate-400 dark:text-slate-600">/</span>
              <h1 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeItem.label}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onQuickAddTransaction}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Add Transaction</span>
          </button>
        </header>

        {/* Public Demo Isolation Notice */}
        {(IS_DEMO_ONLY || edition === 'demo') && (
          <div className="px-4 sm:px-6 lg:px-8 py-2.5 border-b border-amber-500/20 bg-amber-500/10 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 text-amber-800 dark:text-amber-200">
              <span className="font-semibold tracking-wide px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300">
                DEMO
              </span>
              <span>
                Public Demo Edition · Realistic LKR sample data isolated in your browser
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={requestDemoReset}
                className="inline-flex items-center gap-1.5 text-amber-800 dark:text-amber-200 hover:underline font-medium whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Demo Data
              </button>
              {!IS_DEMO_ONLY && (
                <>
                  <span className="text-amber-600/50" aria-hidden="true">
                    |
                  </span>
                  <button
                    type="button"
                    onClick={() => switchEdition('personal')}
                    className="text-amber-900 dark:text-white hover:underline font-semibold whitespace-nowrap"
                  >
                    Switch to Personal Edition
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Viewport Canvas */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-20 lg:pb-8 max-w-[1280px] w-full mx-auto">
          {demoResetNotice && (
            <div
              role="status"
              aria-live="polite"
              className="mb-5 px-4 py-3 rounded-lg bg-emerald-500/12 border border-emerald-500/25 text-xs text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-3"
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                {demoResetNotice}
              </span>
              <button
                type="button"
                onClick={dismissDemoResetNotice}
                aria-label="Dismiss notification"
                className="p-1 rounded hover:bg-emerald-500/15"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Reset Demo Confirmation Modal */}
      <Modal
        open={demoResetConfirmOpen}
        onClose={cancelDemoReset}
        title="Reset Demo Data"
        subtitle="Restore the original six-month fictional LKR sample dataset"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Any transactions, accounts, budgets, or goals you modified in this browser demo session will be replaced with the original six-month sample financial dataset.
          </p>
          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={cancelDemoReset}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDemoReset}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white"
            >
              Confirm Reset
            </button>
          </div>
        </div>
      </Modal>

      {/* Compact Mobile Bottom Navigation (<=15% mobile viewport cap) */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 border-t border-slate-200 dark:border-white/[0.08] bg-white/95 dark:bg-[#161a23]/95 backdrop-blur-sm grid grid-cols-5"
      >
        {[
          { id: 'dashboard' as ActiveModule, label: 'Home', icon: LayoutDashboard },
          { id: 'transactions' as ActiveModule, label: 'Ledger', icon: ArrowLeftRight },
          { id: 'accounts' as ActiveModule, label: 'Accounts', icon: Landmark },
          { id: 'budgets' as ActiveModule, label: 'Budgets', icon: Wallet },
          { id: 'analytics' as ActiveModule, label: 'Reports', icon: BarChart3 },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                isActive
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
