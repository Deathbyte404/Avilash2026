import React, { useEffect, useId, useState } from 'react';
import { AlertCircle, ExternalLink, FileText, Image as ImageIcon, X } from 'lucide-react';
import { IMAGE_PRESET_OPTIONS } from '../../data/seedData';
import { MAX_IMAGE_URL_LENGTH, validateImageUrlValue } from '../../utils/imageUrls';

interface ImageUrlFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  allowPdf?: boolean;
  showPresets?: boolean;
  required?: boolean;
  helperText?: string;
  placeholder?: string;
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
}: ImageUrlFieldProps) {
  const inputId = useId();
  const [imgError, setImgError] = useState(false);

  const trimmed = (value || '').trim();
  const validation = validateImageUrlValue(trimmed);
  const isPdfUrl = allowPdf && /\.pdf(\?|#|$)/i.test(trimmed);

  useEffect(() => {
    setImgError(false);
  }, [trimmed]);

  return (
    <div className="space-y-2.5">
      <label htmlFor={inputId} className="block text-xs font-semibold text-[#3D1425]">
        {label} {required ? <span className="text-[#7B1E13]">*</span> : null}
      </label>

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
          ) : !validation.valid ? (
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
              <span className="text-[10px] leading-tight block">Preview failed</span>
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
          <div className="flex gap-2">
            <input
              id={inputId}
              type="text"
              inputMode="url"
              value={value}
              maxLength={MAX_IMAGE_URL_LENGTH}
              placeholder={
                placeholder ||
                (allowPdf ? 'Enter Image or PDF URL (https://...)' : 'Enter Image URL (https://...)')
              }
              onChange={(e) => onChange(e.target.value)}
              className={`flex-1 min-w-0 px-3 py-2 text-sm bg-white text-[#202020] placeholder:text-[#5A4A42]/70 border rounded-md focus:outline-none focus:border-[#641E32] ${
                !validation.valid ? 'border-[#7B1E13]' : 'border-[#7B1E13]/35'
              }`}
            />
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
            <p role="alert" className="text-[11px] text-[#7B1E13] font-medium">
              {validation.error}
            </p>
          ) : imgError && trimmed && !isPdfUrl ? (
            <p className="text-[11px] text-[#7B1E13]">
              Could not load preview from this URL. Confirm it is a direct, publicly accessible image link.
            </p>
          ) : null}

          {showPresets && !allowPdf ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[#5A4A42] mr-0.5">Quick presets:</span>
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
