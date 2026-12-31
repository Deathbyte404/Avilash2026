import React, { useEffect, useState } from 'react';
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
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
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
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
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
    <section className="relative bg-[#3D1425] text-[#F8F3E9] py-16 sm:py-20 border-b-2 border-[#C6A15B]/60 overflow-hidden">
      <div
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 25%, #C6A15B 1px, transparent 1px), radial-gradient(circle at 80% 75%, #C6A15B 1px, transparent 1px)',
          backgroundSize: '42px 42px',
        }}
        aria-hidden="true"
      />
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
  );
}
