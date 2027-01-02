import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  RefreshCw,
  Save,
  ShieldAlert,
} from 'lucide-react';
import { saveSiteContent, upsertAdminDoc } from '../../lib/firestoreService';
import {
  inspectImageUrlStability,
  PERMANENT_IMAGE_HOST_GUIDES,
  validateImageUrlValue,
  verifyImageUrlReachable,
} from '../../utils/imageUrls';
import { formatErrorForUser } from '../../utils/validation';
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
  arrayIndex?: number;
  url: string;
  provider: string;
  stable: boolean;
  reason?: string;
}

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
  const [filter, setFilter] = useState<'issues' | 'all' | 'permanent'>('issues');
  const [probeMap, setProbeMap] = useState<Record<string, { status: 'loading' | 'ok' | 'broken'; error?: string }>>({});
  const [scanning, setScanning] = useState(false);
  const [replacements, setReplacements] = useState<Record<string, string>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);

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
      arrayIndex?: number
    ) => {
      const url = (rawUrl || '').trim();
      if (!url) return;
      const st = inspectImageUrlStability(url);
      out.push({
        key: `${collection}:${docId}:${fieldKey}:${arrayIndex ?? 'single'}`,
        section,
        collection,
        docId,
        recordTitle,
        fieldLabel,
        fieldKey,
        arrayIndex,
        url,
        provider: st.provider || 'External URL',
        stable: st.stable,
        reason: st.reason,
      });
    };

    push('Homepage', 'siteContent', 'main', 'Site Content', 'Hero Primary Image', 'heroImageUrl', siteContent.heroImageUrl);
    (siteContent.heroImages || []).forEach((img, i) =>
      push('Homepage', 'siteContent', 'main', 'Site Content', `Hero Slide ${i + 1}`, 'heroImages', img?.url, i)
    );
    push('Homepage', 'siteContent', 'main', 'Site Content', 'About Preview Image', 'aboutPreviewImageUrl', siteContent.aboutPreviewImageUrl);
    (siteContent.aboutPreviewImages || []).forEach((img, i) =>
      push('Homepage', 'siteContent', 'main', 'Site Content', `About Preview Extra ${i + 1}`, 'aboutPreviewImages', img?.url, i)
    );
    push('About Page', 'siteContent', 'main', 'Site Content', 'About Story Image', 'aboutImageUrl', siteContent.aboutImageUrl);
    (siteContent.aboutImages || []).forEach((img, i) =>
      push('About Page', 'siteContent', 'main', 'Site Content', `About Extra ${i + 1}`, 'aboutImages', img?.url, i)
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
  const permanentCount = items.filter((it) => it.stable).length;

  const visibleItems = useMemo(() => {
    if (filter === 'permanent') return items.filter((it) => it.stable);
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

  const handleReplace = async (item: ImageAuditItem) => {
    const newUrl = (replacements[item.key] || '').trim();
    if (!newUrl) {
      onFeedback('Paste a permanent direct image URL before clicking Save.', true);
      return;
    }
    const check = validateImageUrlValue(newUrl);
    if (!check.valid) {
      onFeedback(check.error || 'Enter a permanent image URL.', true);
      return;
    }

    setSavingKey(item.key);
    try {
      const probe = await verifyImageUrlReachable(newUrl, 8000);
      if (!probe.reachable) {
        onFeedback(`Could not verify replacement image: ${probe.error || 'Image failed to load.'}`, true);
        setSavingKey(null);
        return;
      }

      if (item.collection === 'siteContent') {
        const updated: SiteContent = { ...siteContent };
        if (item.arrayIndex !== undefined) {
          const listKey = item.fieldKey as 'heroImages' | 'aboutPreviewImages' | 'aboutImages';
          const list = [...(updated[listKey] || [])];
          if (list[item.arrayIndex]) {
            list[item.arrayIndex] = { ...list[item.arrayIndex], url: newUrl };
            updated[listKey] = list;
          }
        } else {
          const strKey = item.fieldKey as 'heroImageUrl' | 'aboutPreviewImageUrl' | 'aboutImageUrl';
          updated[strKey] = newUrl;
        }
        await saveSiteContent(updated, uid);
      } else {
        const findRecord = () => {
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
          return (lists[item.collection] || []).find((r) => r.id === item.docId);
        };
        const record = findRecord();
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
              url: newUrl,
            };
            patch[item.fieldKey] = rawList;
          }
        } else {
          patch[item.fieldKey] = newUrl;
        }
        await upsertAdminDoc(item.collection, item.docId, patch);
      }

      setReplacements((prev) => {
        const next = { ...prev };
        delete next[item.key];
        return next;
      });
      setProbeMap((prev) => ({ ...prev, [item.key]: { status: 'ok' } }));
      await onRefresh();
      onFeedback(`Replaced "${item.recordTitle}" (${item.fieldLabel}) with a verified permanent URL.`);
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 rounded-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif-display text-lg font-semibold text-[#3D1425]">
            Image Health &amp; Permanent Link Repair
          </h2>
          <p className="text-xs text-[#5A4A42] max-w-2xl mt-0.5">
            Discord and Facebook CDN links contain expiring signatures that break after 1–2 days. New temporary, expiring, blob, or viewer URLs are now blocked automatically. Replace flagged links below with permanent URLs.
          </p>
        </div>
        <button
          type="button"
          disabled={scanning || items.length === 0}
          onClick={handleScanAll}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-60 rounded-md cursor-pointer"
        >
          {scanning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
          {scanning ? 'Checking Links...' : 'Test All Live Images'}
        </button>
      </div>

      {/* Summary Figures */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FCF9F2] border border-[#7B1E13]/20 p-4 rounded-sm">
          <p className="text-xs text-[#5A4A42]">Total Image Links</p>
          <p className="text-2xl font-serif-display font-semibold text-[#3D1425] tabular-nums mt-1">{items.length}</p>
        </div>
        <div className="bg-[#FCF9F2] border border-[#1F5C3A]/25 p-4 rounded-sm">
          <p className="text-xs text-[#1F5C3A]">Permanent Hosts</p>
          <p className="text-2xl font-serif-display font-semibold text-[#1F5C3A] tabular-nums mt-1">{permanentCount}</p>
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

      {/* Free Permanent Hosting Guide */}
      <div className="bg-[#FCF9F2] border border-[#C6A15B]/60 p-5 rounded-sm space-y-3">
        <h3 className="text-sm font-serif-display font-semibold text-[#641E32]">
          Recommended Free Permanent Image Hosts (No Expiry)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PERMANENT_IMAGE_HOST_GUIDES.map((host) => (
            <a
              key={host.name}
              href={host.url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 bg-[#F8F3E9] border border-[#7B1E13]/20 hover:border-[#641E32] rounded-sm transition-colors flex flex-col gap-1"
            >
              <span className="text-xs font-semibold text-[#3D1425] inline-flex items-center gap-1">
                {host.name} <ExternalLink className="w-3 h-3 text-[#7B1E13]" />
              </span>
              <span className="text-[11px] text-[#5A4A42] leading-snug">{host.note}</span>
            </a>
          ))}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['issues', `Expiring & Broken (${items.filter((it) => !it.stable || probeMap[it.key]?.status === 'broken').length})`],
            ['all', `All Links (${items.length})`],
            ['permanent', `Permanent (${permanentCount})`],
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
            const isSaving = savingKey === item.key;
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
                    {item.stable ? (
                      <span className="inline-flex items-center gap-1 text-[#1F5C3A]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {item.provider}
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

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    inputMode="url"
                    aria-label={`Replacement permanent URL for ${item.recordTitle} ${item.fieldLabel}`}
                    value={replacements[item.key] || ''}
                    onChange={(e) =>
                      setReplacements((prev) => ({ ...prev, [item.key]: e.target.value }))
                    }
                    placeholder="Paste permanent direct URL (https://res.cloudinary.com/... or https://i.postimg.cc/...)"
                    className="flex-1 min-w-0 px-3 py-2 text-xs bg-white text-[#202020] placeholder:text-[#5A4A42]/70 border border-[#7B1E13]/30 rounded-md focus:outline-none focus:border-[#641E32]"
                  />
                  <button
                    type="button"
                    disabled={isSaving || !(replacements[item.key] || '').trim()}
                    onClick={() => handleReplace(item)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-50 rounded-md cursor-pointer shrink-0"
                  >
                    {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    Verify &amp; Replace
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
