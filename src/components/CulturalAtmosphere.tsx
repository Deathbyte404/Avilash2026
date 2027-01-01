import React from 'react';

export type AtmosphereCorner = 'music-tl' | 'floral-tr' | 'art-bl' | 'dance-br';

const DECOR_ASSETS: Record<AtmosphereCorner, string> = {
  'music-tl': '/assets/decor/music-tl.webp',
  'floral-tr': '/assets/decor/floral-tr.webp',
  'art-bl': '/assets/decor/art-bl.webp',
  'dance-br': '/assets/decor/dance-br.webp',
};

/**
 * Top edge corner ornaments anchored directly onto the ivory parchment canvas
 * right below hero banners (music staff top-left, golden floral top-right).
 * Always strictly behind page content (z-0, pointer-events-none).
 */
export function ParchmentTopCorners({ subtle = false }: { subtle?: boolean }) {
  return (
    <div
      className="pointer-events-none select-none absolute inset-x-0 top-0 z-0 h-[360px] overflow-hidden isolate"
      aria-hidden="true"
    >
      <img
        src={DECOR_ASSETS['music-tl']}
        alt=""
        decoding="async"
        className={`absolute top-0 left-0 w-[170px] sm:w-[250px] lg:w-[320px] xl:w-[365px] mix-blend-multiply ${
          subtle
            ? 'opacity-[0.16] sm:opacity-[0.22] lg:opacity-[0.28]'
            : 'opacity-[0.20] sm:opacity-[0.30] lg:opacity-[0.38]'
        }`}
      />
      <img
        src={DECOR_ASSETS['floral-tr']}
        alt=""
        decoding="async"
        className={`absolute top-0 right-0 w-[125px] sm:w-[190px] lg:w-[245px] xl:w-[280px] mix-blend-multiply ${
          subtle
            ? 'opacity-[0.22] sm:opacity-[0.30] lg:opacity-[0.36]'
            : 'opacity-[0.28] sm:opacity-[0.38] lg:opacity-[0.46]'
        }`}
      />
    </div>
  );
}

/**
 * Bottom edge corner ornaments resting directly above the footer inside <main>
 * (artist palette + brushes bottom-left, classical dancer + masks bottom-right).
 */
export function ParchmentBottomCorners({ route }: { route: string }) {
  if (route === '/admin') {
    return null;
  }

  return (
    <div
      className="pointer-events-none select-none absolute inset-x-0 bottom-0 z-0 h-[380px] overflow-hidden isolate"
      aria-hidden="true"
    >
      <img
        src={DECOR_ASSETS['art-bl']}
        alt=""
        decoding="async"
        className="hidden sm:block absolute bottom-0 left-0 w-[160px] md:w-[205px] lg:w-[250px] xl:w-[290px] opacity-[0.26] lg:opacity-[0.36] mix-blend-multiply"
      />
      <img
        src={DECOR_ASSETS['dance-br']}
        alt=""
        decoding="async"
        className="hidden sm:block absolute bottom-0 right-0 w-[175px] md:w-[225px] lg:w-[280px] xl:w-[325px] opacity-[0.24] lg:opacity-[0.34] mix-blend-multiply"
      />
      {/* Subtle compact mobile bottom floral touch */}
      <img
        src={DECOR_ASSETS['art-bl']}
        alt=""
        decoding="async"
        className="sm:hidden absolute bottom-0 left-0 w-[125px] opacity-[0.22] mix-blend-multiply"
      />
      <img
        src={DECOR_ASSETS['dance-br']}
        alt=""
        decoding="async"
        className="sm:hidden absolute bottom-0 right-0 w-[135px] opacity-[0.20] mix-blend-multiply"
      />
    </div>
  );
}

/**
 * Subtle corner motif placed inside specific editorial sections
 * so different sections highlight distinct facets of Avilash's cultural arts.
 */
export function SectionCornerDecor({
  corner,
  className = '',
}: {
  corner: AtmosphereCorner;
  className?: string;
}) {
  const positionClass =
    corner === 'music-tl'
      ? 'top-0 left-0 w-[180px] lg:w-[260px]'
      : corner === 'floral-tr'
      ? 'top-0 right-0 w-[150px] lg:w-[215px]'
      : corner === 'art-bl'
      ? 'bottom-0 left-0 w-[160px] lg:w-[220px]'
      : 'bottom-0 right-0 w-[170px] lg:w-[240px]';

  return (
    <img
      src={DECOR_ASSETS[corner]}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      className={`pointer-events-none select-none absolute ${positionClass} mix-blend-multiply opacity-[0.22] ${className}`}
    />
  );
}

/**
 * Whisper-light flowing curved ornamental SVG line for editorial section borders.
 */
export function CulturalEdgeCurve({
  flip = false,
  className = '',
}: {
  flip?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 420 26"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none w-full max-w-[420px] h-auto ${
        flip ? '-scale-x-100' : ''
      } ${className}`}
    >
      <path
        d="M2 18C68 3 134 25 212 12C290 -1 352 17 418 7"
        stroke="#C6A15B"
        strokeWidth="1.2"
        strokeOpacity="0.48"
      />
      <path
        d="M18 22C94 8 158 26 236 15C308 5 356 20 404 12"
        stroke="#641E32"
        strokeWidth="0.9"
        strokeDasharray="4 4"
        strokeOpacity="0.28"
      />
    </svg>
  );
}
