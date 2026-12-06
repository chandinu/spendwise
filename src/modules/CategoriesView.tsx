import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Modal } from '../components/Modal';
import { useLedger } from '../context/LedgerContext';
import { Category, CategoryKind } from '../types/finance';

const COLOR_PRESETS = [
  '#10b981',
  '#14b8a6',
  '#0ea5e9',
  '#6366f1',
  '#8b5cf6',
  '#f59e0b',
  '#f97316',
  '#ef4444',
  '#fb7185',
];

export const CategoriesView: React.FC = () => {
  const { ledger, saveCategory, deleteCategory } = useLedger();

  const [kindTab, setKindTab] = useState<CategoryKind>('expense');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [actionError, setActionError] = useState('');

  const [name, setName] = useState('');
  const [parentId, setParentId] = useState<string>('');
  const [color, setColor] = useState('#10b981');
  const [formError, setFormError] = useState('');

  const txCountByCat = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of ledger.transactions) {
      if (tx.categoryId) {
        map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + 1);
      }
      if (tx.subcategoryId) {
        map.set(tx.subcategoryId, (map.get(tx.subcategoryId) ?? 0) + 1);
      }
    }
    return map;
  }, [ledger.transactions]);

  const parents = ledger.categories.filter(
    (c) => !c.archived && c.kind === kindTab && c.parentId === null
  );

  const openCreate = (preselectedParentId = '') => {
    setEditing(null);
    setName('');
    setParentId(preselectedParentId);
    setColor(
      preselectedParentId
        ? parents.find((p) => p.id === preselectedParentId)?.color ?? '#10b981'
        : '#10b981'
    );
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setParentId(cat.parentId ?? '');
    setColor(cat.color);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!name.trim()) {
      setFormError('Category name is required.');
      return;
    }

    saveCategory({
      id: editing?.id,
      name: name.trim(),
      kind: editing?.kind ?? kindTab,
      parentId: parentId || null,
      color,
      archived: editing?.archived ?? false,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Categories & Subcategories
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Organise income sources and expense taxonomy with custom categories and nested subcategories
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreate('')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08]">
        {(['expense', 'income'] as CategoryKind[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKindTab(k)}
            className={`px-4 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
              kindTab === k
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {k} Categories
          </button>
        ))}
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {parents.map((cat) => {
          const children = ledger.categories.filter(
            (c) => !c.archived && c.parentId === cat.id
          );
          const count = txCountByCat.get(cat.id) ?? 0;

          return (
            <div
              key={cat.id}
              className="p-5 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-white/[0.08] space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-3 h-3 rounded-sm shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {cat.name}
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                    · {count} entries
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openCreate(cat.id)}
                    title="Add subcategory"
                    className="px-2 py-1 rounded text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                  >
                    + Sub
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    aria-label="Edit category"
                    className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = deleteCategory(cat.id);
                      if (!res.ok && res.error) setActionError(res.error);
                    }}
                    aria-label="Delete category"
                    className="p-1.5 rounded text-slate-500 hover:text-rose-500 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {children.length > 0 && (
                <div className="pt-2 border-t border-slate-200 dark:border-white/[0.06] space-y-1.5">
                  {children.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between text-xs py-1 pl-3"
                    >
                      <span className="text-slate-700 dark:text-slate-300">
                        {sub.name}{' '}
                        <span className="text-slate-400 font-mono-num">
                          · {txCountByCat.get(sub.id) ?? 0}
                        </span>
                      </span>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(sub)}
                          aria-label="Edit subcategory"
                          className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const res = deleteCategory(sub.id);
                            if (!res.ok && res.error) setActionError(res.error);
                          }}
                          aria-label="Delete subcategory"
                          className="p-1 rounded text-slate-500 hover:text-rose-500"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Category Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Category' : `New ${kindTab === 'income' ? 'Income' : 'Expense'} Category`}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Category Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Groceries, Childcare, Consulting"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Parent Category (Leave blank for top-level)
            </label>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#12151c] border border-slate-200 dark:border-white/[0.1] text-sm"
            >
              <option value="">Top-Level Category</option>
              {parents
                .filter((p) => p.id !== editing?.id)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
              Color Accent
            </label>
            <div className="flex flex-wrap gap-2">
              {COLOR_PRESETS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`Select color ${c}`}
                  className={`w-7 h-7 rounded-md transition-transform ${
                    color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-[#181c26] scale-110' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {formError && <p className="text-xs text-rose-500 font-medium">{formError}</p>}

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
              Save Category
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
