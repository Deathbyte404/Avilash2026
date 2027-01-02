import React, { useId, useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  Images,
  Pencil,
  Plus,
  Save,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { safelyDeleteUnusedBlobs } from '../../lib/blobClient';
import {
  deleteAdminDoc,
  deleteDemoRecordsBatch,
  togglePublishedAdmin,
  upsertAdminDoc,
} from '../../lib/firestoreService';
import { isVercelBlobUrl } from '../../utils/blobUpload';
import { classifyDemoRecord } from '../../utils/demoContent';
import {
  buildGalleryAlbumPhotosPayload,
  findInvalidImageUrlError,
  MAX_ALBUM_IMAGES,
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
import { formatErrorForUser } from '../../utils/validation';
import { SafeImage } from '../HeritageOrnament';
import { MediaVideoSection } from '../MediaVideoSection';
import { AppModal } from '../ui/AppModal';
import { ImageUploadField } from './ImageUploadField';
import { MultiImageUploadField } from './MultiImageUploadField';
import { MultiVideoUrlField } from './MultiVideoUrlField';
import type { GalleryAlbum, GalleryCategory } from '../../types';

const GALLERY_CATEGORIES: GalleryCategory[] = [
  'Performances',
  'Rehearsals',
  'Behind the Scenes',
  'Events',
  'Team Moments',
  'Achievements',
];

interface AlbumDraft {
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  category: GalleryCategory;
  coverImageUrl: string;
  coverImagePathname?: string;
  photos: ImageUrlEntry[];
  videos: VideoUrlEntry[];
  isSample: boolean;
  published: boolean;
}

const EMPTY_ALBUM: AlbumDraft = {
  titleEn: '',
  titleBn: '',
  descriptionEn: '',
  descriptionBn: '',
  category: 'Performances',
  coverImageUrl: '',
  coverImagePathname: '',
  photos: [],
  videos: [],
  isSample: false,
  published: true,
};

export function AdminGalleryAlbumsTab({
  albums,
  onRefresh,
  onFeedback,
}: {
  albums: GalleryAlbum[];
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
}) {
  const formId = useId();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [previewAlbum, setPreviewAlbum] = useState<AlbumDraft | null>(null);
  const [draft, setDraft] = useState<AlbumDraft>(EMPTY_ALBUM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const closeModal = () => {
    setModalOpen(false);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return albums.filter((alb) => {
      if (statusFilter === 'published' && !alb.published) return false;
      if (statusFilter === 'draft' && alb.published) return false;
      if (!q) return true;
      return `${alb.titleEn} ${alb.titleBn} ${alb.category} ${alb.descriptionEn}`
        .toLowerCase()
        .includes(q);
    });
  }, [albums, search, statusFilter]);

  const openCreate = () => {
    setEditingId(null);
    setDraft({
      ...EMPTY_ALBUM,
      photos: [],
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (alb: GalleryAlbum) => {
    setEditingId(alb.id);
    setDraft({
      titleEn: alb.titleEn,
      titleBn: alb.titleBn,
      descriptionEn: alb.descriptionEn || '',
      descriptionBn: alb.descriptionBn || '',
      category: alb.category,
      coverImageUrl: alb.coverImageUrl || alb.photos?.[0]?.url || '',
      coverImagePathname: alb.coverImagePathname || '',
      photos: (alb.photos || []).map((p, idx) => ({
        id: p.id || `photo-${idx}`,
        url: p.url,
        pathname: p.pathname,
        title: p.title,
        alt: p.alt,
        captionEn: p.captionEn || '',
        captionBn: p.captionBn || '',
        size: p.size,
        contentType: p.contentType,
      })),
      videos: normalizeVideoEntries(alb.videos),
      isSample: Boolean(alb.isSample),
      published: Boolean(alb.published),
    });
    setFormError(null);
    setModalOpen(true);
  };

  const persistAlbum = async (overridePublished?: boolean) => {
    setFormError(null);
    const titleEn = draft.titleEn.trim();
    const titleBn = draft.titleBn.trim();
    if (titleEn.length < 2) {
      setFormError('Album Title (English) is required (minimum 2 characters).');
      return;
    }
    if (titleBn.length < 2) {
      setFormError('Album Title (বাংলা) is required (minimum 2 characters).');
      return;
    }

    const existingAlbum = editingId ? albums.find((a) => a.id === editingId) : undefined;
    const legacyPhotoUrls = new Set(
      (existingAlbum?.photos || []).map((p) => (p?.url || '').trim()).filter(Boolean)
    );
    const photoUrlErr = findInvalidImageUrlError(draft.photos, 'Album Photos', legacyPhotoUrls);
    if (photoUrlErr) {
      setFormError(photoUrlErr);
      return;
    }

    const coverCheck = validateImageUrlValue(draft.coverImageUrl, {
      allowLegacyUnchanged: existingAlbum?.coverImageUrl,
    });
    if (!coverCheck.valid) {
      setFormError(`Album Cover Image: ${coverCheck.error}`);
      return;
    }

    const vidErr = findInvalidVideoUrlError(draft.videos, 'Album Videos');
    if (vidErr) {
      setFormError(vidErr);
      return;
    }

    const photos = buildGalleryAlbumPhotosPayload(draft.photos, MAX_ALBUM_IMAGES);
    const videos = buildMediaVideoListPayload(draft.videos, DEFAULT_MAX_MULTI_VIDEOS);
    const coverImageUrl = draft.coverImageUrl.trim() || photos[0]?.url || '';
    const coverImagePathname = isVercelBlobUrl(coverImageUrl)
      ? (draft.coverImagePathname || photos.find((p) => p.url === coverImageUrl)?.pathname || '').trim()
      : '';
    const published = overridePublished !== undefined ? overridePublished : draft.published;

    const previousBlobs = existingAlbum
      ? [
          { url: existingAlbum.coverImageUrl || '', pathname: existingAlbum.coverImagePathname },
          ...(existingAlbum.photos || []).map((p) => ({ url: p.url, pathname: p.pathname })),
        ].filter((b) => isVercelBlobUrl(b.url))
      : [];
    const nextBlobUrls = new Set([coverImageUrl, ...photos.map((p) => p.url)].filter(Boolean));
    const removedBlobs = previousBlobs.filter((b) => !nextBlobUrls.has(b.url));

    setSaving(true);
    try {
      await upsertAdminDoc('galleryAlbums', editingId, {
        titleEn,
        titleBn,
        descriptionEn: draft.descriptionEn.trim(),
        descriptionBn: draft.descriptionBn.trim(),
        category: draft.category,
        coverImageUrl,
        ...(coverImagePathname || editingId ? { coverImagePathname } : {}),
        photos,
        videos,
        isSample: Boolean(draft.isSample),
        published,
      });
      if (removedBlobs.length > 0) {
        void safelyDeleteUnusedBlobs(removedBlobs);
      }
      await onRefresh();
      setModalOpen(false);
      onFeedback(
        `${editingId ? 'Updated' : 'Created'} album "${titleEn}" (${photos.length} photo(s), ${
          published ? 'published live' : 'saved as draft'
        }).`
      );
    } catch (err) {
      const msg = formatErrorForUser(err);
      setFormError(msg);
      onFeedback(msg, true);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (alb: GalleryAlbum) => {
    if (!window.confirm(`Delete album "${alb.titleEn}" and its ${alb.photos?.length || 0} photo(s)?`)) {
      return;
    }
    const candidateBlobs = [
      { url: alb.coverImageUrl || '', pathname: alb.coverImagePathname },
      ...(alb.photos || []).map((p) => ({ url: p.url, pathname: p.pathname })),
    ].filter((b) => isVercelBlobUrl(b.url));
    try {
      await deleteAdminDoc('galleryAlbums', alb.id);
      if (candidateBlobs.length > 0) {
        void safelyDeleteUnusedBlobs(candidateBlobs);
      }
      await onRefresh();
      if (editingId === alb.id) setModalOpen(false);
      onFeedback(`Deleted album "${alb.titleEn}".`);
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    }
  };

  const handleTogglePublish = async (alb: GalleryAlbum) => {
    setTogglingId(alb.id);
    try {
      await togglePublishedAdmin('galleryAlbums', alb.id, !alb.published);
      await onRefresh();
      onFeedback(`"${alb.titleEn}" is now ${!alb.published ? 'Published live' : 'Draft'}.`);
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setTogglingId(null);
    }
  };

  const editingAlbum = editingId ? albums.find((a) => a.id === editingId) ?? null : null;
  const [confirmDemoOpen, setConfirmDemoOpen] = useState(false);
  const [deletingDemos, setDeletingDemos] = useState(false);

  const demoAlbums = useMemo(
    () =>
      albums.filter(
        (alb) =>
          classifyDemoRecord('galleryAlbums', alb as unknown as { id: string } & Record<string, unknown>)
            .isDemo
      ),
    [albums]
  );

  const handleDeleteDemoAlbums = async () => {
    if (demoAlbums.length === 0) return;
    setDeletingDemos(true);
    try {
      const result = await deleteDemoRecordsBatch(
        demoAlbums.map((alb) => ({ collection: 'galleryAlbums', id: alb.id }))
      );
      setConfirmDemoOpen(false);
      await onRefresh();
      if (result.failed.length > 0) {
        onFeedback(
          `Deleted ${result.deleted.length} demo album(s), but ${result.failed.length} failed.`,
          true
        );
      } else {
        onFeedback(`Permanently deleted ${result.deleted.length} demo album(s).`);
      }
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setDeletingDemos(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-4 rounded-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-lg font-semibold text-[#3D1425]">
              Gallery Albums &amp; Multi-Photo Manager
            </h2>
            <p className="text-xs text-[#5A4A42]">
              {albums.length} album(s) ·{' '}
              {albums.reduce((acc, a) => acc + (a.photos?.length || 0), 0)} total photo(s)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {demoAlbums.length > 0 ? (
              <button
                type="button"
                onClick={() => setConfirmDemoOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#7B1E13] text-[#F8F3E9] hover:bg-[#5E160E] rounded-md cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Demo ({demoAlbums.length})
              </button>
            ) : null}
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Create New Album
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
              placeholder="Search albums..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-white text-[#202020] border border-[#7B1E13]/30 rounded-md"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
            className="px-3 py-1.5 text-xs bg-white text-[#202020] border border-[#7B1E13]/30 rounded-md"
          >
            <option value="all">All Visibility</option>
            <option value="published">Published Only</option>
            <option value="draft">Drafts Only</option>
          </select>
        </div>
      </div>

      {/* Album Cards Grid */}
      {filtered.length === 0 ? (
        <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 rounded-sm p-10 text-center">
          <Images className="w-8 h-8 text-[#7B1E13]/70 mx-auto mb-2" />
          <p className="text-sm text-[#5A4A42]">
            {albums.length === 0
              ? 'No photo albums yet. Click "Create New Album" to drag and drop multiple photos.'
              : 'No albums match your filter.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((alb) => {
            const cover = alb.coverImageUrl || alb.photos?.[0]?.url || '';
            const count = alb.photos?.length || 0;
            return (
              <div
                key={alb.id}
                className="bg-[#FCF9F2] border border-[#7B1E13]/25 rounded-sm overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/9] bg-[#3D1425] relative overflow-hidden">
                  {cover ? (
                    <SafeImage
                      src={cover}
                      alt={alb.titleEn}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#F3EAD7]/70 text-xs">
                      No cover photo yet
                    </div>
                  )}
                  <span className="absolute bottom-2 right-2 px-2 py-0.5 text-[11px] font-semibold bg-[#260B15]/85 text-[#F8F3E9] rounded tabular-nums">
                    {count} photo{count === 1 ? '' : 's'}
                    {Array.isArray(alb.videos) && alb.videos.length > 0
                      ? ` · ${alb.videos.length} video${alb.videos.length === 1 ? '' : 's'}`
                      : ''}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-[11px] font-medium text-[#7B1E13]">{alb.category}</span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold rounded ${
                          alb.published
                            ? 'bg-[#1E523A]/15 text-[#1E523A]'
                            : 'bg-[#7B1E13]/10 text-[#7B1E13]'
                        }`}
                      >
                        {alb.published ? 'Published' : 'Draft'}
                      </span>
                      {classifyDemoRecord(
                        'galleryAlbums',
                        alb as unknown as { id: string } & Record<string, unknown>
                      ).isDemo ? (
                        <span className="px-1.5 py-0.5 text-[10px] bg-[#C6A15B]/25 text-[#641E32] rounded">
                          Demo
                        </span>
                      ) : null}
                    </div>
                    <h3 className="text-sm font-serif-display font-semibold text-[#202020]">
                      {alb.titleEn}
                    </h3>
                    <p className="text-xs font-bengali-sans text-[#5A4A42]">{alb.titleBn}</p>
                  </div>

                  <div className="mt-auto flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewAlbum({
                          titleEn: alb.titleEn,
                          titleBn: alb.titleBn,
                          descriptionEn: alb.descriptionEn || '',
                          descriptionBn: alb.descriptionBn || '',
                          category: alb.category,
                          coverImageUrl: cover,
                          photos: (alb.photos || []).map((p, i) => ({
                            id: p.id || `p-${i}`,
                            url: p.url,
                            captionEn: p.captionEn,
                            captionBn: p.captionBn,
                          })),
                          videos: normalizeVideoEntries(alb.videos),
                          isSample: alb.isSample,
                          published: alb.published,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-white border border-[#7B1E13]/25 text-[#3D1425] hover:bg-[#F3EAD7] rounded cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Preview
                    </button>
                    <button
                      type="button"
                      disabled={togglingId === alb.id}
                      onClick={() => handleTogglePublish(alb)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border rounded cursor-pointer disabled:opacity-50 ${
                        alb.published
                          ? 'bg-[#F3EAD7] text-[#3D1425] border-[#7B1E13]/25'
                          : 'bg-[#1E523A] text-white border-[#1E523A]'
                      }`}
                    >
                      {alb.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {alb.published ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(alb)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit / Add Photos
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(alb)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#7B1E13] bg-white border border-[#7B1E13]/30 hover:bg-[#7B1E13]/10 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Album Modal */}
      <AppModal
        open={modalOpen}
        onClose={closeModal}
        size="xl"
        subtitle="Gallery Albums & Photos"
        title={editingId ? 'Edit Album & Manage Photos' : 'Create New Photo Album'}
        closeOnBackdrop={!saving}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewAlbum({ ...draft })}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/30 rounded-md cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                Preview
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={closeModal}
                className="px-3 py-2 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/30 rounded-md cursor-pointer"
              >
                Cancel
              </button>
              {editingAlbum ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDelete(editingAlbum)}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#7B1E13] bg-white border border-[#7B1E13]/35 rounded-md cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Album
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => persistAlbum(false)}
                className="px-3.5 py-2 text-xs font-semibold bg-white text-[#3D1425] border border-[#7B1E13]/35 rounded-md cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Draft'}
              </button>
              <button
                type="submit"
                form={formId}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#3D1425] text-[#F8F3E9] rounded-md cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Saving...' : editingId ? 'Update Album' : 'Save Album'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => persistAlbum(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] rounded-md cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {saving ? 'Publishing...' : 'Publish Album'}
              </button>
            </div>
          </div>
        }
      >
        <form
          id={formId}
          onSubmit={(e) => {
            e.preventDefault();
            persistAlbum();
          }}
          className="space-y-5"
        >
          {formError ? (
            <div
              role="alert"
              className="px-3.5 py-2.5 text-xs font-medium bg-[#7B1E13]/10 border border-[#7B1E13]/45 text-[#7B1E13] rounded-md"
            >
              {formError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1.5">
                Album Title (English) <span className="text-[#7B1E13]">*</span>
              </label>
              <input
                required
                maxLength={160}
                value={draft.titleEn}
                onChange={(e) => setDraft((p) => ({ ...p, titleEn: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1.5">
                Album Title (বাংলা) <span className="text-[#7B1E13]">*</span>
              </label>
              <input
                required
                maxLength={180}
                value={draft.titleBn}
                onChange={(e) => setDraft((p) => ({ ...p, titleBn: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1.5">Category</label>
              <select
                value={draft.category}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, category: e.target.value as GalleryCategory }))
                }
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              >
                {GALLERY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end gap-4 pb-1">
              <label className="flex items-center gap-2 text-xs font-medium text-[#202020] cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.published}
                  onChange={(e) => setDraft((p) => ({ ...p, published: e.target.checked }))}
                  className="w-4 h-4 accent-[#641E32]"
                />
                <span>Published</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-[#202020] cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.isSample}
                  onChange={(e) => setDraft((p) => ({ ...p, isSample: e.target.checked }))}
                  className="w-4 h-4 accent-[#641E32]"
                />
                <span>Mark as Demo</span>
              </label>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1.5">
                Description (English)
              </label>
              <textarea
                rows={2}
                maxLength={1000}
                value={draft.descriptionEn}
                onChange={(e) => setDraft((p) => ({ ...p, descriptionEn: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1.5">
                Description (বাংলা)
              </label>
              <textarea
                rows={2}
                maxLength={1000}
                value={draft.descriptionBn}
                onChange={(e) => setDraft((p) => ({ ...p, descriptionBn: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
            </div>
          </div>

          {/* Multiple Photo Drag & Drop Uploads */}
          <div className="pt-2 border-t border-[#7B1E13]/15">
            <MultiImageUploadField
              label="Album Photographs"
              folder="images/gallery"
              bilingualCaptions
              maxImages={MAX_ALBUM_IMAGES}
              value={draft.photos}
              onChange={(photos) =>
                setDraft((prev) => ({
                  ...prev,
                  photos,
                  coverImageUrl: prev.coverImageUrl || photos.find((p) => p.url.trim())?.url || '',
                  coverImagePathname:
                    prev.coverImagePathname ||
                    photos.find((p) => p.url.trim())?.pathname ||
                    '',
                }))
              }
              helperText="Drag and drop multiple photos at once. Reorder with Up/Down arrows and add optional English/Bengali captions, titles, or alt text."
            />
          </div>

          {/* Optional Cover Image Override */}
          <div className="pt-2 border-t border-[#7B1E13]/15">
            <ImageUploadField
              label="Album Cover Image (Optional — defaults to first album photo)"
              folder="images/gallery"
              value={draft.coverImageUrl}
              pathname={draft.coverImagePathname}
              onChange={(url, meta) =>
                setDraft((prev) => ({
                  ...prev,
                  coverImageUrl: url,
                  coverImagePathname: meta?.pathname || '',
                }))
              }
            />
          </div>

          {/* Optional Album Videos */}
          <div className="pt-2 border-t border-[#7B1E13]/15">
            <MultiVideoUrlField
              label="Album Videos (Optional — Multiple URLs)"
              value={draft.videos}
              onChange={(videos) => setDraft((prev) => ({ ...prev, videos }))}
              helperText="Optionally attach YouTube, Vimeo, Google Drive, or MP4 links to this gallery album."
            />
          </div>
        </form>
      </AppModal>

      {/* Album Preview Modal */}
      <AppModal
        open={Boolean(previewAlbum)}
        onClose={() => setPreviewAlbum(null)}
        size="xl"
        zIndexClass="z-[1100]"
        headerVariant="maroon"
        subtitle={previewAlbum ? `${previewAlbum.category} · ${previewAlbum.photos.length} photo(s)` : undefined}
        title={previewAlbum ? previewAlbum.titleEn || 'Album Preview' : 'Preview'}
        footer={
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setPreviewAlbum(null)}
              className="px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] rounded-md cursor-pointer"
            >
              Close Preview
            </button>
          </div>
        }
      >
        {previewAlbum ? (
          <div className="space-y-4">
            {previewAlbum.descriptionEn ? (
              <p className="text-sm text-[#4A3B35]">{previewAlbum.descriptionEn}</p>
            ) : null}
            {previewAlbum.photos.length === 0 ? (
              <p className="text-xs text-[#5A4A42] py-6 text-center">No photos added to this album yet.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {previewAlbum.photos.map((p, i) => (
                  <figure key={p.id || i} className="border border-[#7B1E13]/20 rounded overflow-hidden">
                    <SafeImage
                      src={p.url}
                      alt={p.captionEn || `Photo ${i + 1}`}
                      className="w-full aspect-[4/3] object-cover"
                    />
                    {(p.captionEn || p.captionBn) ? (
                      <figcaption className="p-2 text-[11px] bg-[#F8F3E9] text-[#3D1425]">
                        {p.captionEn || p.captionBn}
                      </figcaption>
                    ) : null}
                  </figure>
                ))}
              </div>
            )}
            <MediaVideoSection
              videos={buildMediaVideoListPayload(previewAlbum.videos, DEFAULT_MAX_MULTI_VIDEOS)}
              lang="en"
              heading="Album Videos"
              compact
            />
          </div>
        ) : null}
      </AppModal>

      <AppModal
        open={confirmDemoOpen}
        onClose={() => !deletingDemos && setConfirmDemoOpen(false)}
        size="md"
        headerVariant="maroon"
        subtitle="Permanent Database Deletion"
        title={`Delete ${demoAlbums.length} Demo Album(s)?`}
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
              onClick={handleDeleteDemoAlbums}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#7B1E13] text-[#F8F3E9] hover:bg-[#5E160E] disabled:opacity-60 rounded-md cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {deletingDemos ? 'Deleting...' : 'Permanently Delete'}
            </button>
          </div>
        }
      >
        <p className="text-sm text-[#202020] leading-relaxed">
          Permanently remove <strong>{demoAlbums.length}</strong> demo album(s) from the Firestore
          database? Genuine albums, photos, and all Departments entries will remain untouched.
        </p>
      </AppModal>
    </div>
  );
}
