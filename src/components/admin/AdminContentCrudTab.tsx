import React, { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { IMAGE_PRESET_OPTIONS } from '../../data/seedData';
import { deleteAdminDoc, upsertAdminDoc } from '../../lib/firestoreService';
import { formatErrorForUser, isValidSafeUrl } from '../../utils/validation';

export interface CrudField {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'checkbox' | 'number' | 'image';
  options?: string[];
  required?: boolean;
  maxLength?: number;
}

export function AdminContentCrudTab<T extends { id: string } & Record<string, unknown>>({
  title,
  collectionName,
  items,
  fields,
  defaults,
  onRefresh,
  onFeedback,
}: {
  title: string;
  collectionName: string;
  items: T[];
  fields: CrudField[];
  defaults: Record<string, unknown>;
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [formState, setFormState] = useState<Record<string, unknown>>(defaults);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setFormState({ ...defaults });
    setModalOpen(true);
  };

  const openEdit = (item: T) => {
    setEditingId(item.id);
    const next: Record<string, unknown> = { ...defaults };
    fields.forEach((f) => {
      if (item[f.key] !== undefined) next[f.key] = item[f.key];
    });
    setFormState(next);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    for (const f of fields) {
      const val = formState[f.key];
      if (f.type === 'image' && typeof val === 'string' && !isValidSafeUrl(val)) {
        onFeedback(`Please provide a valid URL for "${f.label}".`, true);
        return;
      }
      if (f.required && (val === undefined || val === null || String(val).trim() === '')) {
        onFeedback(`"${f.label}" is required.`, true);
        return;
      }
    }

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {};
      fields.forEach((f) => {
        if (f.type === 'checkbox') {
          payload[f.key] = Boolean(formState[f.key]);
        } else if (f.type === 'number') {
          payload[f.key] = Number(formState[f.key]) || 0;
        } else {
          payload[f.key] = String(formState[f.key] ?? '').trim();
        }
      });
      await upsertAdminDoc(collectionName, editingId, payload);
      await onRefresh();
      setModalOpen(false);
      onFeedback(`${editingId ? 'Updated' : 'Created'} entry in ${title}. Changes are now live.`);
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this item permanently?')) return;
    try {
      await deleteAdminDoc(collectionName, id);
      await onRefresh();
      onFeedback(`Deleted item from ${title}.`);
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 bg-[#FCF9F2] border border-[#7B1E13]/25 p-4 rounded-sm">
        <div>
          <h2 className="font-serif-display text-lg font-semibold text-[#3D1425]">{title}</h2>
          <p className="text-xs text-[#5A4A42]">{items.length} record(s)</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add New
        </button>
      </div>

      <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 rounded-sm overflow-x-auto">
        {items.length === 0 ? (
          <p className="text-sm text-[#5A4A42] p-10 text-center">
            No records yet. Click &ldquo;Add New&rdquo; or seed initial sample data from Overview.
          </p>
        ) : (
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F3EAD7] border-b border-[#7B1E13]/20 text-[#3D1425]">
                <th className="py-3 px-4 font-semibold">Title / Name</th>
                <th className="py-3 px-4 font-semibold">Category / Group</th>
                <th className="py-3 px-4 font-semibold">Visibility</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7B1E13]/15">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-[#F8F3E9]/80">
                  <td className="py-3 px-4 font-medium text-[#202020]">
                    {String(item.titleEn || item.nameEn || item.id)}
                  </td>
                  <td className="py-3 px-4 text-[#4A3B35]">
                    {String(item.category || item.group || item.status || '')}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#3D1425]">
                    {item.published ? 'Published' : 'Draft'}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#7B1E13]/25 hover:bg-[#F3EAD7] rounded mr-2 cursor-pointer"
                      aria-label={`Edit ${String(item.titleEn || item.nameEn || item.id)}`}
                    >
                      <Pencil className="w-3 h-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-[#7B1E13] border border-[#7B1E13]/25 hover:bg-[#7B1E13]/10 rounded cursor-pointer"
                      aria-label={`Delete ${String(item.titleEn || item.nameEn || item.id)}`}
                    >
                      <Trash2 className="w-3 h-3" />
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 bg-[#202020]/65 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${editingId ? 'Edit' : 'Add'} ${title}`}
        >
          <div className="bg-[#FCF9F2] border border-[#7B1E13]/40 rounded-md max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl">
            <div className="px-6 py-4 bg-[#641E32] text-[#F8F3E9] flex items-center justify-between">
              <h3 className="text-lg font-serif-display font-semibold">
                {editingId ? 'Edit Entry' : 'Create Entry'} · {title}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 hover:bg-white/10 rounded cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {fields.map((f) => (
                <div key={f.key}>
                  {f.type === 'checkbox' ? (
                    <label className="flex items-center gap-2 text-sm text-[#202020] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(formState[f.key])}
                        onChange={(e) =>
                          setFormState((prev) => ({ ...prev, [f.key]: e.target.checked }))
                        }
                        className="accent-[#641E32]"
                      />
                      <span>{f.label}</span>
                    </label>
                  ) : (
                    <>
                      <label className="block text-xs font-semibold text-[#3D1425] mb-1">
                        {f.label} {f.required ? '*' : ''}
                      </label>
                      {f.type === 'textarea' ? (
                        <textarea
                          rows={3}
                          value={String(formState[f.key] ?? '')}
                          maxLength={f.maxLength || 2000}
                          onChange={(e) =>
                            setFormState((prev) => ({ ...prev, [f.key]: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md"
                        />
                      ) : f.type === 'select' ? (
                        <select
                          value={String(formState[f.key] ?? '')}
                          onChange={(e) =>
                            setFormState((prev) => ({ ...prev, [f.key]: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md"
                        >
                          {(f.options || []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : f.type === 'image' ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={String(formState[f.key] ?? '')}
                            maxLength={500}
                            placeholder="https://... or select preset below"
                            onChange={(e) =>
                              setFormState((prev) => ({ ...prev, [f.key]: e.target.value }))
                            }
                            className="w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md"
                          />
                          <div className="flex flex-wrap gap-1.5">
                            {IMAGE_PRESET_OPTIONS.map((p) => (
                              <button
                                key={p.url}
                                type="button"
                                onClick={() =>
                                  setFormState((prev) => ({ ...prev, [f.key]: p.url }))
                                }
                                className="px-2 py-1 text-[11px] bg-[#F3EAD7] hover:bg-[#E7D8BA] text-[#3D1425] rounded cursor-pointer"
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <input
                          type={f.type === 'number' ? 'number' : 'text'}
                          value={String(formState[f.key] ?? '')}
                          maxLength={f.maxLength || 240}
                          onChange={(e) =>
                            setFormState((prev) => ({ ...prev, [f.key]: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md"
                        />
                      )}
                    </>
                  )}
                </div>
              ))}

              <div className="pt-4 border-t border-[#7B1E13]/15 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-[#3D1425] border border-[#7B1E13]/25 rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-60 rounded-md cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save & Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
