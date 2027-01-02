import React, { useMemo, useState } from 'react';
import { ExternalLink, Film, Play } from 'lucide-react';
import {
  filterPublishedVideos,
  getYouTubeThumbnailUrl,
  parseVideoSource,
} from '../utils/media';
import { SafeImage } from './HeritageOrnament';
import type { Language, MediaVideoItem } from '../types';

function VideoPlayerCard({
  video,
  lang,
  compact = false,
}: {
  video: MediaVideoItem;
  lang: Language;
  compact?: boolean;
}) {
  const [activated, setActivated] = useState(false);
  const parsed = useMemo(() => parseVideoSource(video.url), [video.url]);
  const title = (lang === 'bn' ? video.titleBn || video.titleEn : video.titleEn || video.titleBn) || 'Video';
  const description = lang === 'bn' ? video.descriptionBn || video.descriptionEn : video.descriptionEn || video.descriptionBn;
  const thumb = (video.thumbnailUrl || '').trim() || getYouTubeThumbnailUrl(video.url);

  if (parsed.kind === 'invalid') return null;

  const isEmbeddable =
    parsed.kind === 'youtube' || parsed.kind === 'vimeo' || parsed.kind === 'drive';

  return (
    <article className="bg-[#FCF9F2] border border-[#7B1E13]/25 rounded-sm overflow-hidden flex flex-col">
      <div className="relative aspect-video bg-[#260B15] w-full overflow-hidden">
        {parsed.kind === 'video' ? (
          <video
            src={parsed.src}
            poster={thumb || undefined}
            controls
            preload="metadata"
            playsInline
            className="w-full h-full object-contain bg-[#260B15]"
          />
        ) : isEmbeddable && activated ? (
          <iframe
            src={parsed.embedUrl}
            title={title}
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="w-full h-full border-0"
          />
        ) : isEmbeddable ? (
          <button
            type="button"
            onClick={() => setActivated(true)}
            aria-label={lang === 'bn' ? `${title} চালু করুন` : `Play ${title}`}
            className="relative w-full h-full flex items-center justify-center group cursor-pointer"
          >
            {thumb ? (
              <SafeImage
                src={thumb}
                alt={title}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                fallbackTitle={title}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#3D1425] via-[#641E32] to-[#260B15]">
                <Film className="w-12 h-12 text-[#E7CD91]/65" />
              </div>
            )}
            <span
              className="absolute inset-0 bg-[#260B15]/35 group-hover:bg-[#260B15]/45 transition-colors flex items-center justify-center"
              aria-hidden="true"
            >
              <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#C6A15B] text-[#260B15] flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-current ml-0.5" />
              </span>
            </span>
          </button>
        ) : (
          <div className="relative w-full h-full flex items-center justify-center">
            {thumb ? (
              <SafeImage
                src={thumb}
                alt={title}
                loading="lazy"
                className="w-full h-full object-cover opacity-80"
                fallbackTitle={title}
              />
            ) : (
              <Film className="w-12 h-12 text-[#E7CD91]/60" />
            )}
            <a
              href={parsed.src}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute inset-0 bg-[#260B15]/45 hover:bg-[#260B15]/60 transition-colors flex flex-col items-center justify-center gap-2 text-[#F8F3E9] p-4 text-center"
            >
              <span className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#C6A15B] text-[#260B15] rounded-md">
                <ExternalLink className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'ভিডিও দেখুন' : 'Open Video'}
              </span>
            </a>
          </div>
        )}
      </div>

      <div className={compact ? 'p-3.5 space-y-1' : 'p-4 sm:p-5 space-y-1.5'}>
        <h4 className={`font-serif-display font-semibold text-[#202020] leading-snug ${compact ? 'text-sm' : 'text-base sm:text-lg'}`}>
          {title}
        </h4>
        {description ? (
          <p className={`text-[#4A3B35] leading-relaxed ${compact ? 'text-xs line-clamp-2' : 'text-xs sm:text-sm'}`}>
            {description}
          </p>
        ) : null}
      </div>
    </article>
  );
}

/**
 * Displays optional published videos in a responsive 16:9 layout matching Avilash's visual identity.
 * Renders nothing (no empty container or broken player) when no valid published videos exist.
 */
export function MediaVideoSection({
  videos,
  legacyVideoUrl,
  legacyTitle,
  lang,
  heading,
  compact = false,
  className = '',
}: {
  videos?: MediaVideoItem[];
  legacyVideoUrl?: string;
  legacyTitle?: string;
  lang: Language;
  heading?: string;
  compact?: boolean;
  className?: string;
}) {
  const displayVideos = useMemo(() => {
    const published = filterPublishedVideos(videos);
    const legacyTrimmed = (legacyVideoUrl || '').trim();
    if (
      legacyTrimmed &&
      parseVideoSource(legacyTrimmed).kind !== 'invalid' &&
      !published.some((v) => v.url.trim() === legacyTrimmed)
    ) {
      return [
        ...published,
        {
          url: legacyTrimmed,
          titleEn: legacyTitle || 'Video',
          titleBn: legacyTitle || 'ভিডিও',
          published: true,
        },
      ];
    }
    return published;
  }, [videos, legacyVideoUrl, legacyTitle]);

  if (displayVideos.length === 0) return null;

  const gridClass =
    displayVideos.length === 1
      ? 'grid-cols-1 max-w-3xl'
      : compact
      ? 'grid-cols-1 sm:grid-cols-2'
      : 'grid-cols-1 md:grid-cols-2';

  return (
    <div className={`space-y-3.5 ${className}`}>
      {heading ? (
        <h3 className="text-base sm:text-lg font-serif-display font-semibold text-[#641E32] flex items-center gap-2">
          <Film className="w-4 h-4 text-[#C6A15B] shrink-0" />
          <span>{heading}</span>
        </h3>
      ) : null}
      <div className={`grid gap-4 ${gridClass}`}>
        {displayVideos.map((vid, idx) => (
          <VideoPlayerCard key={`${vid.url}-${idx}`} video={vid} lang={lang} compact={compact} />
        ))}
      </div>
    </div>
  );
}
