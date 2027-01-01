import React, { useMemo, useState } from 'react';
import { Calendar, ExternalLink, Film, Play } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getYouTubeThumbnailUrl, parseVideoSource } from '../utils/media';
import { PageHeroBanner, SafeImage } from '../components/HeritageOrnament';
import { AppModal } from '../components/ui/AppModal';
import type { VideoCategory, VideoItem } from '../types';

const VIDEO_CATEGORIES: Array<'All' | VideoCategory> = [
  'All',
  'Official Videos',
  'Performances',
  'Event Recordings',
  'Promotional',
  'Rehearsals',
  'Cultural Clips',
];

export function VideosPage() {
  const { lang, videos } = useApp();
  const [catFilter, setCatFilter] = useState<'All' | VideoCategory>('All');
  const [activeId, setActiveId] = useState<string | null>(null);

  const filtered = useMemo(
    () => videos.filter((v) => catFilter === 'All' || v.category === catFilter),
    [videos, catFilter]
  );

  const activeVideo: VideoItem | null = activeId
    ? videos.find((v) => v.id === activeId) ?? null
    : null;

  const activeSource = useMemo(
    () => (activeVideo ? parseVideoSource(activeVideo.videoUrl) : null),
    [activeVideo]
  );

  return (
    <div className="relative z-10">
      <PageHeroBanner
        kicker={lang === 'bn' ? 'অডিও-ভিজ্যুয়াল সংগ্রহ' : 'Videos'}
        title={lang === 'bn' ? 'অভিলাষের ভিডিও গ্যালারি' : 'Official Videos & Performances'}
        subtitle={
          lang === 'bn'
            ? 'সাংস্কৃতিক পরিবেশনা, অনুষ্ঠান রেকর্ডিং ও অভিলাষের অফিসিয়াল ভিডিওসমূহ।'
            : 'Official Avilash videos, cultural performances, event recordings, and highlights.'
        }
      />

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 space-y-8">
        {videos.length > 0 ? (
          <div className="flex flex-wrap justify-center gap-2">
            {VIDEO_CATEGORIES.map((c) => {
              const count =
                c === 'All' ? videos.length : videos.filter((v) => v.category === c).length;
              if (c !== 'All' && count === 0) return null;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCatFilter(c)}
                  className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md border transition-colors cursor-pointer ${
                    catFilter === c
                      ? 'bg-[#641E32] text-[#F8F3E9] border-[#641E32]'
                      : 'bg-[#FCF9F2] text-[#3D1425] border-[#7B1E13]/25 hover:border-[#641E32]'
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        ) : null}

        {filtered.length === 0 ? (
          <div className="max-w-xl mx-auto text-center bg-[#FCF9F2]/95 border border-[#7B1E13]/25 p-10 rounded-sm">
            <Film className="w-8 h-8 text-[#C6A15B] mx-auto mb-3" />
            <p className="font-serif-display text-lg text-[#3D1425] mb-1">
              {lang === 'bn' ? 'কোনো ভিডিও এখনো প্রকাশিত হয়নি' : 'No videos published yet'}
            </p>
            <p className="text-xs text-[#5A4A42]">
              {lang === 'bn'
                ? 'অ্যাডমিন প্যানেলের Videos বিভাগ থেকে ভিডিও যুক্ত করলে এখানে দেখাবে।'
                : 'Videos added from the Admin Panel will appear here.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((vid) => {
              const thumb = vid.thumbnailUrl?.trim() || getYouTubeThumbnailUrl(vid.videoUrl);
              return (
                <article
                  key={vid.id}
                  onClick={() => setActiveId(vid.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveId(vid.id);
                    }
                  }}
                  className="group bg-[#FCF9F2]/95 border border-[#7B1E13]/25 hover:border-[#641E32] hover:shadow-md rounded-sm overflow-hidden flex flex-col cursor-pointer transition-all"
                >
                  <div className="aspect-video bg-[#260B15] overflow-hidden relative">
                    {thumb ? (
                      <SafeImage
                        src={thumb}
                        alt={vid.titleEn}
                        className="w-full h-full object-cover opacity-90 group-hover:opacity-100 group-hover:scale-[1.03] transition-all duration-300"
                        fallbackTitle={vid.titleEn}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#3D1425] to-[#260B15]">
                        <Film className="w-10 h-10 text-[#C6A15B]/70" />
                      </div>
                    )}
                    <div
                      className="absolute inset-0 bg-[#260B15]/25 group-hover:bg-[#260B15]/10 transition-colors flex items-center justify-center"
                      aria-hidden="true"
                    >
                      <span className="w-14 h-14 rounded-full bg-[#641E32]/90 border-2 border-[#E7CD91] flex items-center justify-center text-[#F8F3E9] shadow-lg group-hover:scale-105 transition-transform">
                        <Play className="w-6 h-6 ml-0.5 fill-current" />
                      </span>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 text-xs text-[#7B1E13] mb-1.5">
                      <span>{vid.category}</span>
                      {vid.dateLabel ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-[#C6A15B]" />
                            {vid.dateLabel}
                          </span>
                        </>
                      ) : null}
                    </div>
                    <h2 className="text-lg font-serif-display font-semibold text-[#202020] group-hover:text-[#641E32] transition-colors mb-2 leading-snug">
                      {lang === 'bn' ? vid.titleBn || vid.titleEn : vid.titleEn || vid.titleBn}
                    </h2>
                    <p className="text-sm text-[#4A3B35] leading-relaxed line-clamp-3 flex-1">
                      {lang === 'bn'
                        ? vid.descriptionBn || vid.descriptionEn
                        : vid.descriptionEn || vid.descriptionBn}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Responsive Video Player Modal (No autoplay with sound) */}
      <AppModal
        open={Boolean(activeVideo)}
        onClose={() => setActiveId(null)}
        size="xl"
        headerVariant="maroon"
        subtitle={
          activeVideo
            ? `${activeVideo.category}${activeVideo.dateLabel ? ` · ${activeVideo.dateLabel}` : ''}`
            : undefined
        }
        title={
          activeVideo
            ? lang === 'bn'
              ? activeVideo.titleBn || activeVideo.titleEn
              : activeVideo.titleEn || activeVideo.titleBn
            : ''
        }
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3 w-full">
            {activeSource && activeSource.kind !== 'invalid' ? (
              <a
                href={activeSource.src}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641E32] hover:underline underline-offset-4"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'মূল লিংক খুলুন' : 'Open Original Link'}
              </a>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={() => setActiveId(null)}
              className="px-5 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md cursor-pointer"
            >
              {lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
            </button>
          </div>
        }
      >
        {activeVideo ? (
          <div className="space-y-4">
            <div className="aspect-video w-full bg-black rounded-sm overflow-hidden border border-[#7B1E13]/30">
              {activeSource?.kind === 'youtube' ||
              activeSource?.kind === 'vimeo' ||
              activeSource?.kind === 'drive' ? (
                <iframe
                  src={activeSource.embedUrl}
                  title={activeVideo.titleEn}
                  className="w-full h-full border-0"
                  allow="encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              ) : activeSource?.kind === 'video' ? (
                <video
                  controls
                  playsInline
                  preload="metadata"
                  poster={activeVideo.thumbnailUrl || undefined}
                  className="w-full h-full object-contain bg-black"
                  src={activeSource.src}
                />
              ) : activeSource?.kind === 'external' ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#260B15] text-[#F8F3E9] space-y-3">
                  <Film className="w-10 h-10 text-[#C6A15B]" />
                  <p className="text-sm text-[#F3EAD7]">
                    {lang === 'bn'
                      ? 'এই ভিডিওটি বাহ্যিক প্ল্যাটফর্মে হোস্ট করা হয়েছে।'
                      : 'This video is hosted on an external platform.'}
                  </p>
                  <a
                    href={activeSource.src}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#C6A15B] text-[#260B15] rounded-md"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {lang === 'bn' ? 'ভিডিও দেখুন' : 'Watch Video'}
                  </a>
                </div>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-sm text-[#F3EAD7]">
                  {lang === 'bn' ? 'ভিডিও লিংক পাওয়া যায়নি।' : 'Video source is unavailable.'}
                </div>
              )}
            </div>

            {(activeVideo.descriptionEn || activeVideo.descriptionBn) ? (
              <p className="text-sm text-[#2D2420] leading-relaxed whitespace-pre-line">
                {lang === 'bn'
                  ? activeVideo.descriptionBn || activeVideo.descriptionEn
                  : activeVideo.descriptionEn || activeVideo.descriptionBn}
              </p>
            ) : null}
          </div>
        ) : null}
      </AppModal>
    </div>
  );
}
