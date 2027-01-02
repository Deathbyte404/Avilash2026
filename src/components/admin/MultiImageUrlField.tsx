import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Image as ImageIcon,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  addImageUrlEntry,
  DEFAULT_MAX_MULTI_IMAGES,
  inspectImageUrlStability,
  MAX_IMAGE_URL_LENGTH,
  moveImageUrlEntry,
  removeImageUrlEntry,
  updateImageUrlEntry,
  validateImageUrlValue,
  type ImageUrlEntry,
} from '../../utils/imageUrls';

interface MultiImageUrlFieldProps {
  label: string;
  value: ImageUrlEntry[];
  onChange: (next: ImageUrlEntry[]) => void;
  bilingualCaptions?: boolean;
  showCaptions?: boolean;
  maxImages?: number;
  helperText?: string;
  legacyUrls?: Set<string>;
}

function ImagePreviewTile({ url, label }: { url: string; label: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const trimmed = (url || '').trim();
  const stability = inspectImageUrlStability(trimmed);
  const hasError = failedUrl === trimmed;

  if (!trimmed) {
    return (
      <div className="w-full sm:w-24 h-20 shrink-0 rounded-md border border-dashed border-[#7B1E13]/30 bg-[#F3EAD7]/55 flex flex-col items-center justify-center text-[#5A4A42]/75">
        <ImageIcon className="w-5 h-5 mb-0.5 text-[#7B1E13]/55" />
        <span className="text-[10px]">Preview</span>
      </div>
    );
  }

  if (!stability.stable && (stability.isBlobOrData || stability.isViewerPage)) {
    return (
      <div className="w-full sm:w-24 h-20 shrink-0 rounded-md border border-[#7B1E13]/45 bg-[#7B1E13]/10 flex flex-col items-center justify-center text-[#7B1E13] px-1 text-center">
        <AlertCircle className="w-4 h-4 mb-0.5" />
        <span className="text-[10px] leading-tight">Invalid URL</span>
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="w-full sm:w-24 h-20 shrink-0 rounded-md border border-[#7B1E13]/35 bg-[#7B1E13]/10 flex flex-col items-center justify-center text-[#7B1E13] px-1 text-center">
        <AlertCircle className="w-4 h-4 mb-0.5" />
        <span className="text-[10px] leading-tight">Load failed</span>
      </div>
    );
  }

  return (
    <div className="w-full sm:w-24 h-20 shrink-0 rounded-md border border-[#7B1E13]/30 bg-[#3D1425] overflow-hidden">
      <img
        src={trimmed}
        alt={`${label} preview`}
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(trimmed)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

export function MultiImageUrlField({
  label,
  value,
  onChange,
  bilingualCaptions = false,
  showCaptions = true,
  maxImages = DEFAULT_MAX_MULTI_IMAGES,
  helperText,
  legacyUrls,
}: MultiImageUrlFieldProps) {
  const items = Array.isArray(value) ? value : [];
  const validCount = items.filter((it) => (it.url || '').trim().length > 0).length;

  const handleAdd = () => {
    if (items.length >= maxImages) return;
    onChange(addImageUrlEntry(items, maxImages));
  };

  const handleRemove = (idx: number) => {
    onChange(removeImageUrlEntry(items, idx));
  };

  const handleMove = (from: number, to: number) => {
    onChange(moveImageUrlEntry(items, from, to));
  };

  const handleUpdate = (
    idx: number,
    patch: Partial<Pick<ImageUrlEntry, 'url' | 'caption' | 'captionEn' | 'captionBn'>>
  ) => {
    onChange(updateImageUrlEntry(items, idx, patch));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-[#3D1425]">{label}</label>
        <span className="text-[11px] font-medium text-[#5A4A42] tabular-nums">
          {validCount} URL{validCount === 1 ? '' : 's'} entered · {items.length} / {maxImages} slot{items.length === 1 ? '' : 's'}
        </span>
      </div>

      {helperText ? <p className="text-[11px] text-[#5A4A42]">{helperText}</p> : null}

      {items.length === 0 ? (
        <div className="p-4 border border-dashed border-[#7B1E13]/30 bg-[#F8F3E9]/70 rounded-md text-center space-y-2">
          <p className="text-xs text-[#5A4A42]">
            No image URLs added yet. Click below to add your first permanent image URL.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => {
            const imageLabel = `Image ${idx + 1}`;
            const trimmed = (item.url || '').trim();
            const stability = inspectImageUrlStability(trimmed);
            const allowLegacy = legacyUrls && legacyUrls.has(trimmed) ? trimmed : undefined;
            const validation = validateImageUrlValue(item.url, { allowLegacyUnchanged: allowLegacy });
            return (
              <div
                key={item.id || idx}
                className="p-3.5 bg-[#F8F3E9]/85 border border-[#7B1E13]/25 rounded-md space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-serif-display font-semibold text-[#641E32]">
                      {imageLabel}
                    </span>
                    {trimmed ? (
                      stability.stable ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#1F5C3A]">
                          <CheckCircle2 className="w-3 h-3" />
                          {stability.provider}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#9A3412]">
                          <ShieldAlert className="w-3 h-3" />
                          {stability.provider} (Expiring)
                        </span>
                      )
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMove(idx, idx - 1)}
                      aria-label={`Move ${imageLabel} up`}
                      title="Move Up"
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-white text-[#3D1425] border border-[#7B1E13]/25 hover:bg-[#F3EAD7] disabled:opacity-40 rounded cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                      <span className="hidden sm:inline">Up</span>
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => handleMove(idx, idx + 1)}
                      aria-label={`Move ${imageLabel} down`}
                      title="Move Down"
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-white text-[#3D1425] border border-[#7B1E13]/25 hover:bg-[#F3EAD7] disabled:opacity-40 rounded cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                      <span className="hidden sm:inline">Down</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(idx)}
                      aria-label={`Remove ${imageLabel}`}
                      title="Remove Image"
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#7B1E13] bg-white border border-[#7B1E13]/30 hover:bg-[#7B1E13]/10 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 items-start">
                  <ImagePreviewTile url={item.url} label={imageLabel} />

                  <div className="flex-1 min-w-0 w-full space-y-2">
                    <input
                      type="text"
                      inputMode="url"
                      aria-label={`${imageLabel} URL`}
                      value={item.url}
                      maxLength={MAX_IMAGE_URL_LENGTH}
                      placeholder="Enter permanent Image URL (Cloudinary, i.postimg.cc, i.ibb.co)"
                      onChange={(e) => handleUpdate(idx, { url: e.target.value })}
                      className={`w-full px-3 py-2 text-sm bg-white text-[#202020] placeholder:text-[#5A4A42]/70 border rounded-md focus:outline-none focus:border-[#641E32] ${
                        !validation.valid || (!stability.stable && trimmed)
                          ? 'border-[#9A3412]'
                          : 'border-[#7B1E13]/35'
                      }`}
                    />
                    {!validation.valid ? (
                      <p role="alert" className="text-[11px] text-[#9A3412] font-medium leading-relaxed">
                        {validation.error}
                      </p>
                    ) : !stability.stable && trimmed ? (
                      <p role="alert" className="text-[11px] text-[#9A3412] font-medium leading-relaxed">
                        Legacy expiring link ({stability.provider}). Replace with a permanent direct URL (Cloudinary, i.postimg.cc, i.ibb.co) so it does not expire.
                      </p>
                    ) : null}

                    {showCaptions ? (
                      bilingualCaptions ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            aria-label={`${imageLabel} Caption (English)`}
                            value={item.captionEn || ''}
                            maxLength={200}
                            placeholder="Caption (English, optional)"
                            onChange={(e) => handleUpdate(idx, { captionEn: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-xs bg-white text-[#202020] placeholder:text-[#5A4A42]/70 border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                          />
                          <input
                            type="text"
                            aria-label={`${imageLabel} Caption (বাংলা)`}
                            value={item.captionBn || ''}
                            maxLength={240}
                            placeholder="ক্যাপশন (বাংলা, ঐচ্ছিক)"
                            onChange={(e) => handleUpdate(idx, { captionBn: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-xs bg-white text-[#202020] placeholder:text-[#5A4A42]/70 border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                          />
                        </div>
                      ) : (
                        <input
                          type="text"
                          aria-label={`${imageLabel} Caption`}
                          value={item.caption || ''}
                          maxLength={200}
                          placeholder="Image caption (optional)"
                          onChange={(e) => handleUpdate(idx, { caption: e.target.value })}
                          className="w-full px-2.5 py-1.5 text-xs bg-white text-[#202020] placeholder:text-[#5A4A42]/70 border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                        />
                      )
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
        disabled={items.length >= maxImages}
        onClick={handleAdd}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#F3EAD7] text-[#3D1425] border border-[#641E32]/40 hover:bg-[#E7D8BA] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
      >
        <Plus className="w-4 h-4 text-[#641E32]" />
        + Add a New Image
      </button>
    </div>
  );
}
