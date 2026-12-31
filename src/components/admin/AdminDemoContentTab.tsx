import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { deleteDemoRecordsBatch } from '../../lib/firestoreService';
import {
  collectDemoEntries,
  DELETABLE_DEMO_SECTIONS,
  DEMO_SECTION_LABELS,
  type DemoEntryItem,
  type DemoSectionKey,
} from '../../utils/demoContent';
import { formatErrorForUser } from '../../utils/validation';
import { AppModal } from '../ui/AppModal';
import type {
  AchievementItem,
  ArticleItem,
  CulturalEvent,
  Department,
  GalleryAlbum,
  GalleryItem,
  NoticeItem,
  TeamProfile,
} from '../../types';

interface AdminDemoContentTabProps {
  departments: Department[];
  articles: ArticleItem[];
  events: CulturalEvent[];
  galleryAlbums: GalleryAlbum[];
  gallery: GalleryItem[];
  notices: NoticeItem[];
  team: TeamProfile[];
  achievements: AchievementItem[];
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
}

type ConfirmState =
  | { mode: 'single'; items: DemoEntryItem[] }
  | { mode: 'selected'; items: DemoEntryItem[] }
  | { mode: 'all'; items: DemoEntryItem[] }
  | null;

export function AdminDemoContentTab({
  departments,
  articles,
  events,
  galleryAlbums,
  gallery,
  notices,
  team,
  achievements,
  onRefresh,
  onFeedback,
}: AdminDemoContentTabProps) {
  const [sectionFilter, setSectionFilter] = useState<'all' | DemoSectionKey>('all');
  const [search, setSearch] = useState('');
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [confirmState, setConfirmState] = useState<ConfirmState>(null);
  const [deleting, setDeleting] = useState(false);
  const [scanning, setScanning] = useState(false);

  const demoEntries = useMemo(
    () =>
      collectDemoEntries({
        articles: articles as unknown as ({ id: string } & Record<string, unknown>)[],
        events: events as unknown as ({ id: string } & Record<string, unknown>)[],
        galleryAlbums: galleryAlbums as unknown as ({ id: string } & Record<string, unknown>)[],
        gallery: gallery as unknown as ({ id: string } & Record<string, unknown>)[],
        notices: notices as unknown as ({ id: string } & Record<string, unknown>)[],
        team: team as unknown as ({ id: string } & Record<string, unknown>)[],
        achievements: achievements as unknown as ({ id: string } & Record<string, unknown>)[],
      }),
    [articles, events, galleryAlbums, gallery, notices, team, achievements]
  );

  const sectionCounts = useMemo(() => {
    const counts: Record<DemoSectionKey, number> = {
      articles: 0,
      events: 0,
      galleryAlbums: 0,
      gallery: 0,
      notices: 0,
      team: 0,
      achievements: 0,
    };
    demoEntries.forEach((entry) => {
      counts[entry.collection] += 1;
    });
    return counts;
  }, [demoEntries]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return demoEntries.filter((entry) => {
      if (sectionFilter !== 'all' && entry.collection !== sectionFilter) return false;
      if (!q) return true;
      return `${entry.titleEn} ${entry.titleBn} ${entry.sectionLabel} ${entry.id} ${entry.reason}`
        .toLowerCase()
        .includes(q);
    });
  }, [demoEntries, sectionFilter, search]);

  const validSelectedEntries = useMemo(
    () => demoEntries.filter((entry) => selectedKeys.has(entry.key)),
    [demoEntries, selectedKeys]
  );

  const allVisibleSelected =
    filteredEntries.length > 0 && filteredEntries.every((entry) => selectedKeys.has(entry.key));

  const toggleSelectOne = (key: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        filteredEntries.forEach((entry) => next.delete(entry.key));
      } else {
        filteredEntries.forEach((entry) => next.add(entry.key));
      }
      return next;
    });
  };

  const handleRescan = async () => {
    setScanning(true);
    try {
      await onRefresh();
      onFeedback('Database scan complete.');
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setScanning(false);
    }
  };

  const executeDelete = async () => {
    if (!confirmState || confirmState.items.length === 0) return;
    setDeleting(true);
    try {
      const result = await deleteDemoRecordsBatch(
        confirmState.items.map((item) => ({ collection: item.collection, id: item.id }))
      );
      const deletedKeySet = new Set(result.deleted.map((d) => `${d.collection}:${d.id}`));
      setSelectedKeys((prev) => {
        const next = new Set(prev);
        deletedKeySet.forEach((k) => next.delete(k));
        return next;
      });
      setConfirmState(null);
      await onRefresh();

      if (result.failed.length > 0) {
        onFeedback(
          `Deleted ${result.deleted.length} demo record(s), but ${result.failed.length} could not be deleted. Check permissions and try again.`,
          true
        );
      } else {
        onFeedback(
          `Permanently deleted ${result.deleted.length} demo record(s) from the database. Departments and genuine records were kept untouched.`
        );
      }
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setDeleting(false);
    }
  };

  const confirmAffectedSections = useMemo(() => {
    if (!confirmState) return [];
    const counts = new Map<string, number>();
    confirmState.items.forEach((item) => {
      counts.set(item.sectionLabel, (counts.get(item.sectionLabel) || 0) + 1);
    });
    return Array.from(counts.entries());
  }, [confirmState]);

  return (
    <div className="space-y-5">
      {/* Header & Summary */}
      <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 sm:p-6 rounded-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-xl font-semibold text-[#3D1425]">
              Demo Content Management
            </h2>
            <p className="text-xs text-[#5A4A42] mt-1 max-w-2xl leading-relaxed">
              Inspect and permanently delete automatically generated demo, sample, or placeholder
              records from the database (including unpublished drafts). Genuine content, user
              applications, approved members, and <strong>Departments</strong> are never affected by
              bulk deletion.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={scanning}
              onClick={handleRescan}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#F3EAD7] disabled:opacity-60 rounded-md cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
              {scanning ? 'Scanning...' : 'Rescan Database'}
            </button>
            <button
              type="button"
              disabled={demoEntries.length === 0 || deleting}
              onClick={() => setConfirmState({ mode: 'all', items: demoEntries })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#7B1E13] text-[#F8F3E9] hover:bg-[#5E160E] disabled:opacity-45 rounded-md cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete All Demo Content ({demoEntries.length})
            </button>
          </div>
        </div>

        {/* Summary Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="bg-[#F8F3E9] border border-[#7B1E13]/20 p-3.5 rounded-sm">
            <p className="text-[11px] text-[#5A4A42]">Remaining Demo Records</p>
            <p className="text-2xl font-serif-display font-semibold text-[#641E32] tabular-nums mt-0.5">
              {demoEntries.length}
            </p>
          </div>
          <div className="bg-[#F8F3E9] border border-[#7B1E13]/20 p-3.5 rounded-sm">
            <p className="text-[11px] text-[#5A4A42]">Selected to Delete</p>
            <p className="text-2xl font-serif-display font-semibold text-[#3D1425] tabular-nums mt-0.5">
              {validSelectedEntries.length}
            </p>
          </div>
          <div className="bg-[#1E523A]/8 border border-[#1E523A]/30 p-3.5 rounded-sm">
            <p className="text-[11px] text-[#1E523A] flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              Protected Departments
            </p>
            <p className="text-2xl font-serif-display font-semibold text-[#1E523A] tabular-nums mt-0.5">
              {departments.length || 6}
            </p>
          </div>
          <div className="bg-[#F8F3E9] border border-[#7B1E13]/20 p-3.5 rounded-sm">
            <p className="text-[11px] text-[#5A4A42]">Genuine Records Untouched</p>
            <p className="text-2xl font-serif-display font-semibold text-[#3D1425] tabular-nums mt-0.5">
              {Math.max(
                0,
                articles.length +
                  events.length +
                  galleryAlbums.length +
                  gallery.length +
                  notices.length +
                  team.length +
                  achievements.length -
                  demoEntries.length
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Protected Departments Banner */}
      <div className="bg-[#1E523A]/8 border border-[#1E523A]/30 px-4 py-3 rounded-sm flex items-start gap-2.5 text-xs text-[#1E523A]">
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Departments Protection Active:</strong> Existing Departments entries (
          {departments.length > 0 ? departments.length : 6}) are preserved by policy and are
          permanently excluded from Demo Content detection and bulk deletion.
        </p>
      </div>

      {/* Filters & Bulk Toolbar */}
      <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-4 rounded-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSectionFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer ${
                sectionFilter === 'all'
                  ? 'bg-[#641E32] text-[#F8F3E9] border-[#641E32]'
                  : 'bg-white text-[#3D1425] border-[#7B1E13]/25 hover:bg-[#F3EAD7]'
              }`}
            >
              All ({demoEntries.length})
            </button>
            {DELETABLE_DEMO_SECTIONS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSectionFilter(sec)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer ${
                  sectionFilter === sec
                    ? 'bg-[#641E32] text-[#F8F3E9] border-[#641E32]'
                    : 'bg-white text-[#3D1425] border-[#7B1E13]/25 hover:bg-[#F3EAD7]'
                }`}
              >
                {DEMO_SECTION_LABELS[sec]} ({sectionCounts[sec]})
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-[#7B1E13] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search demo title, section, or ID..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-white text-[#202020] placeholder:text-[#5A4A42]/70 border border-[#7B1E13]/30 rounded-md focus:outline-none focus:border-[#641E32]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {filteredEntries.length > 0 ? (
              <button
                type="button"
                onClick={toggleSelectAllVisible}
                className="px-3 py-1.5 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#F3EAD7] rounded-md cursor-pointer"
              >
                {allVisibleSelected ? 'Unselect Visible' : 'Select All Visible'}
              </button>
            ) : null}
            {validSelectedEntries.length > 0 ? (
              <button
                type="button"
                disabled={deleting}
                onClick={() =>
                  setConfirmState({ mode: 'selected', items: validSelectedEntries })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#7B1E13] text-[#F8F3E9] hover:bg-[#5E160E] disabled:opacity-60 rounded-md cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Selected ({validSelectedEntries.length})
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Results List */}
      <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 rounded-sm overflow-hidden">
        {demoEntries.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <CheckCircle2 className="w-9 h-9 text-[#1E523A] mx-auto" />
            <h3 className="font-serif-display text-lg font-semibold text-[#3D1425]">
              No Demo Content Found
            </h3>
            <p className="text-xs text-[#5A4A42] max-w-md mx-auto leading-relaxed">
              Your database has no detected demo, sample, or placeholder entries across Articles,
              Events, Gallery Albums, Single Photos, Notices, Team Members, or Achievements. Only
              your protected Departments and genuine content remain.
            </p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <p className="text-sm text-[#5A4A42] p-10 text-center">
            No demo entries match your current section filter or search query.
          </p>
        ) : (
          <div className="divide-y divide-[#7B1E13]/15">
            {filteredEntries.map((entry) => {
              const checked = selectedKeys.has(entry.key);
              return (
                <div
                  key={entry.key}
                  className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                    checked ? 'bg-[#C6A15B]/12' : 'hover:bg-[#F8F3E9]/80'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelectOne(entry.key)}
                      aria-label={`Select ${entry.titleEn}`}
                      className="w-4 h-4 mt-1 accent-[#641E32] shrink-0 cursor-pointer"
                    />
                    {entry.thumbnailUrl ? (
                      <img
                        src={entry.thumbnailUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="w-16 h-12 rounded object-cover shrink-0 bg-[#3D1425]"
                      />
                    ) : null}
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 text-[10px] font-semibold bg-[#641E32] text-[#F8F3E9] rounded">
                          {entry.sectionLabel}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-semibold rounded ${
                            entry.published
                              ? 'bg-[#1E523A]/15 text-[#1E523A]'
                              : 'bg-[#7B1E13]/10 text-[#7B1E13]'
                          }`}
                        >
                          {entry.published ? 'Published' : 'Draft'}
                        </span>
                        <span className="px-1.5 py-0.5 text-[10px] font-medium bg-[#C6A15B]/25 text-[#3D1425] rounded">
                          {entry.reason}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#202020] break-words">
                        {entry.titleEn}
                      </p>
                      {entry.titleBn ? (
                        <p className="text-xs font-bengali-sans text-[#4A3B35] break-words">
                          {entry.titleBn}
                        </p>
                      ) : null}
                      <p className="text-[11px] text-[#5A4A42] font-mono break-all">
                        ID: {entry.id}
                        {entry.meta ? ` · ${entry.meta}` : ''}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setConfirmState({ mode: 'single', items: [entry] })}
                    className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-[#7B1E13] bg-white border border-[#7B1E13]/35 hover:bg-[#7B1E13]/10 rounded cursor-pointer shrink-0 self-start sm:self-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      <AppModal
        open={Boolean(confirmState)}
        onClose={() => !deleting && setConfirmState(null)}
        size="md"
        headerVariant="maroon"
        subtitle="Permanent Database Deletion"
        title={
          confirmState?.mode === 'all'
            ? 'Delete All Demo Content?'
            : confirmState?.mode === 'selected'
            ? `Delete ${confirmState.items.length} Selected Demo Record(s)?`
            : 'Delete Demo Record?'
        }
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={deleting}
              onClick={() => setConfirmState(null)}
              className="px-4 py-2 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#F3EAD7] rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={executeDelete}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#7B1E13] text-[#F8F3E9] hover:bg-[#5E160E] disabled:opacity-60 rounded-md cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {deleting ? 'Deleting...' : 'Permanently Delete'}
            </button>
          </div>
        }
      >
        {confirmState ? (
          <div className="space-y-4 text-xs sm:text-sm text-[#202020]">
            <div className="p-3.5 bg-[#7B1E13]/10 border border-[#7B1E13]/35 rounded-sm flex items-start gap-2.5 text-[#7B1E13]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                This will permanently remove{' '}
                <strong>{confirmState.items.length} demo record(s)</strong> from the Firestore
                database. This action cannot be undone.
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#3D1425]">Affected sections:</p>
              <ul className="list-disc pl-5 space-y-0.5 text-xs text-[#4A3B35]">
                {confirmAffectedSections.map(([label, count]) => (
                  <li key={label}>
                    <strong>{label}:</strong> {count} demo record{count === 1 ? '' : 's'}
                  </li>
                ))}
              </ul>
            </div>

            {confirmState.items.length <= 6 ? (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#3D1425]">Records to delete:</p>
                <ul className="space-y-1 text-xs text-[#4A3B35] bg-[#FCF9F2] border border-[#7B1E13]/20 p-3 rounded-sm">
                  {confirmState.items.map((it) => (
                    <li key={it.key} className="break-words">
                      <span className="font-medium text-[#641E32]">{it.sectionLabel}:</span>{' '}
                      {it.titleEn}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <p className="text-xs text-[#1E523A] bg-[#1E523A]/8 border border-[#1E523A]/25 px-3 py-2 rounded-sm">
              <strong>Protected:</strong> Departments, genuine articles/events/gallery items, real
              team profiles, membership applications, approved members, and contact messages will{' '}
              <strong>NOT</strong> be deleted.
            </p>
          </div>
        ) : null}
      </AppModal>
    </div>
  );
}
