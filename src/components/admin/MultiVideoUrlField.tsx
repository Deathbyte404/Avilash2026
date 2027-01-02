import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Film,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  createEmptyVideoEntry,
  DEFAULT_MAX_MULTI_VIDEOS,
  getYouTubeThumbnailUrl,
  isSafeDisplayImageUrl,
  isSafeHttpUrl,
  MAX_VIDEO_URL_LENGTH,
  parseVideoSource,
  type VideoUrlEntry,
} from '../../utils/media';

interface MultiVideoUrlFieldProps {
  label: string;
  value: VideoUrlEntry[];
  onChange: (next: VideoUrlEntry[]) => void;
  maxVideos?: number;
  helperText?: string;
}

function getSourceBadgeLabel(url: string): { label: string; isError: boolean } {
  const trimmed = (url || '').trim();
  if (!trimmed) return { label: 'Empty', isError: false };
  if (!isSafeHttpUrl(trimmed)) return { label: 'Invalid URL', isError: true };
  const parsed = parseVideoSource(trimmed);
  switch (parsed.kind) {
    case 'youtube':
      return { label: 'YouTube', isError: false };
    case 'vimeo':
      return { label: 'Vimeo', isError: false };
    case 'drive':
      return { label: 'Google Drive', isError: false };
    case 'video':
      return { label: 'Direct Video', isError: false };
    case 'external':
      return { label: 'External Link', isError: false };
    default:
      return { label: 'Invalid URL', isError: true };
  }
}

function VideoThumbPreview({ url, thumbnailUrl, title }: { url: string; thumbnailUrl: string; title: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const effectiveThumb =
    (thumbnailUrl || '').trim() || getYouTubeThumbnailUrl((url || '').trim());
  const isSafe = Boolean(effectiveThumb) && isSafeDisplayImageUrl(effectiveThumb);
  const hasError = isSafe && failedSrc === effectiveThumb;

  if (!isSafe || hasError) {
    return (
      <div className="w-full sm:w-28 aspect-video shrink-0 rounded-md border border-dashed border-[#7B1E13]/30 bg-[#3D1425]/90 flex flex-col items-center justify-center text-[#E7CD91]">
        {hasError ? (
          <>
            <AlertCircle className="w-4 h-4 mb-0.5 text-[#E7CD91]" />
            <span className="text-[10px]">Thumb failed</span>
          </>
        ) : (
          <>
            <Film className="w-5 h-5 mb-0.5 opacity-80" />
            <span className="text-[10px] text-[#F3EAD7]/85">Video</span>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="w-full sm:w-28 aspect-video shrink-0 rounded-md border border-[#7B1E13]/30 bg-[#260B15] overflow-hidden">
      <img
        key={effectiveThumb}
        src={effectiveThumb}
        alt={title || 'Video thumbnail preview'}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(effectiveThumb)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

export function MultiVideoUrlField({
  label,
  value,
  onChange,
  maxVideos = DEFAULT_MAX_MULTI_VIDEOS,
  helperText,
}: MultiVideoUrlFieldProps) {
  const items = Array.isArray(value) ? value : [];
  const validCount = items.filter((it) => (it.url || '').trim().length > 0).length;

  const handleAdd = () => {
    if (items.length >= maxVideos) return;
    onChange([...items, createEmptyVideoEntry(items.length + 1)]);
  };

  const handleRemove = (idx: number) => {
    onChange(items.filter((_, i) => i !== idx));
  };

  const handleMove = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  const handleUpdate = (idx: number, patch: Partial<VideoUrlEntry>) => {
    onChange(items.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-[#3D1425]">{label}</label>
        <span className="text-[11px] font-medium text-[#5A4A42] tabular-nums">
          {validCount} video{validCount === 1 ? '' : 's'} · {items.length} / {maxVideos} slot{items.length === 1 ? '' : 's'}
        </span>
      </div>

      {helperText ? <p className="text-[11px] text-[#5A4A42]">{helperText}</p> : null}

      {items.length === 0 ? (
        <div className="p-4 border border-dashed border-[#7B1E13]/30 bg-[#F8F3E9]/70 rounded-md text-center">
          <p className="text-xs text-[#5A4A42]">
            No videos attached (optional). Add YouTube, Vimeo, Google Drive, or direct MP4 links anytime.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => {
            const badge = getSourceBadgeLabel(item.url);
            const urlTrimmed = (item.url || '').trim();
            const thumbTrimmed = (item.thumbnailUrl || '').trim();
            const thumbInvalid =
              Boolean(thumbTrimmed) && !isSafeDisplayImageUrl(thumbTrimmed);
            const itemLabel = `Video ${idx + 1}`;

            return (
              <div
                key={item.id || idx}
                className="p-3.5 bg-[#F8F3E9]/85 border border-[#7B1E13]/25 rounded-md space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-serif-display font-semibold text-[#641E32]">
                      {itemLabel}
                    </span>
                    {urlTrimmed ? (
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                          badge.isError
                            ? 'bg-[#7B1E13]/10 text-[#7B1E13] border-[#7B1E13]/35'
                            : 'bg-[#C6A15B]/20 text-[#3D1425] border-[#C6A15B]/45'
                        }`}
                      >
                        {badge.label}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleUpdate(idx, { published: !item.published })}
                      aria-label={item.published ? `Unpublish ${itemLabel}` : `Publish ${itemLabel}`}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium border rounded cursor-pointer ${
                        item.published
                          ? 'bg-[#2E5A3C]/10 text-[#2E5A3C] border-[#2E5A3C]/30'
                          : 'bg-[#F3EAD7] text-[#5A4A42] border-[#7B1E13]/25'
                      }`}
                    >
                      {item.published ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      <span>{item.published ? 'Published' : 'Hidden'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMove(idx, idx - 1)}
                      aria-label={`Move ${itemLabel} up`}
                      title="Move Up"
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-white text-[#3D1425] border border-[#7B1E13]/25 hover:bg-[#F3EAD7] disabled:opacity-40 rounded cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => handleMove(idx, idx + 1)}
                      aria-label={`Move ${itemLabel} down`}
                      title="Move Down"
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-white text-[#3D1425] border border-[#7B1E13]/25 hover:bg-[#F3EAD7] disabled:opacity-40 rounded cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(idx)}
                      aria-label={`Remove ${itemLabel}`}
                      title="Remove Video"
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#7B1E13] bg-white border border-[#7B1E13]/30 hover:bg-[#7B1E13]/10 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 items-start">
                  <VideoThumbPreview
                    url={item.url}
                    thumbnailUrl={item.thumbnailUrl}
                    title={item.titleEn || item.titleBn}
                  />

                  <div className="flex-1 min-w-0 w-full space-y-2">
                    <input
                      type="text"
                      inputMode="url"
                      aria-label={`${itemLabel} URL`}
                      value={item.url}
                      maxLength={MAX_VIDEO_URL_LENGTH}
                      placeholder="Video URL (YouTube, Vimeo, Google Drive, or direct MP4 https://...)"
                      onChange={(e) => handleUpdate(idx, { url: e.target.value })}
                      className={`w-full px-3 py-2 text-sm bg-white text-[#202020] placeholder:text-[#5A4A42]/70 border rounded-md focus:outline-none focus:border-[#641E32] ${
                        badge.isError ? 'border-[#7B1E13]' : 'border-[#7B1E13]/35'
                      }`}
                    />
                    {badge.isError ? (
                      <p role="alert" className="text-[11px] text-[#7B1E13] font-medium">
                        Enter a valid http:// or https:// video URL.
                      </p>
                    ) : null}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        aria-label={`${itemLabel} Title (English)`}
                        value={item.titleEn}
                        maxLength={180}
                        placeholder="Video Title (English)"
                        onChange={(e) => handleUpdate(idx, { titleEn: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs bg-white text-[#202020] placeholder:text-[#5A4A42]/70 border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                      />
                      <input
                        type="text"
                        aria-label={`${itemLabel} Title (বাংলা)`}
                        value={item.titleBn}
                        maxLength={200}
                        placeholder="ভিডিও শিরোনাম (বাংলা, ঐচ্ছিক)"
                        onChange={(e) => handleUpdate(idx, { titleBn: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs bg-white text-[#202020] placeholder:text-[#5A4A42]/70 border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        aria-label={`${itemLabel} Description (English)`}
                        value={item.descriptionEn}
                        maxLength={1000}
                        placeholder="Short description (English, optional)"
                        onChange={(e) => handleUpdate(idx, { descriptionEn: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs bg-white text-[#202020] placeholder:text-[#5A4A42]/70 border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                      />
                      <input
                        type="text"
                        aria-label={`${itemLabel} Description (বাংলা)`}
                        value={item.descriptionBn}
                        maxLength={1000}
                        placeholder="সংক্ষিপ্ত বিবরণ (বাংলা, ঐচ্ছিক)"
                        onChange={(e) => handleUpdate(idx, { descriptionBn: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs bg-white text-[#202020] placeholder:text-[#5A4A42]/70 border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                      />
                    </div>

                    <input
                      type="text"
                      inputMode="url"
                      aria-label={`${itemLabel} Thumbnail Image URL`}
                      value={item.thumbnailUrl}
                      maxLength={2000}
                      placeholder="Custom thumbnail image URL (optional — YouTube auto-generates thumbnail)"
                      onChange={(e) => handleUpdate(idx, { thumbnailUrl: e.target.value })}
                      className={`w-full px-2.5 py-1.5 text-xs bg-white text-[#202020] placeholder:text-[#5A4A42]/70 border rounded-md focus:outline-none focus:border-[#641E32] ${
                        thumbInvalid ? 'border-[#7B1E13]' : 'border-[#7B1E13]/25'
                      }`}
                    />
                    {thumbInvalid ? (
                      <p role="alert" className="text-[11px] text-[#7B1E13] font-medium">
                        Enter a valid http:// or https:// image URL for the thumbnail.
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <button
        type="button"
        disabled={items.length >= maxVideos}
        onClick={handleAdd}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#F3EAD7] text-[#3D1425] border border-[#641E32]/40 hover:bg-[#E7D8BA] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
      >
        <Plus className="w-4 h-4 text-[#641E32]" />
        Add Video
      </button>
    </div>
  );
}
