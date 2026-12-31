import React, { useId, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Images,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import { uploadFileToStorage, type StorageFolder } from '../../lib/storageService';
import { validateUploadFile } from '../../utils/validation';

export interface MultiUploadImageItem {
  id: string;
  url: string;
  storagePath?: string;
  caption?: string;
  captionEn?: string;
  captionBn?: string;
  orderIndex?: number;
}

interface UploadQueueItem {
  localId: string;
  fileName: string;
  previewUrl: string;
  progress: number;
  status: 'uploading' | 'error';
  error?: string;
}

interface MultiImageUploadFieldProps {
  label?: string;
  value: MultiUploadImageItem[];
  onChange: (items: MultiUploadImageItem[]) => void;
  folder: StorageFolder;
  bilingualCaptions?: boolean;
  maxImages?: number;
  helperText?: string;
}

export function MultiImageUploadField({
  label,
  value,
  onChange,
  folder,
  bilingualCaptions = false,
  maxImages = 30,
  helperText,
}: MultiImageUploadFieldProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [queue, setQueue] = useState<UploadQueueItem[]>([]);
  const [noticeError, setNoticeError] = useState<string | null>(null);

  const items = Array.isArray(value) ? value : [];

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setNoticeError(null);

    const files = Array.from(fileList);
    const remaining = Math.max(0, maxImages - items.length);
    if (remaining === 0) {
      setNoticeError(`Maximum of ${maxImages} images allowed here.`);
      return;
    }

    const batch = files.slice(0, remaining);
    if (files.length > remaining) {
      setNoticeError(`Only ${remaining} more image(s) can be added (max ${maxImages}).`);
    }

    const validEntries: { file: File; localId: string; previewUrl: string }[] = [];
    const errors: string[] = [];

    batch.forEach((file) => {
      const check = validateUploadFile(
        { name: file.name, type: file.type, size: file.size },
        false
      );
      if (!check.valid) {
        errors.push(`${file.name}: ${check.error}`);
        return;
      }
      validEntries.push({
        file,
        localId: `up-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        previewUrl: URL.createObjectURL(file),
      });
    });

    if (errors.length > 0) {
      setNoticeError(errors.join(' | '));
    }
    if (validEntries.length === 0) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setQueue((prev) => [
      ...prev,
      ...validEntries.map((e) => ({
        localId: e.localId,
        fileName: e.file.name,
        previewUrl: e.previewUrl,
        progress: 0,
        status: 'uploading' as const,
      })),
    ]);

    const uploadedResults: MultiUploadImageItem[] = [];

    await Promise.all(
      validEntries.map(async (entry) => {
        try {
          const res = await uploadFileToStorage(entry.file, folder, {
            allowPdf: false,
            onProgress: (pct) => {
              setQueue((prev) =>
                prev.map((q) => (q.localId === entry.localId ? { ...q, progress: pct } : q))
              );
            },
          });
          uploadedResults.push({
            id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            url: res.url,
            storagePath: res.storagePath,
            caption: '',
            captionEn: '',
            captionBn: '',
          });
          setQueue((prev) => prev.filter((q) => q.localId !== entry.localId));
          URL.revokeObjectURL(entry.previewUrl);
        } catch (err) {
          setQueue((prev) =>
            prev.map((q) =>
              q.localId === entry.localId
                ? {
                    ...q,
                    status: 'error',
                    error: err instanceof Error ? err.message : 'Upload failed',
                  }
                : q
            )
          );
        }
      })
    );

    if (uploadedResults.length > 0) {
      const merged = [...items, ...uploadedResults].map((it, idx) => ({
        ...it,
        orderIndex: idx + 1,
      }));
      onChange(merged);
    }

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeQueueItem = (localId: string) => {
    setQueue((prev) => {
      const target = prev.find((q) => q.localId === localId);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((q) => q.localId !== localId);
    });
  };

  const removeItem = (idx: number) => {
    const next = items.filter((_, i) => i !== idx).map((it, i) => ({ ...it, orderIndex: i + 1 }));
    onChange(next);
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    onChange(copy.map((it, i) => ({ ...it, orderIndex: i + 1 })));
  };

  const updateItemField = (idx: number, field: 'caption' | 'captionEn' | 'captionBn', val: string) => {
    const next = items.map((it, i) => (i === idx ? { ...it, [field]: val } : it));
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {label ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={inputId} className="block text-xs font-semibold text-[#3D1425]">
            {label}
          </label>
          <span className="text-[11px] text-[#5A4A42] tabular-nums">
            {items.length} / {maxImages} uploaded
          </span>
        </div>
      ) : null}

      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        onChange={(e) => handleFiles(e.target.files)}
        className="sr-only"
      />

      {/* Multi-file Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-md border-2 border-dashed p-5 text-center transition-colors ${
          dragging
            ? 'border-[#641E32] bg-[#F3EAD7]'
            : 'border-[#7B1E13]/30 bg-white hover:border-[#641E32]/65'
        }`}
      >
        <div className="w-10 h-10 rounded-full bg-[#641E32]/10 text-[#641E32] mx-auto flex items-center justify-center mb-2">
          <Images className="w-5 h-5" />
        </div>
        <p className="text-xs sm:text-sm font-medium text-[#3D1425]">
          {dragging ? 'Drop images here to upload' : 'Drag & drop multiple images here'}
        </p>
        <p className="text-[11px] text-[#5A4A42] mt-0.5 mb-3">
          Select multiple photos at once · JPG, PNG, WEBP · Max 5 MB each
        </p>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          Browse Multiple Images
        </button>
      </div>

      {noticeError ? (
        <div
          role="alert"
          className="flex items-start gap-2 px-3 py-2 text-xs bg-[#7B1E13]/10 border border-[#7B1E13]/40 text-[#7B1E13] rounded-md"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{noticeError}</span>
        </div>
      ) : null}

      {/* Active Upload Queue */}
      {queue.length > 0 ? (
        <div className="space-y-2">
          {queue.map((q) => (
            <div
              key={q.localId}
              className={`flex items-center gap-3 p-2.5 rounded-md border ${
                q.status === 'error'
                  ? 'bg-[#7B1E13]/5 border-[#7B1E13]/40'
                  : 'bg-[#F8F3E9] border-[#7B1E13]/20'
              }`}
            >
              <img
                src={q.previewUrl}
                alt={q.fileName}
                className="w-12 h-12 rounded object-cover shrink-0 bg-[#3D1425]"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-[#202020] truncate">{q.fileName}</p>
                {q.status === 'uploading' ? (
                  <div className="mt-1 flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-[#E7D8BA] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#641E32] transition-all"
                        style={{ width: `${q.progress}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-[#641E32] tabular-nums inline-flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      {q.progress}%
                    </span>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#7B1E13] mt-0.5 leading-snug">{q.error}</p>
                )}
              </div>
              {q.status === 'error' ? (
                <button
                  type="button"
                  onClick={() => removeQueueItem(q.localId)}
                  className="p-1.5 text-[#7B1E13] hover:bg-[#7B1E13]/10 rounded cursor-pointer"
                  aria-label="Dismiss failed upload"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {/* Uploaded Images Grid with Reorder, Caption & Delete */}
      {items.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {items.map((img, idx) => (
            <div
              key={img.id || `${img.url}-${idx}`}
              className="bg-[#FCF9F2] border border-[#7B1E13]/25 rounded-md p-2.5 flex flex-col gap-2"
            >
              <div className="relative aspect-[16/10] rounded overflow-hidden bg-[#3D1425]">
                <img
                  src={img.url}
                  alt={img.captionEn || img.caption || `Image ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#260B15]/80 text-[#F8F3E9] rounded tabular-nums inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-[#C6A15B]" />#{idx + 1}
                </span>
              </div>

              {bilingualCaptions ? (
                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={img.captionEn ?? ''}
                    maxLength={200}
                    placeholder="Caption (English)"
                    onChange={(e) => updateItemField(idx, 'captionEn', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white text-[#202020] border border-[#7B1E13]/25 rounded"
                  />
                  <input
                    type="text"
                    value={img.captionBn ?? ''}
                    maxLength={240}
                    placeholder="ক্যাপশন (বাংলা)"
                    onChange={(e) => updateItemField(idx, 'captionBn', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white text-[#202020] border border-[#7B1E13]/25 rounded"
                  />
                </div>
              ) : (
                <input
                  type="text"
                  value={img.caption ?? ''}
                  maxLength={200}
                  placeholder="Optional caption..."
                  onChange={(e) => updateItemField(idx, 'caption', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white text-[#202020] border border-[#7B1E13]/25 rounded"
                />
              )}

              <div className="flex items-center justify-between gap-1 pt-0.5">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, -1)}
                    aria-label="Move image left"
                    className="p-1.5 text-xs bg-white border border-[#7B1E13]/25 text-[#3D1425] hover:bg-[#F3EAD7] disabled:opacity-40 rounded cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1}
                    onClick={() => moveItem(idx, 1)}
                    aria-label="Move image right"
                    className="p-1.5 text-xs bg-white border border-[#7B1E13]/25 text-[#3D1425] hover:bg-[#F3EAD7] disabled:opacity-40 rounded cursor-pointer"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#7B1E13] bg-white border border-[#7B1E13]/30 hover:bg-[#7B1E13]/10 rounded cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {helperText ? <p className="text-[11px] text-[#5A4A42]">{helperText}</p> : null}
    </div>
  );
}
