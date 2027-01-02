import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldAlert,
  UploadCloud,
} from 'lucide-react';
import { safelyDeleteUnusedBlobs, uploadImageToVercelBlob } from '../../lib/blobClient';
import { saveSiteContent, upsertAdminDoc } from '../../lib/firestoreService';
import {
  isVercelBlobUrl,
  mapCollectionToBlobFolder,
  validateImageFileForUpload,
  type BlobUploadFolder,
} from '../../utils/blobUpload';
import {
  inspectImageUrlStability,
  verifyImageUrlReachable,
} from '../../utils/imageUrls';
import { formatErrorForUser } from '../../utils/validation';
import { AdminStorageUsageCard } from './AdminStorageUsageCard';
import type {
  AchievementItem,
  ArticleItem,
  CulturalEvent,
  Department,
  GalleryAlbum,
  GalleryItem,
  MediaImageItem,
  OfficialThingItem,
  SiteContent,
  TeamProfile,
  VideoItem,
} from '../../types';

interface ImageAuditItem {
  key: string;
  section: string;
  collection: string;
  docId: string;
  recordTitle: string;
  fieldLabel: string;
  fieldKey: string;
  folder: BlobUploadFolder;
  arrayIndex?: number;
  url: string;
  provider: string;
  isVercelBlob: boolean;
  stable: boolean;
  reason?: string;
}

const SINGLE_PATHNAME_KEY_MAP: Record<string, string> = {
  heroImageUrl: 'heroImagePathname',
  aboutPreviewImageUrl: 'aboutPreviewImagePathname',
  aboutImageUrl: 'aboutImagePathname',
  imageUrl: 'imagePathname',
  photoUrl: 'photoPathname',
  mediaUrl: 'mediaPathname',
  thumbnailUrl: 'thumbnailPathname',
  coverImageUrl: 'coverImagePathname',
};

export function AdminImageHealthTab({
  uid,
  siteContent,
  departments,
  articles,
  events,
  galleryAlbums,
  gallery,
  officialThings,
  videos,
  team,
  achievements,
  onRefresh,
  onFeedback,
}: {
  uid: string;
  siteContent: SiteContent;
  departments: Department[];
  articles: ArticleItem[];
  events: CulturalEvent[];
  galleryAlbums: GalleryAlbum[];
  gallery: GalleryItem[];
  officialThings: OfficialThingItem[];
  videos: VideoItem[];
  team: TeamProfile[];
  achievements: AchievementItem[];
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
}) {
  const [filter, setFilter] = useState<'issues' | 'legacy' | 'blob' | 'all'>('issues');
  const [probeMap, setProbeMap] = useState<Record<string, { status: 'loading' | 'ok' | 'broken'; error?: string }>>({});
  const [scanning, setScanning] = useState(false);
  const [migratingKey, setMigratingKey] = useState<string | null>(null);
  const [migrateProgress, setMigrateProgress] = useState(0);
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const items = useMemo<ImageAuditItem[]>(() => {
    const out: ImageAuditItem[] = [];
    const push = (
      section: string,
      collection: string,
      docId: string,
      recordTitle: string,
      fieldLabel: string,
      fieldKey: string,
      rawUrl: string | undefined,
      arrayIndex?: number,
      explicitFolder?: BlobUploadFolder
    ) => {
      const url = (rawUrl || '').trim();
      if (!url) return;
      const isBlob = isVercelBlobUrl(url);
      const st = inspectImageUrlStability(url);
      out.push({
        key: `${collection}:${docId}:${fieldKey}:${arrayIndex ?? 'single'}`,
        section,
        collection,
        docId,
        recordTitle,
        fieldLabel,
        fieldKey,
        folder: explicitFolder || mapCollectionToBlobFolder(collection),
        arrayIndex,
        url,
        provider: isBlob ? 'Vercel Blob' : st.provider || 'External URL',
        isVercelBlob: isBlob,
        stable: isBlob || st.stable,
        reason: st.reason,
      });
    };

    push('Homepage', 'siteContent', 'main', 'Site Content', 'Hero Primary Image', 'heroImageUrl', siteContent.heroImageUrl, undefined, 'images/home');
    (siteContent.heroImages || []).forEach((img, i) =>
      push('Homepage', 'siteContent', 'main', 'Site Content', `Hero Slide ${i + 1}`, 'heroImages', img?.url, i, 'images/home')
    );
    push('Homepage', 'siteContent', 'main', 'Site Content', 'About Preview Image', 'aboutPreviewImageUrl', siteContent.aboutPreviewImageUrl, undefined, 'images/home');
    (siteContent.aboutPreviewImages || []).forEach((img, i) =>
      push('Homepage', 'siteContent', 'main', 'Site Content', `About Preview Extra ${i + 1}`, 'aboutPreviewImages', img?.url, i, 'images/home')
    );
    push('About Page', 'siteContent', 'main', 'Site Content', 'About Story Image', 'aboutImageUrl', siteContent.aboutImageUrl, undefined, 'images/about');
    (siteContent.aboutImages || []).forEach((img, i) =>
      push('About Page', 'siteContent', 'main', 'Site Content', `About Extra ${i + 1}`, 'aboutImages', img?.url, i, 'images/about')
    );

    departments.forEach((d) => {
      push('Departments', 'departments', d.id, d.nameEn, 'Primary Image', 'imageUrl', d.imageUrl);
      (d.images || []).forEach((img, i) => push('Departments', 'departments', d.id, d.nameEn, `Extra Image ${i + 1}`, 'images', img?.url, i));
    });
    events.forEach((e) => {
      push('Events', 'events', e.id, e.titleEn, 'Cover Image', 'imageUrl', e.imageUrl);
      (e.images || []).forEach((img, i) => push('Events', 'events', e.id, e.titleEn, `Extra Image ${i + 1}`, 'images', img?.url, i));
    });
    articles.forEach((a) => {
      push('Articles', 'articles', a.id, a.titleEn, 'Cover Image', 'imageUrl', a.imageUrl);
      (a.images || []).forEach((img, i) => push('Articles', 'articles', a.id, a.titleEn, `Extra Image ${i + 1}`, 'images', img?.url, i));
    });
    galleryAlbums.forEach((alb) => {
      push('Gallery Albums', 'galleryAlbums', alb.id, alb.titleEn, 'Album Cover', 'coverImageUrl', alb.coverImageUrl);
      (alb.photos || []).forEach((p, i) => push('Gallery Albums', 'galleryAlbums', alb.id, alb.titleEn, `Photo ${i + 1}`, 'photos', p?.url, i));
    });
    gallery.forEach((g) => {
      if (g.mediaType === 'image') {
        push('Gallery Legacy', 'gallery', g.id, g.titleEn, 'Image URL', 'mediaUrl', g.mediaUrl);
      }
    });
    team.forEach((t) => {
      push('Team', 'team', t.id, t.nameEn, 'Profile Photo', 'photoUrl', t.photoUrl);
      (t.images || []).forEach((img, i) => push('Team', 'team', t.id, t.nameEn, `Extra Image ${i + 1}`, 'images', img?.url, i));
    });
    achievements.forEach((a) => {
      push('Achievements', 'achievements', a.id, a.titleEn, 'Cover Image', 'imageUrl', a.imageUrl);
      (a.images || []).forEach((img, i) => push('Achievements', 'achievements', a.id, a.titleEn, `Extra Image ${i + 1}`, 'images', img?.url, i));
    });
    officialThings.forEach((o) => {
      push('Official Things', 'officialThings', o.id, o.titleEn, 'Cover Image', 'imageUrl', o.imageUrl);
      (o.images || []).forEach((img, i) => push('Official Things', 'officialThings', o.id, o.titleEn, `Extra Image ${i + 1}`, 'images', img?.url, i));
    });
    videos.forEach((v) => {
      push('Videos', 'videos', v.id, v.titleEn, 'Thumbnail URL', 'thumbnailUrl', v.thumbnailUrl);
    });

    return out;
  }, [siteContent, departments, events, articles, galleryAlbums, gallery, team, achievements, officialThings, videos]);

  const expiringCount = items.filter((it) => !it.stable).length;
  const brokenCount = items.filter((it) => probeMap[it.key]?.status === 'broken').length;
  const blobCount = items.filter((it) => it.isVercelBlob).length;
  const legacyCount = items.filter((it) => !it.isVercelBlob).length;

  const visibleItems = useMemo(() => {
    if (filter === 'blob') return items.filter((it) => it.isVercelBlob);
    if (filter === 'legacy') return items.filter((it) => !it.isVercelBlob);
    if (filter === 'issues') return items.filter((it) => !it.stable || probeMap[it.key]?.status === 'broken');
    return items;
  }, [items, filter, probeMap]);

  const handleScanAll = async () => {
    setScanning(true);
    const nextInit: Record<string, { status: 'loading' | 'ok' | 'broken'; error?: string }> = {};
    items.forEach((it) => {
      nextInit[it.key] = { status: 'loading' };
    });
    setProbeMap(nextInit);

    const queue = [...items];
    const workerCount = 6;
    await Promise.all(
      Array.from({ length: Math.min(workerCount, queue.length) }, async () => {
        while (queue.length > 0) {
          const item = queue.shift();
          if (!item) break;
          const res = await verifyImageUrlReachable(item.url, 7000);
          setProbeMap((prev) => ({
            ...prev,
            [item.key]: res.reachable
              ? { status: 'ok' }
              : { status: 'broken', error: res.error || 'Failed to load' },
          }));
        }
      })
    );
    setScanning(false);
    onFeedback('Live image check completed across all website sections.');
  };

  const handleMigrateFile = async (item: ImageAuditItem, file: File) => {
    const check = validateImageFileForUpload(file);
    if (!check.valid) {
      onFeedback(check.error || 'Unsupported file format.', true);
      return;
    }

    setMigratingKey(item.key);
    setMigrateProgress(5);
    try {
      const uploaded = await uploadImageToVercelBlob({
        file,
        folder: item.folder,
        onProgress: (pct) => setMigrateProgress(pct),
      });

      const probe = await verifyImageUrlReachable(uploaded.url, 10000);
      if (!probe.reachable) {
        void safelyDeleteUnusedBlobs([{ url: uploaded.url, pathname: uploaded.pathname }]);
        throw new Error(`Uploaded image could not be verified: ${probe.error || 'load failed'}. Previous image was kept intact.`);
      }

      const oldUrl = item.url;
      if (item.collection === 'siteContent') {
        const updated: SiteContent = { ...siteContent };
        if (item.arrayIndex !== undefined) {
          const listKey = item.fieldKey as 'heroImages' | 'aboutPreviewImages' | 'aboutImages';
          const list = [...(updated[listKey] || [])];
          if (list[item.arrayIndex]) {
            list[item.arrayIndex] = {
              ...list[item.arrayIndex],
              url: uploaded.url,
              pathname: uploaded.pathname,
              size: uploaded.size,
              contentType: uploaded.contentType,
            };
            updated[listKey] = list;
          }
        } else {
          const strKey = item.fieldKey as 'heroImageUrl' | 'aboutPreviewImageUrl' | 'aboutImageUrl';
          const pathKey = SINGLE_PATHNAME_KEY_MAP[strKey] as 'heroImagePathname' | 'aboutPreviewImagePathname' | 'aboutImagePathname';
          updated[strKey] = uploaded.url;
          updated[pathKey] = uploaded.pathname;
        }
        await saveSiteContent(updated, uid);
      } else {
        const lists: Record<string, Array<{ id: string } & Record<string, unknown>>> = {
          departments: departments as unknown as Array<{ id: string } & Record<string, unknown>>,
          events: events as unknown as Array<{ id: string } & Record<string, unknown>>,
          articles: articles as unknown as Array<{ id: string } & Record<string, unknown>>,
          galleryAlbums: galleryAlbums as unknown as Array<{ id: string } & Record<string, unknown>>,
          gallery: gallery as unknown as Array<{ id: string } & Record<string, unknown>>,
          team: team as unknown as Array<{ id: string } & Record<string, unknown>>,
          achievements: achievements as unknown as Array<{ id: string } & Record<string, unknown>>,
          officialThings: officialThings as unknown as Array<{ id: string } & Record<string, unknown>>,
          videos: videos as unknown as Array<{ id: string } & Record<string, unknown>>,
        };
        const record = (lists[item.collection] || []).find((r) => r.id === item.docId);
        if (!record) {
          throw new Error('Record no longer exists. Refresh and try again.');
        }

        const patch: Record<string, unknown> = {};
        if (item.arrayIndex !== undefined) {
          const rawList = Array.isArray(record[item.fieldKey])
            ? [...(record[item.fieldKey] as Array<Record<string, unknown> | MediaImageItem>)]
            : [];
          if (rawList[item.arrayIndex]) {
            rawList[item.arrayIndex] = {
              ...(rawList[item.arrayIndex] as Record<string, unknown>),
              url: uploaded.url,
              pathname: uploaded.pathname,
              size: uploaded.size,
              contentType: uploaded.contentType,
            };
            patch[item.fieldKey] = rawList;
          }
        } else {
          patch[item.fieldKey] = uploaded.url;
          const pathKey = SINGLE_PATHNAME_KEY_MAP[item.fieldKey];
          if (pathKey) {
            patch[pathKey] = uploaded.pathname;
          }
        }
        await upsertAdminDoc(item.collection, item.docId, patch);
      }

      if (isVercelBlobUrl(oldUrl) && oldUrl !== uploaded.url) {
        void safelyDeleteUnusedBlobs([{ url: oldUrl }]);
      }

      setProbeMap((prev) => ({ ...prev, [item.key]: { status: 'ok' } }));
      await onRefresh();
      onFeedback(`Migrated "${item.recordTitle}" (${item.fieldLabel}) to permanent Vercel Blob storage.`);
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setMigratingKey(null);
      setMigrateProgress(0);
    }
  };

  return (
    <div className="space-y-6">
      <AdminStorageUsageCard />

      <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 rounded-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif-display text-lg font-semibold text-[#3D1425]">
            Image Health &amp; Vercel Blob Migration
          </h2>
          <p className="text-xs text-[#5A4A42] max-w-2xl mt-0.5">
            Existing working images remain visible automatically. Drag and drop a replacement image on any flagged Discord, Facebook, or external link below to migrate it permanently to your PUBLIC Vercel Blob store — old images are never overwritten until the new upload is verified.
          </p>
        </div>
        <button
          type="button"
          disabled={scanning || items.length === 0}
          onClick={handleScanAll}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-60 rounded-md cursor-pointer"
        >
          {scanning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
          {scanning ? 'Checking Images...' : 'Test All Live Images'}
        </button>
      </div>

      {/* Summary Figures */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FCF9F2] border border-[#7B1E13]/20 p-4 rounded-sm">
          <p className="text-xs text-[#5A4A42]">Total Image References</p>
          <p className="text-2xl font-serif-display font-semibold text-[#3D1425] tabular-nums mt-1">{items.length}</p>
        </div>
        <div className="bg-[#FCF9F2] border border-[#1F5C3A]/25 p-4 rounded-sm">
          <p className="text-xs text-[#1F5C3A]">On Vercel Blob</p>
          <p className="text-2xl font-serif-display font-semibold text-[#1F5C3A] tabular-nums mt-1">{blobCount}</p>
        </div>
        <div className="bg-[#FCF9F2] border border-[#9A3412]/35 p-4 rounded-sm">
          <p className="text-xs text-[#9A3412]">Expiring / Temporary</p>
          <p className="text-2xl font-serif-display font-semibold text-[#9A3412] tabular-nums mt-1">{expiringCount}</p>
        </div>
        <div className="bg-[#FCF9F2] border border-[#7B1E13]/35 p-4 rounded-sm">
          <p className="text-xs text-[#7B1E13]">Failed Live Check</p>
          <p className="text-2xl font-serif-display font-semibold text-[#7B1E13] tabular-nums mt-1">{brokenCount}</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['issues', `Expiring & Broken (${items.filter((it) => !it.stable || probeMap[it.key]?.status === 'broken').length})`],
            ['legacy', `Legacy External (${legacyCount})`],
            ['blob', `Vercel Blob (${blobCount})`],
            ['all', `All Images (${items.length})`],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setFilter(val)}
            className={`px-3.5 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
              filter === val
                ? 'bg-[#641E32] text-[#F8F3E9] border-[#641E32]'
                : 'bg-[#FCF9F2] text-[#3D1425] border-[#7B1E13]/25 hover:bg-[#F3EAD7]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Link List */}
      {visibleItems.length === 0 ? (
        <div className="bg-[#FCF9F2] border border-[#7B1E13]/20 p-8 rounded-sm text-center text-sm text-[#5A4A42]">
          {filter === 'issues'
            ? 'All image links in this view use permanent hosts and passed checks.'
            : 'No image links found in this filter.'}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleItems.map((item) => {
            const probe = probeMap[item.key];
            const isMigrating = migratingKey === item.key;
            const isDragging = draggingKey === item.key;
            return (
              <div
                key={item.key}
                className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-4 rounded-sm space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs text-[#7B1E13] font-medium">
                      {item.section} · {item.fieldLabel}
                    </p>
                    <p className="text-sm font-serif-display font-semibold text-[#202020] truncate">
                      {item.recordTitle}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
                    {item.isVercelBlob ? (
                      <span className="inline-flex items-center gap-1 text-[#1F5C3A]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Vercel Blob
                      </span>
                    ) : item.stable ? (
                      <span className="inline-flex items-center gap-1 text-[#3D1425]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#1F5C3A]" />
                        {item.provider} (Legacy)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#9A3412]">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        {item.provider} (Expiring)
                      </span>
                    )}
                    {probe?.status === 'loading' ? (
                      <span className="inline-flex items-center gap-1 text-[#5A4A42]">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Testing
                      </span>
                    ) : probe?.status === 'broken' ? (
                      <span className="inline-flex items-center gap-1 text-[#7B1E13]">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Broken / 404
                      </span>
                    ) : probe?.status === 'ok' ? (
                      <span className="inline-flex items-center gap-1 text-[#1F5C3A]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Loads now
                      </span>
                    ) : null}
                  </div>
                </div>

                <p className="text-[11px] text-[#5A4A42] break-all font-mono bg-[#F8F3E9] px-2.5 py-1.5 rounded border border-[#7B1E13]/15">
                  {item.url}
                </p>

                {/* Drag & Drop Upload & Migrate */}
                <div
                  onDragEnter={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDraggingKey(item.key);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (draggingKey !== item.key) setDraggingKey(item.key);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDraggingKey(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDraggingKey(null);
                    const file = e.dataTransfer?.files?.[0];
                    if (file && !isMigrating) void handleMigrateFile(item, file);
                  }}
                  className={`flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 border border-dashed rounded-md transition-colors ${
                    isDragging
                      ? 'border-[#641E32] bg-[#641E32]/10'
                      : 'border-[#7B1E13]/30 bg-white'
                  }`}
                >
                  <input
                    ref={(el) => {
                      fileInputRefs.current[item.key] = el;
                    }}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    className="sr-only"
                    disabled={isMigrating}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleMigrateFile(item, file);
                      e.target.value = '';
                    }}
                  />
                  <span className="text-[11px] text-[#5A4A42]">
                    {isMigrating
                      ? `Uploading to ${item.folder}... ${migrateProgress}%`
                      : `Drop JPG, PNG, or WebP here to migrate into ${item.folder}/`}
                  </span>
                  <button
                    type="button"
                    disabled={isMigrating}
                    onClick={() => fileInputRefs.current[item.key]?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-50 rounded cursor-pointer shrink-0"
                  >
                    {isMigrating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <UploadCloud className="w-3.5 h-3.5" />
                    )}
                    {isMigrating
                      ? 'Uploading...'
                      : item.isVercelBlob
                      ? 'Replace Image'
                      : 'Upload & Migrate'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
