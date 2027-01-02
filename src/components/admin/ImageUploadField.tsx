import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { uploadImageToVercelBlob, type UploadedBlobResult } from '../../lib/blobClient';
import {
  MAX_IMAGE_UPLOAD_BYTES,
  formatBytes,
  isVercelBlobUrl,
  validateImageFileForUpload,
  type BlobUploadFolder,
} from '../../utils/blobUpload';
import { inspectImageUrlStability } from '../../utils/imageUrls';
import { SafeImage } from '../HeritageOrnament';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  pathname?: string;
  folder: BlobUploadFolder;
  onChange: (url: string, meta?: UploadedBlobResult | null) => void;
  required?: boolean;
  helperText?: string;
  allowPdf?: boolean;
}

export function ImageUploadField({
  label,
  value,
  pathname,
  folder,
  onChange,
  required = false,
  helperText,
  allowPdf = false,
}: ImageUploadFieldProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const pendingPreviewRef = useRef<string | null>(null);

  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [uploadedSize, setUploadedSize] = useState<number | null>(null);

  const revokePreview = () => {
    if (pendingPreviewRef.current) {
      URL.revokeObjectURL(pendingPreviewRef.current);
      pendingPreviewRef.current = null;
    }
    setPendingPreviewUrl(null);
  };

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (pendingPreviewRef.current) {
        URL.revokeObjectURL(pendingPreviewRef.current);
        pendingPreviewRef.current = null;
      }
    };
  }, []);

  const currentUrl = (value || '').trim();
  const isBlob = isVercelBlobUrl(currentUrl);
  const isPdf = allowPdf && /\.pdf(\?|$)/i.test(currentUrl);
  const legacyStability = currentUrl && !isBlob && !isPdf ? inspectImageUrlStability(currentUrl) : null;

  const startUpload = async (file: File) => {
    setError(null);
    const check = validateImageFileForUpload(file);
    if (!check.valid) {
      setError(check.error || 'Unsupported file.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    revokePreview();
    const localPreview = URL.createObjectURL(file);
    pendingPreviewRef.current = localPreview;
    setPendingPreviewUrl(localPreview);
    setPendingFile(file);
    setUploading(true);
    setProgress(4);

    try {
      const uploaded = await uploadImageToVercelBlob({
        file,
        folder,
        abortSignal: controller.signal,
        onProgress: (pct) => setProgress(pct),
      });
      setUploadedSize(uploaded.size);
      setPendingFile(null);
      revokePreview();
      onChange(uploaded.url, uploaded);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upload failed.';
      setError(message);
      if (message === 'Upload cancelled.') {
        setPendingFile(null);
        revokePreview();
      }
    } finally {
      setUploading(false);
      setProgress(0);
      abortRef.current = null;
    }
  };

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    void startUpload(files[0]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    setUploading(false);
    setProgress(0);
  };

  const handleRetry = () => {
    if (pendingFile) {
      void startUpload(pendingFile);
    }
  };

  const handleRemove = () => {
    abortRef.current?.abort();
    revokePreview();
    setPendingFile(null);
    setError(null);
    setUploadedSize(null);
    onChange('', null);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor={inputId} className="text-xs font-semibold text-[#3D1425]">
          {label} {required ? <span className="text-[#7B1E13]">*</span> : null}
        </label>
        <span className="text-[11px] text-[#5A4A42]">
          JPG, PNG, WebP · Max {formatBytes(MAX_IMAGE_UPLOAD_BYTES)}
        </span>
      </div>

      {/* Drag & Drop Zone */}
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
        className={`relative border-2 border-dashed rounded-md p-4 transition-colors ${
          dragging
            ? 'border-[#641E32] bg-[#641E32]/10'
            : 'border-[#7B1E13]/30 bg-[#FCF9F2] hover:border-[#641E32]/60'
        }`}
      >
        <input
          id={inputId}
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          onChange={(e) => handleFiles(e.target.files)}
          className="sr-only"
          disabled={uploading}
        />

        <div className="flex flex-col sm:flex-row items-center gap-4">
          {/* Preview thumbnail */}
          {pendingPreviewUrl || (currentUrl && !isPdf) ? (
            <div className="w-28 h-20 rounded overflow-hidden border border-[#7B1E13]/25 bg-[#2A0E19] shrink-0 relative">
              {pendingPreviewUrl ? (
                <img
                  src={pendingPreviewUrl}
                  alt="Uploading preview"
                  className="w-full h-full object-cover opacity-80"
                />
              ) : (
                <SafeImage
                  src={currentUrl}
                  alt={label}
                  className="w-full h-full object-cover"
                />
              )}
              {uploading ? (
                <div className="absolute inset-0 bg-[#260B15]/55 flex items-center justify-center text-[#F8F3E9]">
                  <Loader2 className="w-5 h-5 animate-spin" />
                </div>
              ) : null}
            </div>
          ) : (
            <div className="w-12 h-12 rounded-full bg-[#F3EAD7] border border-[#C6A15B]/50 flex items-center justify-center shrink-0">
              <UploadCloud className="w-6 h-6 text-[#641E32]" />
            </div>
          )}

          {/* Controls & Status */}
          <div className="flex-1 min-w-0 text-center sm:text-left space-y-1.5 w-full">
            {uploading ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium text-[#3D1425]">
                  <span>Uploading to Vercel Blob...</span>
                  <span className="tabular-nums">{progress}%</span>
                </div>
                <div className="w-full h-2 bg-[#E7D8BA] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#641E32] transition-all duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="flex justify-center sm:justify-start">
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#7B1E13] hover:bg-[#7B1E13]/10 rounded cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                    Cancel upload
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="text-xs font-medium text-[#202020]">
                  Drag &amp; drop an image here, or{' '}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-[#641E32] font-semibold underline hover:text-[#3D1425] cursor-pointer"
                  >
                    choose a file
                  </button>
                </p>

                {currentUrl && !isPdf ? (
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-[11px]">
                    {isBlob ? (
                      <span className="inline-flex items-center gap-1 text-[#1F5C3A] font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Stored on Vercel Blob
                        {uploadedSize ? ` (${formatBytes(uploadedSize)})` : ''}
                      </span>
                    ) : legacyStability && !legacyStability.stable ? (
                      <span className="inline-flex items-center gap-1 text-[#9A3412] font-medium">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Legacy expiring link ({legacyStability.provider}) — upload a replacement
                      </span>
                    ) : (
                      <span className="text-[#5A4A42]">
                        Existing image preserved · upload to replace
                      </span>
                    )}
                    {pathname ? (
                      <span className="font-mono text-[10px] text-[#5A4A42] truncate max-w-[240px]">
                        {pathname}
                      </span>
                    ) : null}
                  </div>
                ) : null}

                {currentUrl && !uploading ? (
                  <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2.5 py-1 text-[11px] font-medium bg-white border border-[#7B1E13]/30 text-[#3D1425] hover:bg-[#F3EAD7] rounded cursor-pointer"
                    >
                      Replace Image
                    </button>
                    <button
                      type="button"
                      onClick={handleRemove}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#7B1E13] bg-white border border-[#7B1E13]/30 hover:bg-[#7B1E13]/10 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Remove
                    </button>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Upload Error + Retry */}
      {error ? (
        <div
          role="alert"
          className="px-3 py-2 text-xs bg-[#7B1E13]/10 border border-[#7B1E13]/40 text-[#7B1E13] rounded-md flex flex-wrap items-center justify-between gap-2"
        >
          <span className="flex items-start gap-1.5 min-w-0 flex-1">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </span>
          {pendingFile && !uploading ? (
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-[#7B1E13] text-[#F8F3E9] hover:bg-[#5E160E] rounded cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              Retry
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Optional PDF link input ONLY for Notice attachments */}
      {allowPdf ? (
        <div className="pt-1">
          <label className="block text-[11px] font-medium text-[#5A4A42] mb-1">
            Or link an external PDF notice document (optional)
          </label>
          <input
            type="text"
            inputMode="url"
            value={isBlob ? '' : currentUrl}
            onChange={(e) => onChange(e.target.value, null)}
            placeholder="https://example.com/notice.pdf"
            className="w-full px-3 py-1.5 text-xs bg-white text-[#202020] placeholder:text-[#5A4A42]/60 border border-[#7B1E13]/30 rounded-md focus:outline-none focus:border-[#641E32]"
          />
        </div>
      ) : null}

      {helperText ? <p className="text-[11px] text-[#5A4A42] leading-relaxed">{helperText}</p> : null}
    </div>
  );
}
