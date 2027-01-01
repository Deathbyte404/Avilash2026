import React, { useMemo, useState } from 'react';
import { BookOpen, Calendar, ExternalLink, Headphones, Music, Play } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { mergeDisplayImages } from '../utils/imageUrls';
import { parseAudioSource, parseVideoSource } from '../utils/media';
import { PageHeroBanner, SafeImage } from '../components/HeritageOrnament';
import { AppModal } from '../components/ui/AppModal';
import type { OfficialThingCategory, OfficialThingItem } from '../types';

const OFFICIAL_CATEGORIES: Array<'All' | OfficialThingCategory> = [
  'All',
  'Official Song',
  'Song Lyrics',
  'Music Release',
  'Official Poem',
  'Cultural Publication',
  'Official Announcement',
  'Creative Work',
];

export function OfficialThingsPage() {
  const { lang, officialThings } = useApp();
  const [catFilter, setCatFilter] = useState<'All' | OfficialThingCategory>('All');
  const [activeId, setActiveId] = useState<string | null>(null);

  const filtered = useMemo(
    () => officialThings.filter((item) => catFilter === 'All' || item.category === catFilter),
    [officialThings, catFilter]
  );

  // Derive live record from context so Admin updates reflect immediately even when modal is open.
  const activeItem: OfficialThingItem | null = activeId
    ? officialThings.find((i) => i.id === activeId) ?? null
    : null;

  const audioSource = useMemo(
    () => (activeItem?.audioUrl ? parseAudioSource(activeItem.audioUrl) : null),
    [activeItem?.audioUrl]
  );
  const videoSource = useMemo(
    () => (activeItem?.videoUrl ? parseVideoSource(activeItem.videoUrl) : null),
    [activeItem?.videoUrl]
  );

  return (
    <div className="relative z-10">
      <PageHeroBanner
        kicker={lang === 'bn' ? 'অফিসিয়াল প্রকাশনা' : 'Official Things'}
        title={lang === 'bn' ? 'অভিলাষের অফিসিয়াল সৃষ্টিসমূহ' : 'Official Creative Works & Releases'}
        subtitle={
          lang === 'bn'
            ? 'অভিলাষের অফিসিয়াল সংগীত, গানের কথা, কবিতা, প্রকাশনা ও অনুমোদিত সৃজনশীল কাজ।'
            : 'Official Avilash song, lyrics, music releases, poems, and cultural publications.'
        }
      />

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 space-y-8">
        {officialThings.length > 0 ? (
          <div className="flex flex-wrap justify-center gap-2">
            {OFFICIAL_CATEGORIES.map((c) => {
              const count =
                c === 'All'
                  ? officialThings.length
                  : officialThings.filter((x) => x.category === c).length;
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
            <Music className="w-8 h-8 text-[#C6A15B] mx-auto mb-3" />
            <p className="font-serif-display text-lg text-[#3D1425] mb-1">
              {lang === 'bn'
                ? 'কোনো অফিসিয়াল কনটেন্ট এখনো প্রকাশিত হয়নি'
                : 'No official works published yet'}
            </p>
            <p className="text-xs text-[#5A4A42]">
              {lang === 'bn'
                ? 'অ্যাডমিন প্যানেলের Official Things বিভাগ থেকে অফিসিয়াল গান, লিরিক্স ও প্রকাশনা যুক্ত করলে এখানে দেখাবে।'
                : 'Official songs, lyrics, poems, and publications added from the Admin Panel will appear here.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => {
              const hasAudio = Boolean(item.audioUrl && item.audioUrl.trim());
              const hasVideo = Boolean(item.videoUrl && item.videoUrl.trim());
              return (
                <article
                  key={item.id}
                  onClick={() => setActiveId(item.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveId(item.id);
                    }
                  }}
                  className="group bg-[#FCF9F2]/95 border border-[#7B1E13]/25 hover:border-[#641E32] hover:shadow-md rounded-sm overflow-hidden flex flex-col cursor-pointer transition-all"
                >
                  <div className="aspect-[16/10] bg-[#3D1425] overflow-hidden relative">
                    {item.imageUrl ? (
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.titleEn}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        fallbackTitle={item.titleEn}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#3D1425] to-[#641E32] text-[#E7CD91]">
                        {hasAudio ? <Music className="w-10 h-10" /> : <BookOpen className="w-10 h-10" />}
                      </div>
                    )}
                    {hasAudio || hasVideo ? (
                      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-[#260B15]/85 text-[#E7CD91] border border-[#C6A15B]/50 rounded-sm">
                        {hasAudio ? <Headphones className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                        {hasAudio
                          ? lang === 'bn'
                            ? 'অডিও'
                            : 'Audio'
                          : lang === 'bn'
                          ? 'ভিডিও'
                          : 'Video'}
                      </span>
                    ) : null}
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 text-xs text-[#7B1E13] mb-2">
                      <span>{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-[#C6A15B]" />
                        {item.dateLabel}
                      </span>
                    </div>
                    <h2 className="text-lg font-serif-display font-semibold text-[#202020] group-hover:text-[#641E32] transition-colors mb-2 leading-snug">
                      {lang === 'bn' ? item.titleBn || item.titleEn : item.titleEn || item.titleBn}
                    </h2>
                    <p className="text-sm text-[#4A3B35] leading-relaxed line-clamp-3 flex-1">
                      {lang === 'bn'
                        ? item.descriptionBn || item.descriptionEn
                        : item.descriptionEn || item.descriptionBn}
                    </p>
                    <div className="mt-4 pt-3 border-t border-[#7B1E13]/15 flex items-center justify-between text-xs font-semibold text-[#641E32]">
                      <span>
                        {hasAudio
                          ? lang === 'bn'
                            ? 'শুনুন ও বিস্তারিত দেখুন'
                            : 'Listen Now / View Details'
                          : lang === 'bn'
                          ? 'বিস্তারিত পড়ুন'
                          : 'View Details'}
                      </span>
                      <span aria-hidden="true">→</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Official Thing Reader & Media Modal */}
      <AppModal
        open={Boolean(activeItem)}
        onClose={() => setActiveId(null)}
        size="lg"
        headerVariant="maroon"
        subtitle={activeItem ? `${activeItem.category} · ${activeItem.dateLabel}` : undefined}
        title={
          activeItem
            ? lang === 'bn'
              ? activeItem.titleBn || activeItem.titleEn
              : activeItem.titleEn || activeItem.titleBn
            : ''
        }
        footer={
          <div className="flex justify-end">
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
        {activeItem ? (
          <div className="space-y-6">
            {activeItem.imageUrl ? (
              <div className="overflow-hidden rounded-sm border border-[#7B1E13]/25 bg-[#3D1425] max-h-[340px]">
                <SafeImage
                  src={activeItem.imageUrl}
                  alt={activeItem.titleEn}
                  className="w-full h-full max-h-[340px] object-cover"
                  fallbackTitle={activeItem.titleEn}
                />
              </div>
            ) : null}

            {/* Description */}
            {(activeItem.descriptionEn || activeItem.descriptionBn) ? (
              <p className="text-sm sm:text-base text-[#2D2420] leading-relaxed whitespace-pre-line">
                {lang === 'bn'
                  ? activeItem.descriptionBn || activeItem.descriptionEn
                  : activeItem.descriptionEn || activeItem.descriptionBn}
              </p>
            ) : null}

            {/* Audio Player */}
            {audioSource && audioSource.kind !== 'invalid' ? (
              <div className="bg-[#F3EAD7]/85 border border-[#7B1E13]/25 rounded-sm p-4 space-y-3">
                <p className="text-xs font-semibold text-[#641E32] flex items-center gap-2 uppercase tracking-wider">
                  <Headphones className="w-4 h-4" />
                  {lang === 'bn' ? 'অফিসিয়াল অডিও' : 'Official Audio'}
                </p>
                {audioSource.kind === 'audio' ? (
                  <audio controls preload="none" className="w-full">
                    <source src={audioSource.src} />
                    Your browser does not support audio playback.
                  </audio>
                ) : audioSource.kind === 'youtube' || audioSource.kind === 'drive' ? (
                  <div className="aspect-video w-full overflow-hidden rounded-sm bg-[#1E0A12]">
                    <iframe
                      src={audioSource.embedUrl}
                      title={activeItem.titleEn}
                      className="w-full h-full border-0"
                      allow="encrypted-media; picture-in-picture; fullscreen"
                      allowFullScreen
                    />
                  </div>
                ) : null}
                <a
                  href={audioSource.src}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641E32] hover:underline underline-offset-4"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'বাহ্যিক লিংকে শুনুন' : 'Open Audio Link'}
                </a>
              </div>
            ) : null}

            {/* Optional Embedded Video */}
            {videoSource && videoSource.kind !== 'invalid' ? (
              <div className="bg-[#F3EAD7]/85 border border-[#7B1E13]/25 rounded-sm p-4 space-y-3">
                <p className="text-xs font-semibold text-[#641E32] flex items-center gap-2 uppercase tracking-wider">
                  <Play className="w-4 h-4" />
                  {lang === 'bn' ? 'সংযুক্ত ভিডিও' : 'Related Video'}
                </p>
                {videoSource.kind === 'video' ? (
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full aspect-video rounded-sm bg-black"
                    src={videoSource.src}
                  />
                ) : videoSource.kind === 'youtube' ||
                  videoSource.kind === 'vimeo' ||
                  videoSource.kind === 'drive' ? (
                  <div className="aspect-video w-full overflow-hidden rounded-sm bg-black">
                    <iframe
                      src={videoSource.embedUrl}
                      title={activeItem.titleEn}
                      className="w-full h-full border-0"
                      allow="encrypted-media; picture-in-picture; fullscreen"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <a
                    href={videoSource.src}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] rounded-md"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {lang === 'bn' ? 'ভিডিও লিংক খুলুন' : 'Open Video'}
                  </a>
                )}
              </div>
            ) : null}

            {/* Lyrics / Full Text */}
            {(activeItem.lyricsOrContentBn || activeItem.lyricsOrContentEn) ? (
              <div className="bg-[#FCF9F2] rulebook-outer-frame p-6 sm:p-8 rounded-sm space-y-3">
                <p className="text-xs font-semibold text-[#7B1E13] uppercase tracking-[0.14em]">
                  {activeItem.category === 'Official Song' || activeItem.category === 'Song Lyrics'
                    ? lang === 'bn'
                      ? 'গানের কথা (Lyrics)'
                      : 'Lyrics'
                    : lang === 'bn'
                    ? 'সম্পূর্ণ লেখা'
                    : 'Full Text'}
                </p>
                <div className="text-sm sm:text-base text-[#2D2420] leading-[1.95] whitespace-pre-line font-bengali-sans">
                  {lang === 'bn'
                    ? activeItem.lyricsOrContentBn || activeItem.lyricsOrContentEn
                    : activeItem.lyricsOrContentEn || activeItem.lyricsOrContentBn}
                </div>
              </div>
            ) : null}

            {/* Extra Images */}
            {(() => {
              const extras = mergeDisplayImages(activeItem.imageUrl, activeItem.images).slice(
                activeItem.imageUrl ? 1 : 0
              );
              if (extras.length === 0) return null;
              return (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {extras.map((img, i) => (
                    <figure
                      key={`off-extra-${i}`}
                      className="overflow-hidden rounded-sm border border-[#7B1E13]/20 bg-[#FCF9F2]"
                    >
                      <div className="aspect-[4/3] bg-[#3D1425]">
                        <SafeImage
                          src={img.url}
                          alt={img.caption || `${activeItem.titleEn} photo ${i + 1}`}
                          className="w-full h-full object-cover"
                          fallbackTitle=""
                        />
                      </div>
                      {img.caption ? (
                        <figcaption className="p-2 text-[11px] text-[#4A3B35]">
                          {img.caption}
                        </figcaption>
                      ) : null}
                    </figure>
                  ))}
                </div>
              );
            })()}
          </div>
        ) : null}
      </AppModal>
    </div>
  );
}
