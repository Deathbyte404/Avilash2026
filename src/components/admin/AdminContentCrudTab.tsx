import React, { useId, useMemo, useState } from 'react';
import { Eye, EyeOff, Pencil, Plus, Save, Search, Send, Trash2 } from 'lucide-react';
import { safelyDeleteUnusedBlobs } from '../../lib/blobClient';
import {
  deleteAdminDoc,
  deleteDemoRecordsBatch,
  togglePublishedAdmin,
  upsertAdminDoc,
} from '../../lib/firestoreService';
import {
  isVercelBlobUrl,
  mapCollectionToBlobFolder,
  type BlobUploadFolder,
} from '../../utils/blobUpload';
import { classifyDemoRecord, isDeletableDemoSection } from '../../utils/demoContent';
import {
  buildMediaImageListPayload,
  findInvalidImageUrlError,
  normalizeImageUrlEntries,
  validateImageUrlValue,
  type ImageUrlEntry,
} from '../../utils/imageUrls';
import {
  buildMediaVideoListPayload,
  DEFAULT_MAX_MULTI_VIDEOS,
  findInvalidVideoUrlError,
  normalizeVideoEntries,
  type VideoUrlEntry,
} from '../../utils/media';
import { formatErrorForUser, formatLinesList, parseLinesList } from '../../utils/validation';
import { SafeImage } from '../HeritageOrnament';
import { MediaVideoSection } from '../MediaVideoSection';
import { AppModal } from '../ui/AppModal';
import { ImageUploadField } from './ImageUploadField';
import { MultiImageUploadField } from './MultiImageUploadField';
import { MultiVideoUrlField } from './MultiVideoUrlField';
import type { MediaVideoItem } from '../../types';

const IMAGE_PATHNAME_FIELD_MAP: Record<string, string> = {
  imageUrl: 'imagePathname',
  photoUrl: 'photoPathname',
  mediaUrl: 'mediaPathname',
  thumbnailUrl: 'thumbnailPathname',
  coverImageUrl: 'coverImagePathname',
};

export interface CrudField {
  key: string;
  label: string;
  type:
    | 'text'
    | 'textarea'
    | 'select'
    | 'checkbox'
    | 'number'
    | 'image'
    | 'file'
    | 'multiImage'
    | 'multiVideo'
    | 'stringList';
  options?: string[];
  required?: boolean;
  maxLength?: number;
  rows?: number;
  helperText?: string;
}

export function AdminContentCrudTab<T extends { id: string } & Record<string, unknown>>({
  title,
  entitySingular = 'Entry',
  collectionName,
  uploadFolder,
  items,
  fields,
  defaults,
  headerActions,
  onRefresh,
  onFeedback,
}: {
  title: string;
  entitySingular?: string;
  collectionName: string;
  uploadFolder?: BlobUploadFolder;
  items: T[];
  fields: CrudField[];
  defaults: Record<string, unknown>;
  headerActions?: React.ReactNode;
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
}) {
  const resolvedFolder = uploadFolder || mapCollectionToBlobFolder(collectionName);
  const formId = useId();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<Record<string, unknown> | null>(null);
  const [formState, setFormState] = useState<Record<string, unknown>>(defaults);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [confirmDemoOpen, setConfirmDemoOpen] = useState(false);
  const [deletingDemos, setDeletingDemos] = useState(false);

  const canDeleteDemos = isDeletableDemoSection(collectionName);
  const demoItems = useMemo(() => {
    if (!canDeleteDemos) return [];
    return items.filter((item) => classifyDemoRecord(collectionName, item).isDemo);
  }, [canDeleteDemos, collectionName, items]);

  const handleDeleteSectionDemos = async () => {
    if (!canDeleteDemos || demoItems.length === 0) return;
    setDeletingDemos(true);
    try {
      const result = await deleteDemoRecordsBatch(
        demoItems.map((item) => ({ collection: collectionName, id: item.id }))
      );
      setConfirmDemoOpen(false);
      await onRefresh();
      if (result.failed.length > 0) {
        onFeedback(
          `Deleted ${result.deleted.length} demo record(s), but ${result.failed.length} failed.`,
          true
        );
      } else {
        onFeedback(`Permanently deleted ${result.deleted.length} demo record(s) from ${title}.`);
      }
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setDeletingDemos(false);
    }
  };

  const closeModal = () => {
    setModalOpen(false);
  };

  const editingItem = useMemo(
    () => (editingId ? items.find((i) => i.id === editingId) ?? null : null),
    [editingId, items]
  );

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
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: T) => {
    setEditingId(item.id);
    const next: Record<string, unknown> = { ...defaults };
    fields.forEach((f) => {
      if (item[f.key] !== undefined) {
        if (f.type === 'stringList') {
          next[f.key] = formatLinesList(item[f.key]);
        } else if (f.type === 'multiImage') {
          next[f.key] = normalizeImageUrlEntries(item[f.key]);
        } else if (f.type === 'multiVideo') {
          next[f.key] = normalizeVideoEntries(item[f.key]);
        } else {
          next[f.key] = item[f.key];
        }
      }
      const pathKey = IMAGE_PATHNAME_FIELD_MAP[f.key];
      if (pathKey && typeof item[pathKey] === 'string') {
        next[pathKey] = item[pathKey];
      }
    });
    setFormState(next);
    setFormError(null);
    setModalOpen(true);
  };

  const persistEntry = async (overridePublished?: boolean) => {
    setFormError(null);
    const working: Record<string, unknown> =
      overridePublished !== undefined
        ? { ...formState, published: overridePublished }
        : { ...formState };

    for (const f of fields) {
      const val = working[f.key];
      if ((f.type === 'image' || f.type === 'file') && typeof val === 'string') {
        const origVal = editingItem && typeof editingItem[f.key] === 'string' ? (editingItem[f.key] as string) : undefined;
        const check = validateImageUrlValue(val, { allowLegacyUnchanged: origVal });
        if (!check.valid) {
          setFormError(`"${f.label}": ${check.error}`);
          return;
        }
      }
      if (f.type === 'stringList') {
        const arr = parseLinesList(val);
        if (f.required && arr.length === 0) {
          setFormError(`Please add at least one line for "${f.label}".`);
          return;
        }
        continue;
      }
      if (f.type === 'multiImage') {
        const list = normalizeImageUrlEntries(val);
        const origList = editingItem ? normalizeImageUrlEntries(editingItem[f.key]) : [];
        const legacySet = new Set(origList.map((it) => (it.url || '').trim()).filter(Boolean));
        const urlErr = findInvalidImageUrlError(list, f.label, legacySet);
        if (urlErr) {
          setFormError(urlErr);
          return;
        }
        continue;
      }
      if (f.type === 'multiVideo') {
        const list = normalizeVideoEntries(val);
        const vidErr = findInvalidVideoUrlError(list, f.label);
        if (vidErr) {
          setFormError(vidErr);
          return;
        }
        continue;
      }
      if (f.required && (val === undefined || val === null || String(val).trim() === '')) {
        const msg = `"${f.label}" is required.`;
        setFormError(msg);
        return;
      }
    }

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {};
      const nextBlobUrls = new Set<string>();
      const prevBlobs: Array<{ url: string; pathname?: string }> = [];

      fields.forEach((f) => {
        if (f.type === 'checkbox') {
          payload[f.key] = Boolean(working[f.key]);
        } else if (f.type === 'number') {
          payload[f.key] = Number(working[f.key]) || 0;
        } else if (f.type === 'stringList') {
          payload[f.key] = parseLinesList(working[f.key]);
        } else if (f.type === 'multiImage') {
          const list = normalizeImageUrlEntries(working[f.key]);
          const built = buildMediaImageListPayload(list, 30);
          payload[f.key] = built;
          built.forEach((img) => nextBlobUrls.add(img.url));
          if (editingItem && Array.isArray(editingItem[f.key])) {
            (editingItem[f.key] as Array<{ url?: string; pathname?: string }>).forEach((old) => {
              if (old?.url && isVercelBlobUrl(old.url)) {
                prevBlobs.push({ url: old.url, pathname: old.pathname });
              }
            });
          }
        } else if (f.type === 'multiVideo') {
          payload[f.key] = buildMediaVideoListPayload(working[f.key], DEFAULT_MAX_MULTI_VIDEOS);
        } else {
          const strVal = String(working[f.key] ?? '').trim();
          payload[f.key] = strVal;
          const pathKey = IMAGE_PATHNAME_FIELD_MAP[f.key];
          if (pathKey && (f.type === 'image' || f.type === 'file')) {
            if (isVercelBlobUrl(strVal)) {
              nextBlobUrls.add(strVal);
              const pVal = String(working[pathKey] ?? '').trim();
              if (pVal) payload[pathKey] = pVal;
            } else if (editingItem && typeof editingItem[pathKey] === 'string' && editingItem[pathKey]) {
              payload[pathKey] = '';
            }
            if (editingItem && typeof editingItem[f.key] === 'string') {
              const oldUrl = (editingItem[f.key] as string).trim();
              if (isVercelBlobUrl(oldUrl)) {
                prevBlobs.push({
                  url: oldUrl,
                  pathname: typeof editingItem[pathKey] === 'string' ? (editingItem[pathKey] as string) : undefined,
                });
              }
            }
          }
        }
      });

      await upsertAdminDoc(collectionName, editingId, payload);
      const removedBlobs = prevBlobs.filter((b) => !nextBlobUrls.has(b.url));
      if (removedBlobs.length > 0) {
        void safelyDeleteUnusedBlobs(removedBlobs);
      }
      await onRefresh();
      setModalOpen(false);
      setFormError(null);
      const stateLabel = payload.published ? 'published live' : 'saved as draft';
      onFeedback(`${editingId ? 'Updated' : 'Created'} ${entitySingular} (${stateLabel}).`);
    } catch (err) {
      const msg = formatErrorForUser(err);
      setFormError(msg);
      onFeedback(msg, true);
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
    const candidateBlobs: Array<{ url: string; pathname?: string }> = [];
    fields.forEach((f) => {
      if (f.type === 'image' || f.type === 'file') {
        const u = typeof item[f.key] === 'string' ? (item[f.key] as string).trim() : '';
        const pathKey = IMAGE_PATHNAME_FIELD_MAP[f.key];
        const p = pathKey && typeof item[pathKey] === 'string' ? (item[pathKey] as string).trim() : undefined;
        if (isVercelBlobUrl(u)) candidateBlobs.push({ url: u, pathname: p });
      } else if (f.type === 'multiImage' && Array.isArray(item[f.key])) {
        (item[f.key] as Array<{ url?: string; pathname?: string }>).forEach((img) => {
          if (img?.url && isVercelBlobUrl(img.url)) {
            candidateBlobs.push({ url: img.url, pathname: img.pathname });
          }
        });
      }
    });

    try {
      await deleteAdminDoc(collectionName, item.id);
      if (candidateBlobs.length > 0) {
        void safelyDeleteUnusedBlobs(candidateBlobs);
      }
      await onRefresh();
      if (editingId === item.id) {
        setModalOpen(false);
        setEditingId(null);
      }
      onFeedback(`Deleted "${label}" from ${title}.`);
    } catch (err) {
      const msg = formatErrorForUser(err);
      setFormError(msg);
      onFeedback(msg, true);
    }
  };

  const getPreviewImage = (obj: Record<string, unknown>) =>
    String(obj.imageUrl || obj.mediaUrl || obj.photoUrl || '');

  const getPreviewTitle = (obj: Record<string, unknown>) =>
    String(obj.titleEn || obj.nameEn || 'Preview');

  const getPreviewSubtitle = (obj: Record<string, unknown>) =>
    String(obj.titleBn || obj.nameBn || '');

  const getPreviewSummary = (obj: Record<string, unknown>) =>
    String(obj.summaryEn || obj.shortDescEn || obj.descriptionEn || obj.captionEn || obj.bioEn || '');

  const getPreviewBody = (obj: Record<string, unknown>) =>
    String(obj.contentEn || obj.fullDescEn || obj.bodyEn || obj.descriptionEn || obj.captionEn || obj.bioEn || '');

  const getPreviewGallery = (obj: Record<string, unknown>): Array<{ url: string; caption?: string }> =>
    Array.isArray(obj.images)
      ? (obj.images as Array<{ url: string; caption?: string }>).filter((x) => x?.url)
      : [];

  const hasPublishedField = fields.some((f) => f.key === 'published');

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
          <div className="flex flex-wrap items-center gap-2">
            {headerActions}
            {canDeleteDemos && demoItems.length > 0 ? (
              <button
                type="button"
                onClick={() => setConfirmDemoOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#7B1E13] text-[#F8F3E9] hover:bg-[#5E160E] rounded-md cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Demo ({demoItems.length})
              </button>
            ) : null}
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add New {entitySingular}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-4 h-4 text-[#7B1E13] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, category, date..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-white text-[#202020] placeholder:text-[#5A4A42]/70 border border-[#7B1E13]/30 rounded-md focus:outline-none focus:border-[#641E32]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
            aria-label="Filter by visibility"
            className="px-3 py-1.5 text-xs bg-white text-[#202020] border border-[#7B1E13]/30 rounded-md"
          >
            <option value="all">All Visibility</option>
            <option value="published">Published Only</option>
            <option value="draft">Drafts Only</option>
          </select>
        </div>
      </div>

      {/* Existing Records List */}
      <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 rounded-sm overflow-hidden">
        {filteredItems.length === 0 ? (
          <p className="text-sm text-[#5A4A42] p-10 text-center">
            {items.length === 0
              ? 'No records saved in the database yet. Click "Add New" to publish genuine content.'
              : 'No records match your search or visibility filter.'}
          </p>
        ) : (
          <div className="divide-y divide-[#7B1E13]/15">
            {filteredItems.map((item) => {
              const titleText = String(item.titleEn || item.nameEn || item.id);
              const metaText = [
                item.category || item.group || item.status,
                item.dateLabel,
                item.author,
                item.orderIndex !== undefined ? `Order ${item.orderIndex}` : '',
                Array.isArray(item.images) && item.images.length > 0
                  ? `${item.images.length} extra photo(s)`
                  : '',
                Array.isArray(item.videos) && item.videos.length > 0
                  ? `${item.videos.length} video(s)`
                  : '',
              ]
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
                        <p className="text-sm font-semibold text-[#202020] break-words">{titleText}</p>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-semibold rounded ${
                            isPub
                              ? 'bg-[#1E523A]/15 text-[#1E523A]'
                              : 'bg-[#7B1E13]/10 text-[#7B1E13]'
                          }`}
                        >
                          {isPub ? 'Published' : 'Draft'}
                        </span>
                        {canDeleteDemos && classifyDemoRecord(collectionName, item).isDemo ? (
                          <span className="px-1.5 py-0.5 text-[10px] bg-[#C6A15B]/25 text-[#641E32] rounded">
                            {item.isPlaceholder ? 'Placeholder' : 'Demo / Sample'}
                          </span>
                        ) : null}
                      </div>
                      {metaText ? <p className="text-xs text-[#5A4A42] mt-0.5 break-words">{metaText}</p> : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/25 hover:bg-[#F3EAD7] rounded cursor-pointer"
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
      <AppModal
        open={modalOpen}
        onClose={closeModal}
        size="lg"
        subtitle={title}
        title={editingId ? `Edit ${entitySingular}` : `Create New ${entitySingular}`}
        closeOnBackdrop={!saving}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewItem({ ...formState })}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#FCF9F2] rounded-md cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                Preview
              </button>
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="px-3 py-2 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#FCF9F2] disabled:opacity-50 rounded-md cursor-pointer"
              >
                Cancel
              </button>
              {editingItem ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDelete(editingItem)}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#7B1E13] bg-white border border-[#7B1E13]/35 hover:bg-[#7B1E13]/10 disabled:opacity-50 rounded-md cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete {entitySingular}
                </button>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {hasPublishedField ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => persistEntry(false)}
                  className="px-3.5 py-2 text-xs font-semibold bg-white text-[#3D1425] border border-[#7B1E13]/35 hover:bg-[#E7D8BA] disabled:opacity-60 rounded-md cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Draft'}
                </button>
              ) : null}
              <button
                type="submit"
                form={formId}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#3D1425] text-[#F8F3E9] hover:bg-[#260B15] disabled:opacity-60 rounded-md cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {saving
                  ? 'Saving...'
                  : editingId
                  ? `Update ${entitySingular}`
                  : `Save ${entitySingular}`}
              </button>
              {hasPublishedField ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => persistEntry(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-60 rounded-md cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {saving ? 'Publishing...' : `Publish ${entitySingular}`}
                </button>
              ) : null}
            </div>
          </div>
        }
      >
        <form id={formId} onSubmit={handleSave} className="space-y-4">
          {formError ? (
            <div
              role="alert"
              className="px-3.5 py-2.5 text-xs font-medium bg-[#7B1E13]/10 border border-[#7B1E13]/45 text-[#7B1E13] rounded-md"
            >
              {formError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fields.map((f) => {
              const spanFull =
                f.type === 'textarea' ||
                f.type === 'image' ||
                f.type === 'file' ||
                f.type === 'multiImage' ||
                f.type === 'multiVideo' ||
                f.type === 'stringList' ||
                f.type === 'checkbox';
              const fieldInputId = `${formId}-${f.key}`;
              return (
                <div key={f.key} className={spanFull ? 'sm:col-span-2' : ''}>
                  {f.type === 'checkbox' ? (
                    <label
                      htmlFor={fieldInputId}
                      className="flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-[#202020] bg-[#F8F3E9] border border-[#7B1E13]/20 rounded-md cursor-pointer"
                    >
                      <input
                        id={fieldInputId}
                        type="checkbox"
                        checked={Boolean(formState[f.key])}
                        onChange={(e) =>
                          setFormState((prev) => ({ ...prev, [f.key]: e.target.checked }))
                        }
                        className="w-4 h-4 accent-[#641E32] shrink-0"
                      />
                      <span>{f.label}</span>
                    </label>
                  ) : f.type === 'image' ? (
                    <ImageUploadField
                      label={f.label}
                      folder={resolvedFolder}
                      value={String(formState[f.key] ?? '')}
                      pathname={
                        IMAGE_PATHNAME_FIELD_MAP[f.key]
                          ? String(formState[IMAGE_PATHNAME_FIELD_MAP[f.key]] ?? '')
                          : undefined
                      }
                      required={f.required}
                      helperText={f.helperText}
                      onChange={(url, meta) => {
                        const pathKey = IMAGE_PATHNAME_FIELD_MAP[f.key];
                        setFormState((prev) => ({
                          ...prev,
                          [f.key]: url,
                          ...(pathKey ? { [pathKey]: meta?.pathname || '' } : {}),
                        }));
                      }}
                    />
                  ) : f.type === 'file' ? (
                    <ImageUploadField
                      label={f.label}
                      folder={resolvedFolder}
                      value={String(formState[f.key] ?? '')}
                      allowPdf
                      required={f.required}
                      helperText={f.helperText}
                      onChange={(url) =>
                        setFormState((prev) => ({ ...prev, [f.key]: url }))
                      }
                    />
                  ) : f.type === 'multiImage' ? (
                    <MultiImageUploadField
                      label={f.label}
                      folder={resolvedFolder}
                      value={normalizeImageUrlEntries(formState[f.key])}
                      helperText={f.helperText}
                      onChange={(nextList: ImageUrlEntry[]) =>
                        setFormState((prev) => ({ ...prev, [f.key]: nextList }))
                      }
                    />
                  ) : f.type === 'multiVideo' ? (
                    <MultiVideoUrlField
                      label={f.label}
                      value={normalizeVideoEntries(formState[f.key])}
                      helperText={f.helperText}
                      onChange={(nextList: VideoUrlEntry[]) =>
                        setFormState((prev) => ({ ...prev, [f.key]: nextList }))
                      }
                    />
                  ) : (
                    <>
                      <label
                        htmlFor={fieldInputId}
                        className="block text-xs font-semibold text-[#3D1425] mb-1.5"
                      >
                        {f.label}{' '}
                        {f.required ? <span className="text-[#7B1E13]">*</span> : null}
                      </label>
                      {f.type === 'textarea' || f.type === 'stringList' ? (
                        <textarea
                          id={fieldInputId}
                          rows={f.rows || (f.type === 'stringList' ? 4 : 4)}
                          value={
                            f.type === 'stringList'
                              ? formatLinesList(formState[f.key])
                              : String(formState[f.key] ?? '')
                          }
                          maxLength={f.maxLength || 2500}
                          placeholder={
                            f.type === 'stringList'
                              ? 'Enter one item per line...'
                              : `Enter ${f.label.toLowerCase()}...`
                          }
                          onChange={(e) =>
                            setFormState((prev) => ({ ...prev, [f.key]: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-sm leading-relaxed bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md resize-y"
                        />
                      ) : f.type === 'select' ? (
                        <select
                          id={fieldInputId}
                          value={String(formState[f.key] ?? '')}
                          onChange={(e) =>
                            setFormState((prev) => ({ ...prev, [f.key]: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
                        >
                          {(f.options || []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={fieldInputId}
                          type={f.type === 'number' ? 'number' : 'text'}
                          value={String(formState[f.key] ?? '')}
                          maxLength={f.maxLength || 240}
                          placeholder={`Enter ${f.label.toLowerCase()}...`}
                          onChange={(e) =>
                            setFormState((prev) => ({ ...prev, [f.key]: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
                        />
                      )}
                      {f.helperText ? (
                        <p className="text-[11px] text-[#5A4A42] mt-1">{f.helperText}</p>
                      ) : null}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </form>
      </AppModal>

      {/* Preview Modal */}
      <AppModal
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        size="lg"
        zIndexClass="z-[1100]"
        headerVariant="maroon"
        subtitle={`Live Preview · ${previewItem && Boolean(previewItem.published) ? 'Published' : 'Draft'}`}
        title={previewItem ? getPreviewTitle(previewItem) : 'Preview'}
        bodyClassName="p-0"
        footer={
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setPreviewItem(null)}
              className="px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md cursor-pointer"
            >
              Close Preview
            </button>
          </div>
        }
      >
        {previewItem ? (
          <div>
            {getPreviewImage(previewItem) ? (
              <div className="aspect-[16/8] w-full bg-[#3D1425] overflow-hidden">
                <SafeImage
                  src={getPreviewImage(previewItem)}
                  alt={getPreviewTitle(previewItem)}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : null}
            <div className="p-5 sm:p-6 space-y-4">
              <p className="text-xs font-medium text-[#7B1E13]">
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
              {getPreviewGallery(previewItem).length > 0 ? (
                <div className="pt-2 space-y-2">
                  <p className="text-xs font-semibold text-[#3D1425]">
                    Attached Gallery Images ({getPreviewGallery(previewItem).length})
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {getPreviewGallery(previewItem).map((img, i) => (
                      <figure key={`${img.url}-${i}`} className="border border-[#7B1E13]/20 rounded overflow-hidden">
                        <SafeImage
                          src={img.url}
                          alt={img.caption || `Image ${i + 1}`}
                          className="w-full aspect-[4/3] object-cover"
                        />
                        {img.caption ? (
                          <figcaption className="px-2 py-1 text-[11px] text-[#4A3B35] bg-[#F8F3E9]">
                            {img.caption}
                          </figcaption>
                        ) : null}
                      </figure>
                    ))}
                  </div>
                </div>
              ) : null}
              <MediaVideoSection
                videos={Array.isArray(previewItem.videos) ? (previewItem.videos as MediaVideoItem[]) : undefined}
                legacyVideoUrl={typeof previewItem.videoUrl === 'string' ? previewItem.videoUrl : undefined}
                legacyTitle={getPreviewTitle(previewItem)}
                lang="en"
                heading="Attached Videos"
                compact
              />
            </div>
          </div>
        ) : null}
      </AppModal>

      {/* Section-Level Delete Demo Confirmation */}
      <AppModal
        open={confirmDemoOpen}
        onClose={() => !deletingDemos && setConfirmDemoOpen(false)}
        size="md"
        headerVariant="maroon"
        subtitle="Permanent Database Deletion"
        title={`Delete ${demoItems.length} Demo Record(s)?`}
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={deletingDemos}
              onClick={() => setConfirmDemoOpen(false)}
              className="px-4 py-2 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/30 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deletingDemos}
              onClick={handleDeleteSectionDemos}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#7B1E13] text-[#F8F3E9] hover:bg-[#5E160E] disabled:opacity-60 rounded-md cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {deletingDemos ? 'Deleting...' : 'Permanently Delete'}
            </button>
          </div>
        }
      >
        <p className="text-sm text-[#202020] leading-relaxed">
          Permanently remove <strong>{demoItems.length}</strong> demo/sample record(s) from{' '}
          <strong>{title}</strong>? Genuine records and all Departments entries will remain
          untouched.
        </p>
      </AppModal>
    </div>
  );
}
