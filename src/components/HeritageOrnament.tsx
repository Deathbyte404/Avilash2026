import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { AVILASH_LOGO_CIRCLE_URL } from '../data/seedData';

export function AvilashCircularLogo({
  sizeClass = 'w-10 h-10',
  alt = 'Avilash Official Logo',
  className = '',
}: {
  sizeClass?: string;
  alt?: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full aspect-square bg-[#F8F3E9] overflow-hidden shrink-0 ${sizeClass} ${className}`}
    >
      <img
        src={AVILASH_LOGO_CIRCLE_URL}
        alt={alt}
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain"
      />
    </span>
  );
}

export function RulebookDivider({ className = '' }: { className?: string }) {
  return (
    <div
      className={`flex items-center justify-center gap-3 my-6 select-none ${className}`}
      aria-hidden="true"
    >
      <span className="h-[1px] flex-1 max-w-[160px] border-t border-dashed border-[#7B1E13]/45" />
      <span className="w-1.5 h-1.5 rotate-45 bg-[#C6A15B]" />
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        className="text-[#7B1E13]"
      >
        <path
          d="M12 2L14.4 8.2L21 9L16 13.5L17.4 20L12 16.5L6.6 20L8 13.5L3 9L9.6 8.2L12 2Z"
          fill="currentColor"
          fillOpacity="0.85"
        />
      </svg>
      <span className="w-1.5 h-1.5 rotate-45 bg-[#C6A15B]" />
      <span className="h-[1px] flex-1 max-w-[160px] border-t border-dashed border-[#7B1E13]/45" />
    </div>
  );
}

export function RulebookChapterHeader({
  title,
  meta,
}: {
  title: string;
  meta?: string;
}) {
  return (
    <div className="rulebook-header-bar text-[#F8F3E9] px-5 py-3 flex items-center justify-between gap-4 border-b border-[#C6A15B]/50">
      <h2 className="text-base sm:text-lg font-semibold font-bengali-serif tracking-wide">
        {title}
      </h2>
      {meta ? (
        <span className="text-xs sm:text-sm text-[#F3EAD7] whitespace-nowrap shrink-0 font-bengali-sans">
          {meta}
        </span>
      ) : null}
    </div>
  );
}

export function AvilashWatermark() {
  return (
    <div
      className="fixed inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden"
      aria-hidden="true"
    >
      <img
        src={AVILASH_LOGO_CIRCLE_URL}
        alt=""
        referrerPolicy="no-referrer"
        className="w-[340px] sm:w-[460px] lg:w-[540px] max-w-[78vw] aspect-square rounded-full object-contain opacity-[0.13]"
      />
    </div>
  );
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  loading = 'lazy',
  fetchPriority = 'auto',
  decoding = 'async',
  pending = false,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
  decoding?: 'sync' | 'async' | 'auto';
  pending?: boolean;
}) {
  const cleanSrc = (src || '').trim();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  const hasFailed = Boolean(cleanSrc) && failedSrc === cleanSrc;
  const isLoaded = Boolean(cleanSrc) && loadedSrc === cleanSrc;

  if (!cleanSrc && pending) {
    return (
      <div
        className={`bg-gradient-to-br from-[#3D1425] via-[#4E182B] to-[#2A0E19] animate-pulse ${className}`}
        aria-hidden="true"
      />
    );
  }

  if (!cleanSrc || hasFailed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#3D1425] via-[#641E32] to-[#2B0E1A] text-[#F8F3E9] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sparkles className="w-7 h-7 text-[#C6A15B] mb-2 opacity-90" />
        <span className="font-serif-display text-sm text-[#F3EAD7] line-clamp-2">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      key={cleanSrc}
      src={cleanSrc}
      alt={alt}
      loading={loading}
      decoding={decoding}
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onLoad={() => setLoadedSrc(cleanSrc)}
      onError={() => setFailedSrc(cleanSrc)}
      className={`${className} transition-opacity duration-300 ${
        isLoaded ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}

export function PageHeroBanner({
  kicker,
  title,
  subtitle,
}: {
  kicker: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="relative">
      <section className="relative bg-[#3D1425] text-[#F8F3E9] py-16 sm:py-20 border-b-2 border-[#C6A15B]/60 overflow-hidden">
        {/* Subtle watercolor aura in burgundy, magenta, amber gold, and rose */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 46% 85% at 6% 18%, rgba(154, 42, 92, 0.34), transparent 70%), radial-gradient(ellipse 42% 85% at 94% 80%, rgba(198, 161, 91, 0.22), transparent 68%), radial-gradient(circle at 20% 25%, rgba(198, 161, 91, 0.14) 1px, transparent 1px), radial-gradient(circle at 80% 75%, rgba(198, 161, 91, 0.14) 1px, transparent 1px)',
            backgroundSize: '100% 100%, 100% 100%, 42px 42px, 42px 42px',
          }}
          aria-hidden="true"
        />
        {/* Delicate golden flowing arc accent — left */}
        <svg
          viewBox="0 0 260 120"
          fill="none"
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute -top-2 -left-2 w-44 lg:w-56 opacity-[0.26]"
        >
          <path d="M0 16C58 22 104 42 152 88" stroke="#E7CD91" strokeWidth="1.2" />
          <path d="M0 34C50 40 94 58 134 102" stroke="#C6A15B" strokeWidth="0.9" strokeDasharray="4 4" />
          <path d="M18 0C36 28 70 46 112 52" stroke="#E7CD91" strokeWidth="0.8" />
        </svg>
        {/* Delicate golden botanical curve — right */}
        <svg
          viewBox="0 0 260 120"
          fill="none"
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute -bottom-2 -right-2 w-44 lg:w-56 opacity-[0.26]"
        >
          <path d="M260 104C202 98 156 78 108 32" stroke="#E7CD91" strokeWidth="1.2" />
          <path d="M260 86C210 80 166 62 126 18" stroke="#C6A15B" strokeWidth="0.9" strokeDasharray="4 4" />
          <path d="M196 120C214 92 230 74 260 66" stroke="#E7CD91" strokeWidth="0.8" />
        </svg>
        <div className="relative max-w-6xl mx-auto px-5 sm:px-8 text-center">
          <p className="text-xs sm:text-sm tracking-[0.18em] text-[#C6A15B] font-medium mb-3">
            {kicker}
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif-display font-semibold tracking-tight text-[#F8F3E9] max-w-3xl mx-auto leading-tight">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-4 text-sm sm:text-base text-[#F3EAD7]/90 max-w-2xl mx-auto leading-relaxed">
              {subtitle}
            </p>
          ) : null}
        </div>
      </section>
      {/* Top parchment corner motifs emerge cleanly right below the dark banner */}
      <div className="pointer-events-none select-none relative h-0 overflow-visible z-0" aria-hidden="true">
        <img
          src="/assets/decor/music-tl.webp"
          alt=""
          decoding="async"
          className="absolute top-0 left-0 w-[160px] sm:w-[235px] lg:w-[305px] xl:w-[350px] opacity-[0.22] sm:opacity-[0.30] lg:opacity-[0.38] mix-blend-multiply"
        />
        <img
          src="/assets/decor/floral-tr.webp"
          alt=""
          decoding="async"
          className="absolute top-0 right-0 w-[115px] sm:w-[175px] lg:w-[230px] xl:w-[265px] opacity-[0.28] sm:opacity-[0.38] lg:opacity-[0.46] mix-blend-multiply"
        />
      </div>
    </div>
  );
}
