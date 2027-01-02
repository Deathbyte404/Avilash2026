import React, { useEffect, useId, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';
import { IMAGE_PRESET_OPTIONS } from '../../data/seedData';
import {
  inspectImageUrlStability,
  MAX_IMAGE_URL_LENGTH,
  validateImageUrlValue,
  verifyImageUrlReachable,
} from '../../utils/imageUrls';

interface ImageUrlFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  allowPdf?: boolean;
  showPresets?: boolean;
  required?: boolean;
  helperText?: string;
  placeholder?: string;
  legacyOriginalUrl?: string;
}

export function ImageUrlField({
  label,
  value,
  onChange,
  allowPdf = false,
  showPresets = true,
  required = false,
  helperText,
  placeholder,
  legacyOriginalUrl,
}: ImageUrlFieldProps) {
  const inputId = useId();
  const [imgError, setImgError] = useState(false);
  const [checking, setChecking] = useState(false);
  const [probeResult, setProbeResult] = useState<{
    url: string;
    reachable: boolean;
    dims?: string;
    error?: string;
  } | null>(null);

  const trimmed = (value || '').trim();
  const stability = inspectImageUrlStability(trimmed);
  const validation = validateImageUrlValue(trimmed, {
    allowLegacyUnchanged: legacyOriginalUrl,
  });
  const isPdfUrl = allowPdf && /\.pdf(\?|#|$)/i.test(trimmed);
  const activeProbe = probeResult && probeResult.url === trimmed ? probeResult : null;

  useEffect(() => {
    setImgError(false);
  }, [trimmed]);

  const handleVerifyLink = async () => {
    if (!trimmed || isPdfUrl) return;
    setChecking(true);
    const res = await verifyImageUrlReachable(trimmed, 8000);
    setProbeResult({
      url: trimmed,
      reachable: res.reachable,
      dims: res.width && res.height ? `${res.width}×${res.height}` : undefined,
      error: res.error,
    });
    setImgError(!res.reachable);
    setChecking(false);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={inputId} className="block text-xs font-semibold text-[#3D1425]">
          {label} {required ? <span className="text-[#7B1E13]">*</span> : null}
        </label>
        {trimmed && !isPdfUrl ? (
          stability.stable ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1F5C3A]">
              <CheckCircle2 className="w-3 h-3" />
              Permanent host ({stability.provider})
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9A3412]">
              <ShieldAlert className="w-3 h-3" />
              {stability.provider} — Not permanent
            </span>
          )
        ) : null}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-start">
        {/* Live Preview Box */}
        <div className="w-full sm:w-28 h-24 shrink-0 rounded-md border border-[#7B1E13]/30 bg-[#F3EAD7]/70 overflow-hidden flex items-center justify-center">
          {!trimmed ? (
            <div className="text-center text-[#5A4A42]/80 px-2">
              {allowPdf ? (
                <FileText className="w-6 h-6 mx-auto mb-1 text-[#7B1E13]/60" />
              ) : (
                <ImageIcon className="w-6 h-6 mx-auto mb-1 text-[#7B1E13]/60" />
              )}
              <span className="text-[10px]">No URL</span>
            </div>
          ) : !validation.valid && !stability.isTemporary ? (
            <div className="text-center text-[#7B1E13] px-2">
              <AlertCircle className="w-5 h-5 mx-auto mb-1" />
              <span className="text-[10px] leading-tight block">Invalid URL</span>
            </div>
          ) : isPdfUrl ? (
            <a
              href={trimmed}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center justify-center text-[#641E32] hover:underline px-2 text-center"
            >
              <FileText className="w-6 h-6 mb-1" />
              <span className="text-[10px] font-medium inline-flex items-center gap-0.5">
                Open PDF <ExternalLink className="w-2.5 h-2.5" />
              </span>
            </a>
          ) : imgError ? (
            <div className="text-center text-[#7B1E13] px-2">
              <AlertCircle className="w-5 h-5 mx-auto mb-1" />
              <span className="text-[10px] leading-tight block">Load failed</span>
            </div>
          ) : (
            <img
              src={trimmed}
              alt={`${label} preview`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          )}
        </div>

        {/* URL Input & Controls */}
        <div className="flex-1 min-w-0 w-full space-y-2">
          <div className="flex flex-wrap sm:flex-nowrap gap-2">
            <input
              id={inputId}
              type="text"
              inputMode="url"
              value={value}
              maxLength={MAX_IMAGE_URL_LENGTH}
              placeholder={
                placeholder ||
                (allowPdf
                  ? 'Enter permanent Image or PDF URL (https://...)'
                  : 'Enter permanent Image URL (e.g., Cloudinary, i.postimg.cc, i.ibb.co)')
              }
              onChange={(e) => onChange(e.target.value)}
              className={`flex-1 min-w-0 px-3 py-2 text-sm bg-white text-[#202020] placeholder:text-[#5A4A42]/70 border rounded-md focus:outline-none focus:border-[#641E32] ${
                !validation.valid || (!stability.stable && trimmed)
                  ? 'border-[#9A3412]'
                  : 'border-[#7B1E13]/35'
              }`}
            />
            {trimmed && !isPdfUrl && !stability.isBlobOrData && !stability.isViewerPage ? (
              <button
                type="button"
                disabled={checking}
                onClick={handleVerifyLink}
                title="Check if this image URL loads right now"
                className="px-2.5 py-2 text-xs font-medium text-[#3D1425] bg-[#F8F3E9] border border-[#7B1E13]/30 hover:bg-[#F3EAD7] disabled:opacity-60 rounded-md cursor-pointer shrink-0 inline-flex items-center gap-1"
              >
                {checking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">Test Link</span>
              </button>
            ) : null}
            {value ? (
              <button
                type="button"
                onClick={() => onChange('')}
                aria-label={`Clear ${label}`}
                title="Clear URL"
                className="px-2.5 py-2 text-xs text-[#7B1E13] bg-white border border-[#7B1E13]/30 hover:bg-[#7B1E13]/10 rounded-md cursor-pointer shrink-0 inline-flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            ) : null}
          </div>

          {!validation.valid ? (
            <p role="alert" className="text-[11px] text-[#9A3412] font-medium leading-relaxed">
              {validation.error}
            </p>
          ) : !stability.stable && trimmed ? (
            <p role="alert" className="text-[11px] text-[#9A3412] font-medium leading-relaxed">
              Legacy expiring link ({stability.provider}): {stability.reason} Replace it with a permanent link (Cloudinary, i.postimg.cc, or i.ibb.co) so it does not break in 1–2 days.
            </p>
          ) : activeProbe ? (
            activeProbe.reachable ? (
              <p className="text-[11px] text-[#1F5C3A] font-medium">
                Verified reachable {activeProbe.dims ? `(${activeProbe.dims} px)` : ''}.
              </p>
            ) : (
              <p role="alert" className="text-[11px] text-[#7B1E13] font-medium">
                {activeProbe.error || 'Could not load image from this URL.'}
              </p>
            )
          ) : imgError && trimmed && !isPdfUrl ? (
            <p className="text-[11px] text-[#7B1E13]">
              Could not load preview from this URL. Confirm it is a direct, publicly accessible image link.
            </p>
          ) : null}

          {showPresets && !allowPdf ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[#5A4A42] mr-0.5">Built-in permanent presets:</span>
              {IMAGE_PRESET_OPTIONS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => onChange(preset.url)}
                  className={`px-2 py-0.5 text-[10px] font-medium border rounded cursor-pointer transition-colors ${
                    trimmed === preset.url
                      ? 'bg-[#641E32] text-[#F8F3E9] border-[#641E32]'
                      : 'bg-[#F8F3E9] text-[#3D1425] border-[#7B1E13]/25 hover:bg-[#F3EAD7]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          ) : null}

          {helperText ? <p className="text-[11px] text-[#5A4A42]">{helperText}</p> : null}
        </div>
      </div>
    </div>
  );
}
