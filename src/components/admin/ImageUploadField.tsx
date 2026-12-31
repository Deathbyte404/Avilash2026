import React, { useId, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  ImagePlus,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { IMAGE_PRESET_OPTIONS } from '../../data/seedData';
import { uploadFileToStorage, type StorageFolder } from '../../lib/storageService';
import { validateUploadFile } from '../../utils/validation';

interface ImageUploadFieldProps {
  label?: string;
  value: string;
  onChange: (url: string, meta?: { storagePath?: string; fileName?: string }) => void;
  folder: StorageFolder;
  allowPdf?: boolean;
  showPresets?: boolean;
  helperText?: string;
  required?: boolean;
}

export function ImageUploadField({
  label,
  value,
  onChange,
  folder,
  allowPdf = false,
  showPresets = true,
  helperText,
  required = false,
}: ImageUploadFieldProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const acceptAttr = allowPdf
    ? 'image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf'
    : 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';

  const isPdfUrl = (url: string) => /\.pdf(\?|$)/i.test(url);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setSuccessMsg(null);

    const check = validateUploadFile(
      { name: file.name, type: file.type, size: file.size },
      allowPdf
    );
    if (!check.valid) {
      setError(check.error || 'Unsupported file.');
      return;
    }

    const isImg = file.type.startsWith('image/');
    let objectUrl: string | null = null;
    if (isImg) {
      objectUrl = URL.createObjectURL(file);
      setLocalPreview(objectUrl);
    }

    setUploading(true);
    setProgress(0);
    try {
      const result = await uploadFileToStorage(file, folder, {
        allowPdf,
        onProgress: (pct) => setProgress(pct),
      });
      onChange(result.url, {
        storagePath: result.storagePath,
        fileName: result.fileName,
      });
      setSuccessMsg(`Uploaded "${result.fileName}"`);
      setLocalPreview(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const displayUrl = localPreview || value.trim();

  return (
    <div className="space-y-2.5">
      {label ? (
        <label htmlFor={inputId} className="block text-xs font-semibold text-[#3D1425]">
          {label} {required ? <span className="text-[#7B1E13]">*</span> : null}
        </label>
      ) : null}

      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        accept={acceptAttr}
        onChange={(e) => handleFile(e.target.files?.[0])}
        className="sr-only"
      />

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const dropped = e.dataTransfer.files?.[0];
          if (dropped) handleFile(dropped);
        }}
        className={`rounded-md border-2 border-dashed p-4 transition-colors ${
          dragging
            ? 'border-[#641E32] bg-[#F3EAD7]'
            : 'border-[#7B1E13]/30 bg-white hover:border-[#641E32]/65'
        }`}
      >
        {displayUrl ? (
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="relative w-full sm:w-36 h-28 rounded overflow-hidden border border-[#7B1E13]/25 bg-[#F3EAD7] shrink-0 flex items-center justify-center">
              {isPdfUrl(displayUrl) && !localPreview ? (
                <div className="text-center p-2 text-[#641E32]">
                  <FileText className="w-8 h-8 mx-auto mb-1" />
                  <span className="text-[10px] font-semibold">PDF Document</span>
                </div>
              ) : (
                <img
                  src={displayUrl}
                  alt="Uploaded preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              )}
              {uploading ? (
                <div className="absolute inset-0 bg-[#260B15]/70 flex flex-col items-center justify-center text-[#F8F3E9]">
                  <Loader2 className="w-5 h-5 animate-spin mb-1" />
                  <span className="text-[11px] font-semibold tabular-nums">{progress}%</span>
                </div>
              ) : null}
            </div>

            <div className="flex-1 min-w-0 space-y-2.5">
              <p className="text-xs font-medium text-[#3D1425]">
                {uploading
                  ? `Uploading to Firebase Storage (${progress}%)...`
                  : allowPdf && isPdfUrl(displayUrl)
                  ? 'Attachment ready'
                  : 'Image selected & ready'}
              </p>
              {uploading ? (
                <div className="w-full h-2 bg-[#F3EAD7] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#641E32] transition-all duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-50 rounded cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Replace {allowPdf ? 'File' : 'Image'}
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => {
                    onChange('');
                    setLocalPreview(null);
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#7B1E13] bg-white border border-[#7B1E13]/30 hover:bg-[#7B1E13]/10 disabled:opacity-50 rounded cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
              <p className="text-[11px] text-[#5A4A42]">
                Drag &amp; drop a new file here to replace ·{' '}
                {allowPdf ? 'JPG, PNG, WEBP, or PDF (max 10 MB)' : 'JPG, PNG, or WEBP (max 5 MB)'}
              </p>
            </div>
          </div>
        ) : (
          <div className="text-center py-4 space-y-2.5">
            <div className="w-10 h-10 rounded-full bg-[#641E32]/10 text-[#641E32] mx-auto flex items-center justify-center">
              {uploading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : allowPdf ? (
                <Upload className="w-5 h-5" />
              ) : (
                <ImagePlus className="w-5 h-5" />
              )}
            </div>
            <div>
              <p className="text-xs sm:text-sm font-medium text-[#3D1425]">
                {dragging
                  ? 'Drop your file here to upload'
                  : allowPdf
                  ? 'Drag & drop an image or PDF here'
                  : 'Drag & drop an image here'}
              </p>
              <p className="text-[11px] text-[#5A4A42] mt-0.5">
                {allowPdf
                  ? 'Supported: JPG, PNG, WEBP, PDF · Max 10 MB'
                  : 'Supported: JPG, PNG, WEBP · Max 5 MB'}
              </p>
            </div>
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-50 rounded-md cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              {uploading ? `Uploading ${progress}%...` : allowPdf ? 'Browse File' : 'Select Image'}
            </button>
          </div>
        )}
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 px-3 py-2 text-xs bg-[#7B1E13]/10 border border-[#7B1E13]/40 text-[#7B1E13] rounded-md"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      ) : null}

      {successMsg && !error ? (
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#1E523A]">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      ) : null}

      {helperText ? <p className="text-[11px] text-[#5A4A42]">{helperText}</p> : null}

      {showPresets && !allowPdf ? (
        <div className="space-y-1">
          <p className="text-[11px] font-medium text-[#5A4A42]">Or pick a built-in stage visual:</p>
          <div className="flex flex-wrap gap-1.5">
            {IMAGE_PRESET_OPTIONS.map((p) => (
              <button
                key={p.url}
                type="button"
                onClick={() => {
                  onChange(p.url);
                  setError(null);
                  setSuccessMsg(null);
                }}
                className={`px-2.5 py-1 text-[11px] font-medium rounded border cursor-pointer transition-colors ${
                  value === p.url
                    ? 'bg-[#641E32] text-[#F8F3E9] border-[#641E32]'
                    : 'bg-[#F3EAD7] hover:bg-[#E7D8BA] text-[#3D1425] border-[#7B1E13]/20'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
