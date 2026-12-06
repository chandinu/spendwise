import React, { useRef, useState } from 'react';
import {
  Download,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { IS_DEMO_ONLY } from '../config/edition';
import { useLedger } from '../context/LedgerContext';
import {
  CurrencyCode,
  DateFormatOption,
  NumberLocaleOption,
  ThemeMode,
} from '../types/finance';
import { CURRENCIES, formatMoney, fromCents, toCents } from '../utils/money';

export const SettingsView: React.FC = () => {
  const {
    edition,
    ledger,
    switchEdition,
    requestDemoReset,
    clearPersonalData,
    updateSettings,
    exportBackupJson,
    importBackupJson,
  } = useLedger();

  const { settings } = ledger;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState('');

  const handleDownloadJson = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spendwise-${edition}-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage({ ok: true, text: 'JSON backup downloaded.' });
  };

  const handleExportAllCsv = () => {
    const accMap = new Map(ledger.accounts.map((a) => [a.id, a.name]));
    const catMap = new Map(ledger.categories.map((c) => [c.id, c.name]));
    const header = [
      'Date',
      'Type',
      'Description',
      'Category',
      'Account',
      'To Account',
      'Payment Method',
      `Amount (${settings.currency})`,
      'Notes',
    ].join(',');
    const rows = ledger.transactions.map((tx) =>
      [
        tx.date,
        tx.type,
        tx.description,
        tx.categoryId ? catMap.get(tx.categoryId) ?? '' : '',
        accMap.get(tx.accountId) ?? '',
        tx.toAccountId ? accMap.get(tx.toAccountId) ?? '' : '',
        tx.paymentMethod,
        fromCents(tx.amountCents).toFixed(2),
        tx.notes ?? '',
      ]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spendwise-${edition}-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage({ ok: true, text: 'Transactions CSV exported.' });
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importBackupJson(text);
      if (res.ok) {
        setStatusMessage({ ok: true, text: res.summary ?? 'Backup restored.' });
      } else {
        setStatusMessage({ ok: false, text: res.error ?? 'Restore failed.' });
      }
    } catch {
      setStatusMessage({ ok: false, text: 'Unable to read selected file.' });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmClearPersonal = () => {
    if (clearConfirmText.trim().toUpperCase() !== 'CLEAR') return;
    clearPersonalData();
    setClearModalOpen(false);
    setClearConfirmText('');
    setStatusMessage({ ok: true, text: 'Personal edition ledger cleared cleanly.' });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
          Settings & Data Management
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Regional currency formatting, appearance, isolated edition switching, backups, and data controls
        </p>
      </div>

      {statusMessage && (
        <div
          className={`p-3.5 rounded-lg border text-xs flex items-center justify-between ${
            statusMessage.ok
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/20 text-rose-500'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Currency & Regional Formatting */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] space-y-5">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Currency & Regional Formats
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Default is LKR. Changing display currency updates formatting without altering historical recorded amounts.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Display Currency
            </label>
            <select
              value={settings.currency}
              onChange={(e) =>
                updateSettings({ currency: e.target.value as CurrencyCode })
              }
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Date Format
            </label>
            <select
              value={settings.dateFormat}
              onChange={(e) =>
                updateSettings({ dateFormat: e.target.value as DateFormatOption })
              }
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm font-mono-num"
            >
              <option value="DD MMM YYYY">DD MMM YYYY (06 Dec 2026)</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD (2026-12-06)</option>
              <option value="DD/MM/YYYY">DD/MM/YYYY (06/12/2026)</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY (12/06/2026)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Number Grouping Format
            </label>
            <select
              value={settings.numberLocale}
              onChange={(e) =>
                updateSettings({ numberLocale: e.target.value as NumberLocaleOption })
              }
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm font-mono-num"
            >
              <option value="en-US">1,234,567.89 (Standard)</option>
              <option value="en-IN">12,34,567.89 (South Asian)</option>
              <option value="de-DE">1.234.567,89 (European)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Default Budget Alert Threshold (%)
            </label>
            <input
              type="number"
              min={10}
              max={100}
              value={settings.budgetAlertDefault}
              onChange={(e) =>
                updateSettings({
                  budgetAlertDefault: Math.max(
                    10,
                    Math.min(100, Number(e.target.value) || 80)
                  ),
                })
              }
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm font-mono-num"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-200 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-4 text-xs">
          <span className="text-slate-500 dark:text-slate-400">Preview format:</span>
          <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
            {formatMoney(toCents(125450.75), settings.currency, settings.numberLocale)}
          </span>
        </div>
      </section>

      {/* Theme Preferences */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Interface Theme
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Spendwise defaults to charcoal dark mode for high-contrast financial readability
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.06]">
          {(['dark', 'light'] as ThemeMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => updateSettings({ theme: mode })}
              className={`px-4 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
                settings.theme === mode
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </section>

      {/* Edition Isolation & Public Demo Controls */}
      {IS_DEMO_ONLY ? (
        <section className="p-6 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Demo Session Management
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Your changes are stored locally inside your own browser session using fictional LKR sample data. No registration or backend database is used.
              </p>
            </div>
            <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={requestDemoReset}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo Data
            </button>
          </div>
        </section>
      ) : (
        <section className="p-6 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Workspace Edition (Personal vs. Public Demo)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Personal Edition and Public Demo Edition store data under completely separate local storage keys so sample figures never touch personal records.
              </p>
            </div>
            <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => switchEdition('personal')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                edition === 'personal'
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.04]'
              }`}
            >
              Personal Edition
            </button>
            <button
              type="button"
              onClick={() => switchEdition('demo')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                edition === 'demo'
                  ? 'bg-amber-600 border-amber-600 text-white'
                  : 'border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.04]'
              }`}
            >
              Public Demo Edition
            </button>
            {edition === 'demo' && (
              <button
                type="button"
                onClick={requestDemoReset}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-amber-500/30 text-amber-600 dark:text-amber-300 text-xs font-medium hover:bg-amber-500/10"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Demo Data
              </button>
            )}
          </div>
        </section>
      )}

      {/* Export, Backup & Clear Controls */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Backup, Export & Reset Controls
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            All records stay locally on your browser device. Export JSON backups regularly or migrate data safely.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 dark:bg-[#232938] hover:bg-slate-800 dark:hover:bg-[#2d3548] text-white text-xs font-medium transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Download JSON Backup
          </button>

          <button
            type="button"
            onClick={handleExportAllCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-white/[0.1] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.04]"
          >
            <Download className="w-3.5 h-3.5" />
            Export Transactions CSV
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-white/[0.1] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.04]"
          >
            <Upload className="w-3.5 h-3.5" />
            Restore JSON Backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleRestoreFile}
            className="hidden"
          />

          {!IS_DEMO_ONLY && edition === 'personal' && (
            <button
              type="button"
              onClick={() => setClearModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 text-xs font-medium transition-colors ml-auto"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Personal Data
            </button>
          )}
        </div>
      </section>

      {/* Clear Confirmation Modal */}
      {!IS_DEMO_ONLY && (
        <Modal
          open={clearModalOpen}
          onClose={() => setClearModalOpen(false)}
          title="Clear Personal Ledger Data"
          subtitle="This permanently removes all personal accounts, transactions, budgets, and goals from this browser."
        >
          <div className="space-y-4">
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Consider downloading a JSON backup first. To confirm permanent deletion of your Personal Edition data, type <span className="font-mono-num font-bold text-rose-500">CLEAR</span> below.
            </p>
            <input
              type="text"
              value={clearConfirmText}
              onChange={(e) => setClearConfirmText(e.target.value)}
              placeholder="Type CLEAR to confirm"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm font-mono-num"
            />
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setClearModalOpen(false);
                  setClearConfirmText('');
                }}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={clearConfirmText.trim().toUpperCase() !== 'CLEAR'}
                onClick={handleConfirmClearPersonal}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white disabled:opacity-40"
              >
                Permanently Clear Data
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
