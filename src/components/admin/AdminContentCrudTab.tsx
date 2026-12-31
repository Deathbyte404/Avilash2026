import React, { useMemo, useState } from 'react';
import { Eye, EyeOff, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { IMAGE_PRESET_OPTIONS } from '../../data/seedData';
import { deleteAdminDoc, togglePublishedAdmin, upsertAdminDoc } from '../../lib/firestoreService';
import { formatErrorForUser, isValidSafeUrl } from '../../utils/validation';
import { SafeImage } from '../HeritageOrnament';

export interface CrudField {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'checkbox' | 'number' | 'image';
  options?: string[];
  required?: boolean;
  maxLength?: number;
  rows?: number;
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
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<Record<string, unknown> | null>(null);
  const [formState, setFormState] = useState<Record<string, unknown>>(defaults);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const isPub = Boolean(item.published);
      if (statusFilter === 'published' && !isPub) return false;
      if (statusFilter === 'draft' && isPub) return false;
      if (!q) return true;
      const hay = [
        item.titleEn,
        item.titleBn,
        item.nameEn,
        item.nameBn,
        item.category,
        item.group,
        item.author,
        item.dateLabel,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [items, search, statusFilter]);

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

  const persistEntry = async (overridePublished?: boolean) => {
    const working: Record<string, unknown> =
      overridePublished !== undefined
        ? { ...formState, published: overridePublished }
        : { ...formState };

    for (const f of fields) {
      const val = working[f.key];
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
          payload[f.key] = Boolean(working[f.key]);
        } else if (f.type === 'number') {
          payload[f.key] = Number(working[f.key]) || 0;
        } else {
          payload[f.key] = String(working[f.key] ?? '').trim();
        }
      });
      await upsertAdminDoc(collectionName, editingId, payload);
      await onRefresh();
      setModalOpen(false);
      const stateLabel = payload.published ? 'published live' : 'saved as draft';
      onFeedback(`${editingId ? 'Updated' : 'Created'} entry in ${title} (${stateLabel}).`);
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistEntry();
  };

  const handleQuickTogglePublish = async (item: T) => {
    const nextPub = !Boolean(item.published);
    setTogglingId(item.id);
    try {
      await togglePublishedAdmin(collectionName, item.id, nextPub);
      await onRefresh();
      onFeedback(
        `"${String(item.titleEn || item.nameEn || item.id)}" is now ${
          nextPub ? 'Published live on the public site' : 'Unpublished (Draft)'
        }.`
      );
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (item: T) => {
    const label = String(item.titleEn || item.nameEn || item.id);
    if (!window.confirm(`Delete "${label}" permanently from the database?`)) return;
    try {
      await deleteAdminDoc(collectionName, item.id);
      await onRefresh();
      if (editingId === item.id) setModalOpen(false);
      onFeedback(`Deleted "${label}" from ${title}.`);
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    }
  };

  const getPreviewImage = (obj: Record<string, unknown>) =>
    String(obj.imageUrl || obj.mediaUrl || obj.photoUrl || '');

  const getPreviewTitle = (obj: Record<string, unknown>) =>
    String(obj.titleEn || obj.nameEn || 'Preview');

  const getPreviewSubtitle = (obj: Record<string, unknown>) =>
    String(obj.titleBn || obj.nameBn || '');

  const getPreviewSummary = (obj: Record<string, unknown>) =>
    String(obj.summaryEn || obj.descriptionEn || obj.captionEn || obj.bioEn || '');

  const getPreviewBody = (obj: Record<string, unknown>) =>
    String(obj.contentEn || obj.bodyEn || obj.descriptionEn || obj.captionEn || obj.bioEn || '');

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-4 rounded-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-lg font-semibold text-[#3D1425]">{title}</h2>
            <p className="text-xs text-[#5A4A42]">
              {items.length} total record(s) · {items.filter((i) => Boolean(i.published)).length} published
            </p>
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

        <div className="flex flex-wrap gap-2.5">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-4 h-4 text-[#7B1E13] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, category, date..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
            aria-label="Filter by visibility"
            className="px-3 py-1.5 text-xs bg-white border border-[#7B1E13]/25 rounded-md"
          >
            <option value="all">All Visibility</option>
            <option value="published">Published Only</option>
            <option value="draft">Drafts Only</option>
          </select>
        </div>
      </div>

      {/* Existing Records List (cards on compact widths, clear visible action buttons) */}
      <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 rounded-sm overflow-hidden">
        {filteredItems.length === 0 ? (
          <p className="text-sm text-[#5A4A42] p-10 text-center">
            {items.length === 0
              ? 'No records saved in the database yet. Click "Add New" or use "Seed Sample Content" in Overview to populate editable starter items.'
              : 'No records match your search or visibility filter.'}
          </p>
        ) : (
          <div className="divide-y divide-[#7B1E13]/15">
            {filteredItems.map((item) => {
              const titleText = String(item.titleEn || item.nameEn || item.id);
              const metaText = [item.category || item.group || item.status, item.dateLabel, item.author]
                .filter(Boolean)
                .join(' · ');
              const isPub = Boolean(item.published);
              const thumb = getPreviewImage(item);
              return (
                <div
                  key={item.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F8F3E9]/80"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt=""
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="w-16 h-12 rounded object-cover shrink-0 bg-[#3D1425]"
                      />
                    ) : null}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[#202020] truncate">{titleText}</p>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-semibold rounded ${
                            isPub
                              ? 'bg-[#1E523A]/15 text-[#1E523A]'
                              : 'bg-[#7B1E13]/10 text-[#7B1E13]'
                          }`}
                        >
                          {isPub ? 'Published' : 'Draft'}
                        </span>
                        {item.isSample ? (
                          <span className="px-1.5 py-0.5 text-[10px] bg-[#C6A15B]/20 text-[#641E32] rounded">
                            Sample
                          </span>
                        ) : null}
                      </div>
                      {metaText ? <p className="text-xs text-[#5A4A42] mt-0.5 truncate">{metaText}</p> : null}
                    </div>
                  </div>

                  {/* Clear CRUD Actions */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-white border border-[#7B1E13]/25 hover:bg-[#F3EAD7] rounded cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Preview
                    </button>
                    <button
                      type="button"
                      disabled={togglingId === item.id}
                      onClick={() => handleQuickTogglePublish(item)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border rounded cursor-pointer disabled:opacity-50 ${
                        isPub
                          ? 'bg-[#F3EAD7] text-[#3D1425] border-[#7B1E13]/25 hover:bg-[#E7D8BA]'
                          : 'bg-[#1E523A] text-white border-[#1E523A] hover:bg-[#17412E]'
                      }`}
                    >
                      {isPub ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {isPub ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded cursor-pointer"
                      aria-label={`Edit ${titleText}`}
                    >
                      <Pencil className="w-3 h-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#7B1E13] bg-white border border-[#7B1E13]/30 hover:bg-[#7B1E13]/10 rounded cursor-pointer"
                      aria-label={`Delete ${titleText}`}
                    >
                      <Trash2 className="w-3 h-3" />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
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
          <div className="bg-[#FCF9F2] border border-[#7B1E13]/40 rounded-md max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 px-6 py-4 bg-[#641E32] text-[#F8F3E9] flex items-center justify-between">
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
                          rows={f.rows || 4}
                          value={String(formState[f.key] ?? '')}
                          maxLength={f.maxLength || 2000}
                          onChange={(e) =>
                            setFormState((prev) => ({ ...prev, [f.key]: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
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
                          {String(formState[f.key] ?? '').trim() ? (
                            <img
                              src={String(formState[f.key])}
                              alt="Preview"
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                              className="h-24 w-auto rounded border border-[#7B1E13]/20 object-cover"
                            />
                          ) : null}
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
                          className="w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                        />
                      )}
                    </>
                  )}
                </div>
              ))}

              <div className="pt-4 border-t border-[#7B1E13]/15 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewItem({ ...formState })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#F3EAD7] rounded-md cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-3.5 py-2 text-xs font-medium text-[#3D1425] border border-[#7B1E13]/25 hover:bg-[#F3EAD7] rounded-md cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 text-xs font-semibold bg-[#F3EAD7] text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#E7D8BA] disabled:opacity-60 rounded-md cursor-pointer"
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => persistEntry(true)}
                    className="px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-60 rounded-md cursor-pointer"
                  >
                    {saving ? 'Publishing...' : 'Publish'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Preview Modal */}
      {previewItem ? (
        <div
          className="fixed inset-0 z-[60] bg-[#202020]/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Entry Preview"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewItem(null);
          }}
        >
          <div className="bg-[#FCF9F2] border border-[#7B1E13]/40 rounded-md max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl">
            <div className="px-5 py-3.5 bg-[#3D1425] text-[#F8F3E9] flex items-center justify-between gap-3">
              <p className="text-xs font-semibold tracking-wide text-[#E7CD91]">
                Live Preview · {Boolean(previewItem.published) ? 'Published' : 'Draft'}
              </p>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1 hover:bg-white/15 rounded cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {getPreviewImage(previewItem) ? (
              <div className="aspect-[16/8] w-full bg-[#3D1425] overflow-hidden">
                <SafeImage
                  src={getPreviewImage(previewItem)}
                  alt={getPreviewTitle(previewItem)}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : null}
            <div className="p-6 space-y-3">
              <p className="text-xs text-[#7B1E13]">
                {[previewItem.category || previewItem.group, previewItem.dateLabel, previewItem.author]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <h3 className="text-2xl font-serif-display font-semibold text-[#202020]">
                {getPreviewTitle(previewItem)}
              </h3>
              {getPreviewSubtitle(previewItem) ? (
                <p className="text-base font-bengali-serif text-[#641E32]">
                  {getPreviewSubtitle(previewItem)}
                </p>
              ) : null}
              {getPreviewSummary(previewItem) ? (
                <p className="text-sm font-medium text-[#4A3B35] border-l-2 border-[#C6A15B] pl-3">
                  {getPreviewSummary(previewItem)}
                </p>
              ) : null}
              {getPreviewBody(previewItem) ? (
                <p className="text-sm text-[#202020] leading-7 whitespace-pre-line">
                  {getPreviewBody(previewItem)}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
