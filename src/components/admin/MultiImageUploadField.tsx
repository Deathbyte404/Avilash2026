import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { uploadImageToVercelBlob } from '../../lib/blobClient';
import {
  MAX_IMAGE_UPLOAD_BYTES,
  formatBytes,
  isVercelBlobUrl,
  validateImageFileForUpload,
  type BlobUploadFolder,
} from '../../utils/blobUpload';
import {
  inspectImageUrlStability,
  moveImageUrlEntry,
  removeImageUrlEntry,
  updateImageUrlEntry,
  type ImageUrlEntry,
} from '../../utils/imageUrls';
import { SafeImage } from '../HeritageOrnament';

interface QueueItem {
  queueId: string;
  file: File;
  previewUrl: string;
  progress: number;
  status: 'uploading' | 'error';
  error?: string;
}

interface MultiImageUploadFieldProps {
  label: string;
  value: ImageUrlEntry[];
  folder: BlobUploadFolder;
  onChange: (next: ImageUrlEntry[]) => void;
  maxImages?: number;
  bilingualCaptions?: boolean;
  helperText?: string;
}

export function MultiImageUploadField({
  label,
  value,
  folder,
  onChange,
  maxImages = 30,
  bilingualCaptions = false,
  helperText,
}: MultiImageUploadFieldProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const controllersRef = useRef<Map<string, AbortController>>(new Map());
  const latestValueRef = useRef<ImageUrlEntry[]>(value);
  const queuePreviewsRef = useRef<Set<string>>(new Set());

  const [dragging, setDragging] = useState(false);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [batchError, setBatchError] = useState<string | null>(null);

  useEffect(() => {
    latestValueRef.current = value;
  }, [value]);

  useEffect(() => {
    const controllers = controllersRef.current;
    const previews = queuePreviewsRef.current;
    return () => {
      controllers.forEach((ctrl) => ctrl.abort());
      controllers.clear();
      previews.forEach((url) => URL.revokeObjectURL(url));
      previews.clear();
    };
  }, []);

  const savedImages = value.filter((item) => (item.url || '').trim().length > 0);
  const remainingSlots = Math.max(0, maxImages - savedImages.length - queue.filter((q) => q.status === 'uploading').length);

  const removeQueueItem = (queueId: string) => {
    const ctrl = controllersRef.current.get(queueId);
    if (ctrl) {
      ctrl.abort();
      controllersRef.current.delete(queueId);
    }
    setQueue((prev) => {
      const target = prev.find((q) => q.queueId === queueId);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        queuePreviewsRef.current.delete(target.previewUrl);
      }
      return prev.filter((q) => q.queueId !== queueId);
    });
  };

  const uploadSingleQueueFile = async (queueId: string, file: File, previewUrl: string) => {
    const controller = new AbortController();
    controllersRef.current.set(queueId, controller);

    setQueue((prev) =>
      prev.map((q) =>
        q.queueId === queueId ? { ...q, status: 'uploading', progress: 4, error: undefined } : q
      )
    );

    try {
      const uploaded = await uploadImageToVercelBlob({
        file,
        folder,
        abortSignal: controller.signal,
        onProgress: (pct) => {
          setQueue((prev) =>
            prev.map((q) => (q.queueId === queueId ? { ...q, progress: pct } : q))
          );
        },
      });

      const nextEntry: ImageUrlEntry = {
        id: `blob-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        url: uploaded.url,
        pathname: uploaded.pathname,
        size: uploaded.size,
        contentType: uploaded.contentType,
        title: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 80),
        alt: '',
        caption: '',
        captionEn: '',
        captionBn: '',
      };

      // Only append after Vercel Blob returns the permanent URL + pathname.
      const updatedList = [...latestValueRef.current, nextEntry];
      latestValueRef.current = updatedList;
      onChange(updatedList);

      controllersRef.current.delete(queueId);
      URL.revokeObjectURL(previewUrl);
      queuePreviewsRef.current.delete(previewUrl);
      setQueue((prev) => prev.filter((q) => q.queueId !== queueId));
    } catch (err) {
      controllersRef.current.delete(queueId);
      const message = err instanceof Error ? err.message : 'Upload failed.';
      if (message === 'Upload cancelled.') {
        URL.revokeObjectURL(previewUrl);
        queuePreviewsRef.current.delete(previewUrl);
        setQueue((prev) => prev.filter((q) => q.queueId !== queueId));
        return;
      }
      setQueue((prev) =>
        prev.map((q) =>
          q.queueId === queueId ? { ...q, status: 'error', progress: 0, error: message } : q
        )
      );
    }
  };

  const handleFiles = (fileList: FileList | null) => {
    setBatchError(null);
    if (!fileList || fileList.length === 0) return;

    const incoming = Array.from(fileList);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    if (remainingSlots <= 0) {
      setBatchError(`Maximum limit of ${maxImages} images reached. Remove an image to upload more.`);
      return;
    }

    const accepted: Array<{ queueId: string; file: File; previewUrl: string }> = [];
    const errors: string[] = [];

    for (const file of incoming) {
      if (accepted.length >= remainingSlots) {
        errors.push(`Only ${remainingSlots} remaining slot(s) available (max ${maxImages}).`);
        break;
      }
      const check = validateImageFileForUpload(file);
      if (!check.valid) {
        errors.push(check.error || `"${file.name}" is invalid.`);
        continue;
      }
      const previewUrl = URL.createObjectURL(file);
      queuePreviewsRef.current.add(previewUrl);
      accepted.push({
        queueId: `q-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl,
      });
    }

    if (errors.length > 0) {
      setBatchError(errors.join(' '));
    }

    if (accepted.length > 0) {
      setQueue((prev) => [
        ...prev,
        ...accepted.map((a) => ({
          queueId: a.queueId,
          file: a.file,
          previewUrl: a.previewUrl,
          progress: 0,
          status: 'uploading' as const,
        })),
      ]);
      accepted.forEach((a) => {
        void uploadSingleQueueFile(a.queueId, a.file, a.previewUrl);
      });
    }
  };

  const handleReorder = (fromIndex: number, toIndex: number) => {
    onChange(moveImageUrlEntry(value, fromIndex, toIndex));
  };

  const handlePatch = (index: number, patch: Partial<ImageUrlEntry>) => {
    onChange(updateImageUrlEntry(value, index, patch));
  };

  const handleRemoveSaved = (index: number) => {
    onChange(removeImageUrlEntry(value, index));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor={inputId} className="text-xs font-semibold text-[#3D1425]">
          {label}
        </label>
        <span className="text-[11px] text-[#5A4A42] tabular-nums">
          {savedImages.length} / {maxImages} images · JPG, PNG, WebP (max {formatBytes(MAX_IMAGE_UPLOAD_BYTES)} each)
        </span>
      </div>

      {/* Multi-file Drag & Drop Zone */}
      <div
        onDragEnter={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!dragging) setDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragging(false);
          handleFiles(e.dataTransfer?.files || null);
        }}
        className={`border-2 border-dashed rounded-md p-5 text-center transition-colors ${
          dragging
            ? 'border-[#641E32] bg-[#641E32]/10'
            : 'border-[#7B1E13]/30 bg-[#FCF9F2] hover:border-[#641E32]/60'
        }`}
      >
        <input
          id={inputId}
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          onChange={(e) => handleFiles(e.target.files)}
          className="sr-only"
          disabled={remainingSlots <= 0}
        />
        <UploadCloud className="w-7 h-7 text-[#641E32] mx-auto mb-1.5" />
        <p className="text-xs font-medium text-[#202020]">
          Drag &amp; drop one or multiple images here, or{' '}
          <button
            type="button"
            disabled={remainingSlots <= 0}
            onClick={() => fileInputRef.current?.click()}
            className="text-[#641E32] font-semibold underline hover:text-[#3D1425] disabled:opacity-50 cursor-pointer"
          >
            select files
          </button>
        </p>
        <p className="text-[11px] text-[#5A4A42] mt-1">
          Images upload directly to permanent Vercel Blob storage before you save this record.
        </p>
      </div>

      {batchError ? (
        <div
          role="alert"
          className="px-3 py-2 text-xs bg-[#7B1E13]/10 border border-[#7B1E13]/40 text-[#7B1E13] rounded-md flex items-start gap-1.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{batchError}</span>
        </div>
      ) : null}

      {/* Active Upload Queue */}
      {queue.length > 0 ? (
        <div className="space-y-2">
          {queue.map((item) => (
            <div
              key={item.queueId}
              className="p-2.5 bg-[#F8F3E9] border border-[#7B1E13]/25 rounded-md flex items-center gap-3"
            >
              <img
                src={item.previewUrl}
                alt={item.file.name}
                className="w-14 h-12 rounded object-cover shrink-0 bg-[#2A0E19]"
              />
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#202020] truncate">{item.file.name}</span>
                  <span className="text-[11px] text-[#5A4A42] shrink-0 tabular-nums">
                    {formatBytes(item.file.size)}
                  </span>
                </div>
                {item.status === 'uploading' ? (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-[#E7D8BA] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#641E32] transition-all duration-200"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#641E32] shrink-0" />
                    <span className="text-[11px] tabular-nums text-[#3D1425]">{item.progress}%</span>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#7B1E13] leading-snug">{item.error}</p>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {item.status === 'error' ? (
                  <button
                    type="button"
                    onClick={() => void uploadSingleQueueFile(item.queueId, item.file, item.previewUrl)}
                    className="p-1.5 text-[#641E32] hover:bg-[#E7D8BA] rounded cursor-pointer"
                    title="Retry upload"
                    aria-label={`Retry uploading ${item.file.name}`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => removeQueueItem(item.queueId)}
                  className="p-1.5 text-[#7B1E13] hover:bg-[#7B1E13]/10 rounded cursor-pointer"
                  title={item.status === 'uploading' ? 'Cancel upload' : 'Dismiss'}
                  aria-label={`Cancel ${item.file.name}`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {/* Uploaded / Existing Images List */}
      {value.length > 0 ? (
        <div className="space-y-2.5">
          {value.map((item, idx) => {
            const url = (item.url || '').trim();
            const isBlob = isVercelBlobUrl(url);
            const stability = url && !isBlob ? inspectImageUrlStability(url) : null;
            return (
              <div
                key={item.id || `${idx}-${url}`}
                className="p-3 bg-white border border-[#7B1E13]/20 rounded-md flex flex-col sm:flex-row gap-3"
              >
                <div className="w-full sm:w-28 h-24 sm:h-20 rounded overflow-hidden bg-[#2A0E19] shrink-0">
                  {url ? (
                    <SafeImage
                      src={url}
                      alt={item.alt || item.title || item.captionEn || item.caption || `Image ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[11px] text-[#F3EAD7]/70">
                      Empty
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-semibold text-[#3D1425]">Image {idx + 1}</span>
                      {isBlob ? (
                        <span className="inline-flex items-center gap-1 text-[#1F5C3A] font-medium">
                          <CheckCircle2 className="w-3 h-3" />
                          Vercel Blob{item.size ? ` · ${formatBytes(item.size)}` : ''}
                        </span>
                      ) : stability && !stability.stable ? (
                        <span className="inline-flex items-center gap-1 text-[#9A3412] font-medium">
                          <AlertCircle className="w-3 h-3" />
                          Legacy expiring link
                        </span>
                      ) : (
                        <span className="text-[#5A4A42]">Existing image</span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleReorder(idx, idx - 1)}
                        className="p-1 text-[#3D1425] border border-[#7B1E13]/25 hover:bg-[#F3EAD7] disabled:opacity-35 rounded cursor-pointer"
                        aria-label={`Move Image ${idx + 1} up`}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === value.length - 1}
                        onClick={() => handleReorder(idx, idx + 1)}
                        className="p-1 text-[#3D1425] border border-[#7B1E13]/25 hover:bg-[#F3EAD7] disabled:opacity-35 rounded cursor-pointer"
                        aria-label={`Move Image ${idx + 1} down`}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveSaved(idx)}
                        className="p-1 text-[#7B1E13] border border-[#7B1E13]/25 hover:bg-[#7B1E13]/10 rounded cursor-pointer"
                        aria-label={`Remove Image ${idx + 1}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {bilingualCaptions ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        maxLength={200}
                        value={item.captionEn || ''}
                        onChange={(e) => handlePatch(idx, { captionEn: e.target.value })}
                        placeholder="Caption (English, optional)"
                        className="px-2.5 py-1.5 text-xs bg-[#FCF9F2] text-[#202020] border border-[#7B1E13]/25 rounded"
                      />
                      <input
                        type="text"
                        maxLength={240}
                        value={item.captionBn || ''}
                        onChange={(e) => handlePatch(idx, { captionBn: e.target.value })}
                        placeholder="ক্যাপশন (বাংলা, ঐচ্ছিক)"
                        className="px-2.5 py-1.5 text-xs bg-[#FCF9F2] text-[#202020] border border-[#7B1E13]/25 rounded"
                      />
                      <input
                        type="text"
                        maxLength={120}
                        value={item.title || ''}
                        onChange={(e) => handlePatch(idx, { title: e.target.value })}
                        placeholder="Title (optional)"
                        className="px-2.5 py-1.5 text-xs bg-[#FCF9F2] text-[#202020] border border-[#7B1E13]/25 rounded"
                      />
                      <input
                        type="text"
                        maxLength={180}
                        value={item.alt || ''}
                        onChange={(e) => handlePatch(idx, { alt: e.target.value })}
                        placeholder="Alt text for accessibility (optional)"
                        className="px-2.5 py-1.5 text-xs bg-[#FCF9F2] text-[#202020] border border-[#7B1E13]/25 rounded"
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        maxLength={120}
                        value={item.title || ''}
                        onChange={(e) => handlePatch(idx, { title: e.target.value })}
                        placeholder="Title (optional)"
                        className="px-2.5 py-1.5 text-xs bg-[#FCF9F2] text-[#202020] border border-[#7B1E13]/25 rounded"
                      />
                      <input
                        type="text"
                        maxLength={180}
                        value={item.alt || ''}
                        onChange={(e) => handlePatch(idx, { alt: e.target.value })}
                        placeholder="Alt text (optional)"
                        className="px-2.5 py-1.5 text-xs bg-[#FCF9F2] text-[#202020] border border-[#7B1E13]/25 rounded"
                      />
                      <input
                        type="text"
                        maxLength={200}
                        value={item.caption || ''}
                        onChange={(e) => handlePatch(idx, { caption: e.target.value })}
                        placeholder="Caption (optional)"
                        className="px-2.5 py-1.5 text-xs bg-[#FCF9F2] text-[#202020] border border-[#7B1E13]/25 rounded"
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {helperText ? <p className="text-[11px] text-[#5A4A42] leading-relaxed">{helperText}</p> : null}
    </div>
  );
}
