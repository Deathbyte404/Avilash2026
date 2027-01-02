import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight, Images, MapPin, Play, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeroBanner, SafeImage } from '../components/HeritageOrnament';
import { MediaVideoSection } from '../components/MediaVideoSection';
import { mergeDisplayImages } from '../utils/imageUrls';
import { parseVideoSource } from '../utils/media';
import type { EventCategory, GalleryCategory } from '../types';

const EVENT_CATEGORIES: ('All' | EventCategory)[] = [
  'All',
  'Cultural Programs',
  'Theatre Performances',
  'Dance Performances',
  'Music Events',
  'Competitions',
  'Special Celebrations',
  'Workshops',
];

const GALLERY_CATEGORIES: ('All' | GalleryCategory)[] = [
  'All',
  'Performances',
  'Rehearsals',
  'Behind the Scenes',
  'Events',
  'Team Moments',
  'Achievements',
];

interface LightboxEntry {
  id: string;
  mediaType: 'image' | 'video';
  url: string;
  titleEn: string;
  titleBn: string;
  captionEn: string;
  captionBn: string;
  category: string;
  isSample?: boolean;
}

export function EventsPage() {
  const { lang, events } = useApp();
  const [category, setCategory] = useState<'All' | EventCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Upcoming' | 'Past'>('All');
  const [eventPreview, setEventPreview] = useState<{ url: string; title: string; caption?: string } | null>(null);

  const filtered = events.filter((ev) => {
    if (category !== 'All' && ev.category !== category) return false;
    if (statusFilter !== 'All' && ev.status !== statusFilter) return false;
    return true;
  });

  return (
    <div className="relative z-10">
      <PageHeroBanner
        kicker={lang === 'bn' ? 'অনুষ্ঠান ও আয়োজন' : 'Events & Programs'}
        title={lang === 'bn' ? 'সাংস্কৃতিক অনুষ্ঠানসমূহ' : 'Cultural Events Calendar'}
        subtitle={
          lang === 'bn'
            ? 'আসন্ন ও বিগত সাংস্কৃতিক অনুষ্ঠানের তালিকা। যাচাইকৃত তথ্য অ্যাডমিন প্যানেল থেকে হালনাগাদ করা হয়।'
            : 'Upcoming and past cultural programs published by Avilash administrators.'
        }
      />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1.5">
            {EVENT_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-[#641E32] text-[#F8F3E9] border-[#641E32]'
                    : 'bg-[#FCF9F2] text-[#3D1425] border-[#7B1E13]/25 hover:border-[#641E32]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="inline-flex bg-[#F3EAD7] p-1 rounded-md border border-[#7B1E13]/20 shrink-0 self-start">
            {(['All', 'Upcoming', 'Past'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#FCF9F2] text-[#641E32] shadow-sm'
                    : 'text-[#5A4A42] hover:text-[#3D1425]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-[#FCF9F2]/95 border border-[#7B1E13]/20 rounded-sm p-12 text-center">
            <p className="text-sm text-[#5A4A42]">
              {lang === 'bn'
                ? 'এই বিভাগে বর্তমানে কোনো অনুষ্ঠান তালিকাভুক্ত নেই।'
                : 'No events match your current filter.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((ev) => {
              const allPhotos = mergeDisplayImages(ev.imageUrl, ev.images);
              const extraPhotos = allPhotos.slice(1);
              return (
                <article
                  key={ev.id}
                  className="bg-[#FCF9F2]/95 border border-[#7B1E13]/25 rounded-sm overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() =>
                      ev.imageUrl
                        ? setEventPreview({
                            url: ev.imageUrl,
                            title: lang === 'bn' ? ev.titleBn : ev.titleEn,
                          })
                        : undefined
                    }
                    className="aspect-[4/3] bg-[#3D1425] overflow-hidden w-full block cursor-pointer"
                    aria-label={`Preview ${ev.titleEn}`}
                  >
                    <SafeImage
                      src={ev.imageUrl || allPhotos[0]?.url || ''}
                      alt={ev.titleEn}
                      className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                      fallbackTitle={ev.titleEn}
                    />
                  </button>
                  {extraPhotos.length > 0 ? (
                    <div className="px-4 pt-3 grid grid-cols-4 gap-1.5">
                      {extraPhotos.map((img, i) => (
                        <button
                          key={`${ev.id}-img-${i}`}
                          type="button"
                          onClick={() =>
                            setEventPreview({
                              url: img.url,
                              title: lang === 'bn' ? ev.titleBn : ev.titleEn,
                              caption: img.caption,
                            })
                          }
                          className="aspect-square rounded-sm overflow-hidden border border-[#7B1E13]/25 bg-[#3D1425] cursor-pointer hover:border-[#C6A15B] transition-colors"
                          aria-label={`Open photo ${i + 2} for ${ev.titleEn}`}
                        >
                          <SafeImage
                            src={img.url}
                            alt={img.caption || `${ev.titleEn} ${i + 2}`}
                            className="w-full h-full object-cover"
                            fallbackTitle=""
                          />
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <div className="p-6 flex-1 flex flex-col">
                    <p className="text-xs text-[#7B1E13] mb-2">
                      <span>{ev.category}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{ev.status}</span>
                      {ev.isSample ? (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="italic font-medium">Sample Entry</span>
                        </>
                      ) : null}
                    </p>
                    <h2 className="text-xl font-serif-display font-semibold text-[#202020] mb-2">
                      {lang === 'bn' ? ev.titleBn : ev.titleEn}
                    </h2>
                    <div className="space-y-1 text-xs text-[#5A4A42] mb-4">
                      <p className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#C6A15B]" />
                        {ev.dateLabel}
                      </p>
                      {ev.venue ? (
                        <p className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#C6A15B]" />
                          {ev.venue}
                        </p>
                      ) : null}
                    </div>
                    <p className="text-sm text-[#4A3B35] leading-relaxed flex-1">
                      {lang === 'bn' ? ev.descriptionBn : ev.descriptionEn}
                    </p>
                    <MediaVideoSection
                      videos={ev.videos}
                      lang={lang}
                      heading={lang === 'bn' ? 'অনুষ্ঠানের ভিডিও' : 'Event Videos'}
                      compact
                      className="mt-4 pt-4 border-t border-[#7B1E13]/15"
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {eventPreview && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="app-modal-backdrop fixed inset-0 z-[1000] bg-[#14070C]/92 flex flex-col items-center justify-center p-4 sm:p-8"
              role="dialog"
              aria-modal="true"
              aria-label="Event Image Preview"
              onClick={(e) => {
                if (e.target === e.currentTarget) setEventPreview(null);
              }}
            >
              <button
                type="button"
                onClick={() => setEventPreview(null)}
                className="absolute top-4 right-4 p-2.5 text-[#F8F3E9] bg-[#641E32]/85 hover:bg-[#641E32] rounded-md cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
              <SafeImage
                src={eventPreview.url}
                alt={eventPreview.title}
                className="max-h-[76vh] w-auto max-w-full object-contain rounded-sm border border-[#C6A15B]/35"
                fallbackTitle={eventPreview.title}
              />
              <div className="mt-4 text-center max-w-2xl">
                <h3 className="text-lg font-serif-display font-semibold text-[#F8F3E9]">
                  {eventPreview.title}
                </h3>
                {eventPreview.caption ? (
                  <p className="text-xs sm:text-sm text-[#F3EAD7]/85 mt-1">{eventPreview.caption}</p>
                ) : null}
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}

export function GalleryPage() {
  const { lang, galleryAlbums, gallery } = useApp();
  const [category, setCategory] = useState<'All' | GalleryCategory>('All');
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const visibleAlbums = useMemo(
    () =>
      galleryAlbums.filter((alb) => {
        if (category !== 'All' && alb.category !== category) return false;
        if (selectedAlbumId !== 'all' && alb.id !== selectedAlbumId) return false;
        return true;
      }),
    [galleryAlbums, category, selectedAlbumId]
  );

  const filteredLegacy = useMemo(() => {
    if (selectedAlbumId !== 'all') return [];
    return gallery.filter((item) => category === 'All' || item.category === category);
  }, [gallery, category, selectedAlbumId]);

  const lightboxEntries = useMemo<LightboxEntry[]>(() => {
    const entries: LightboxEntry[] = [];
    visibleAlbums.forEach((alb) => {
      (alb.photos || []).forEach((photo, idx) => {
        entries.push({
          id: `${alb.id}-${photo.id || idx}`,
          mediaType: 'image',
          url: photo.url,
          titleEn: alb.titleEn,
          titleBn: alb.titleBn,
          captionEn: photo.captionEn || alb.descriptionEn || '',
          captionBn: photo.captionBn || alb.descriptionBn || '',
          category: alb.category,
          isSample: alb.isSample,
        });
      });
    });
    filteredLegacy.forEach((item) => {
      entries.push({
        id: `legacy-${item.id}`,
        mediaType: item.mediaType,
        url: item.mediaUrl,
        titleEn: item.titleEn,
        titleBn: item.titleBn,
        captionEn: item.captionEn || '',
        captionBn: item.captionBn || '',
        category: item.category,
        isSample: item.isSample,
      });
    });
    return entries;
  }, [visibleAlbums, filteredLegacy]);

  const albumPhotoOffset = useMemo(() => {
    const map = new Map<string, number>();
    let offset = 0;
    visibleAlbums.forEach((alb) => {
      map.set(alb.id, offset);
      offset += (alb.photos || []).length;
    });
    return map;
  }, [visibleAlbums]);

  const legacyBaseOffset = useMemo(
    () => visibleAlbums.reduce((sum, alb) => sum + (alb.photos || []).length, 0),
    [visibleAlbums]
  );

  const currentItem: LightboxEntry | null =
    lightboxIndex !== null ? lightboxEntries[lightboxIndex] ?? null : null;

  useEffect(() => {
    if (lightboxIndex === null || lightboxEntries.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % lightboxEntries.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + lightboxEntries.length) % lightboxEntries.length
        );
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxIndex, lightboxEntries.length]);

  const hasAnyContent = visibleAlbums.length > 0 || filteredLegacy.length > 0;

  return (
    <div className="relative z-10">
      <PageHeroBanner
        kicker={lang === 'bn' ? 'দৃশ্যপট ও স্মৃতি' : 'Gallery'}
        title={lang === 'bn' ? 'আলোকচিত্র ও ভিডিও গ্যালারি' : 'Photo & Video Archive'}
        subtitle={
          lang === 'bn'
            ? 'অভিলাষের অনুষ্ঠান, মহড়া ও সাংস্কৃতিক মুহূর্তের আলোকচিত্র ও ভিডিও সংগ্রহ।'
            : 'Photo albums and highlights from Avilash performances, rehearsals, and campus events.'
        }
      />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 space-y-10">
        {/* Filters */}
        <div className="space-y-4">
          <div className="flex flex-wrap justify-center gap-2">
            {GALLERY_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setSelectedAlbumId('all');
                  setLightboxIndex(null);
                }}
                className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md border transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-[#641E32] text-[#F8F3E9] border-[#641E32]'
                    : 'bg-[#FCF9F2] text-[#3D1425] border-[#7B1E13]/25 hover:border-[#641E32]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {galleryAlbums.length > 1 ? (
            <div className="flex flex-wrap justify-center items-center gap-2">
              <span className="text-xs font-semibold text-[#7B1E13] inline-flex items-center gap-1 mr-1">
                <Images className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'অ্যালবাম:' : 'Albums:'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedAlbumId('all');
                  setLightboxIndex(null);
                }}
                className={`px-3 py-1 text-xs rounded border cursor-pointer ${
                  selectedAlbumId === 'all'
                    ? 'bg-[#3D1425] text-[#F8F3E9] border-[#3D1425]'
                    : 'bg-[#F3EAD7] text-[#3D1425] border-[#7B1E13]/20 hover:border-[#641E32]'
                }`}
              >
                {lang === 'bn' ? 'সব অ্যালবাম' : 'All Albums'}
              </button>
              {galleryAlbums
                .filter((a) => category === 'All' || a.category === category)
                .map((alb) => (
                  <button
                    key={alb.id}
                    type="button"
                    onClick={() => {
                      setSelectedAlbumId(alb.id);
                      setLightboxIndex(null);
                    }}
                    className={`px-3 py-1 text-xs rounded border cursor-pointer ${
                      selectedAlbumId === alb.id
                        ? 'bg-[#3D1425] text-[#F8F3E9] border-[#3D1425]'
                        : 'bg-[#F3EAD7] text-[#3D1425] border-[#7B1E13]/20 hover:border-[#641E32]'
                    }`}
                  >
                    {lang === 'bn' ? alb.titleBn : alb.titleEn} ({alb.photos?.length || 0})
                  </button>
                ))}
            </div>
          ) : null}
        </div>

        {!hasAnyContent ? (
          <p className="text-center text-sm text-[#5A4A42] py-12 bg-[#FCF9F2] border border-[#7B1E13]/20 rounded-sm">
            {lang === 'bn' ? 'এই বিভাগে কোনো ছবি বা ভিডিও নেই।' : 'No media items in this category yet.'}
          </p>
        ) : (
          <div className="space-y-12">
            {/* Multi-Photo Gallery Albums */}
            {visibleAlbums.map((alb) => {
              const offset = albumPhotoOffset.get(alb.id) ?? 0;
              const photos = alb.photos || [];
              return (
                <section
                  key={alb.id}
                  className="bg-[#FCF9F2]/95 border border-[#7B1E13]/25 rounded-sm overflow-hidden"
                >
                  <div className="p-6 border-b border-[#7B1E13]/15 flex flex-col sm:flex-row sm:items-end justify-between gap-3 bg-[#F8F3E9]/70">
                    <div>
                      <p className="text-xs font-medium text-[#7B1E13] mb-1">
                        {alb.category}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {photos.length} {photos.length === 1 ? 'Photo' : 'Photos'}
                        {alb.isSample ? ' · Demo Album' : ''}
                      </p>
                      <h2 className="text-2xl font-serif-display font-semibold text-[#3D1425]">
                        {lang === 'bn' ? alb.titleBn : alb.titleEn}
                      </h2>
                      {(lang === 'bn' ? alb.descriptionBn : alb.descriptionEn) ? (
                        <p className="text-sm text-[#5A4A42] mt-1.5 max-w-2xl">
                          {lang === 'bn' ? alb.descriptionBn : alb.descriptionEn}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {photos.length === 0 ? (
                    <p className="p-8 text-center text-sm text-[#5A4A42]">
                      {lang === 'bn'
                        ? 'এই অ্যালবামে এখনো কোনো ছবি যোগ করা হয়নি।'
                        : 'No photos have been added to this album yet.'}
                    </p>
                  ) : (
                    <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {photos.map((photo, pIdx) => {
                        const caption = lang === 'bn' ? photo.captionBn : photo.captionEn;
                        return (
                          <figure
                            key={photo.id || pIdx}
                            className="bg-white border border-[#7B1E13]/20 rounded-sm overflow-hidden flex flex-col"
                          >
                            <button
                              type="button"
                              onClick={() => setLightboxIndex(offset + pIdx)}
                              className="w-full text-left block group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C6A15B]"
                              aria-label={`Open photo ${pIdx + 1} from ${alb.titleEn}`}
                            >
                              <div className="aspect-[4/3] bg-[#3D1425] overflow-hidden">
                                <SafeImage
                                  src={photo.url}
                                  alt={caption || alb.titleEn}
                                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                                  fallbackTitle={alb.titleEn}
                                />
                              </div>
                              {caption ? (
                                <figcaption className="p-3 text-xs text-[#4A3B35] leading-relaxed">
                                  {caption}
                                </figcaption>
                              ) : null}
                            </button>
                          </figure>
                        );
                      })}
                    </div>
                  )}
                  <MediaVideoSection
                    videos={alb.videos}
                    lang={lang}
                    heading={lang === 'bn' ? 'অ্যালবামের ভিডিওসমূহ' : 'Album Videos'}
                    compact
                    className="px-5 pb-5 pt-4 border-t border-[#7B1E13]/15 bg-[#F8F3E9]/45"
                  />
                </section>
              );
            })}

            {/* Legacy Single Gallery Items */}
            {filteredLegacy.length > 0 ? (
              <section className="space-y-4">
                {visibleAlbums.length > 0 ? (
                  <h2 className="text-xl font-serif-display font-semibold text-[#3D1425] border-b border-[#7B1E13]/20 pb-2">
                    {lang === 'bn' ? 'অন্যান্য ছবি ও ভিডিও' : 'More Photos & Videos'}
                  </h2>
                ) : null}
                <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5">
                  {filteredLegacy.map((item, idx) => (
                    <figure
                      key={item.id}
                      className="break-inside-avoid bg-[#FCF9F2]/95 border border-[#7B1E13]/25 rounded-sm overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(legacyBaseOffset + idx)}
                        className="w-full text-left block group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C6A15B]"
                        aria-label={`Open ${item.titleEn} in fullscreen`}
                      >
                        <div className="relative bg-[#3D1425] overflow-hidden">
                          {item.mediaType === 'video' ? (
                            <div className="aspect-video flex flex-col items-center justify-center bg-[#2A0E19] text-[#F8F3E9] p-6">
                              <Play className="w-10 h-10 text-[#C6A15B] mb-2" />
                              <span className="text-xs text-[#F3EAD7]">Video Entry</span>
                            </div>
                          ) : (
                            <SafeImage
                              src={item.mediaUrl}
                              alt={item.titleEn}
                              className="w-full h-auto object-cover group-hover:scale-[1.02] transition-transform duration-300"
                              fallbackTitle={item.titleEn}
                            />
                          )}
                        </div>
                        <figcaption className="p-4">
                          <p className="text-[11px] text-[#7B1E13] mb-1">
                            {item.category}
                            {item.isSample ? ' · Demo Image' : ''}
                          </p>
                          <p className="text-sm font-serif-display font-semibold text-[#202020]">
                            {lang === 'bn' ? item.titleBn : item.titleEn}
                          </p>
                        </figcaption>
                      </button>
                    </figure>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox (Portal-mounted above Navbar stacking context) */}
      {currentItem && lightboxIndex !== null && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="app-modal-backdrop fixed inset-0 z-[1000] bg-[#14070C]/95 flex flex-col items-center justify-center p-4 sm:p-8"
              role="dialog"
              aria-modal="true"
              aria-label="Gallery Lightbox"
              onClick={(e) => {
                if (e.target === e.currentTarget) setLightboxIndex(null);
              }}
            >
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="absolute top-4 right-4 p-2.5 text-[#F8F3E9] bg-[#641E32]/80 hover:bg-[#641E32] rounded-md cursor-pointer"
                aria-label="Close lightbox"
              >
                <X className="w-5 h-5" />
              </button>

              {lightboxEntries.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex - 1 + lightboxEntries.length) % lightboxEntries.length
                      )
                    }
                    className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 p-2.5 text-[#F8F3E9] bg-[#641E32]/75 hover:bg-[#641E32] rounded-md cursor-pointer"
                    aria-label="Previous item"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((lightboxIndex + 1) % lightboxEntries.length)
                    }
                    className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 p-2.5 text-[#F8F3E9] bg-[#641E32]/75 hover:bg-[#641E32] rounded-md cursor-pointer"
                    aria-label="Next item"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              ) : null}

              <div className="max-w-5xl w-full flex flex-col items-center">
                {currentItem.mediaType === 'video' ? (() => {
                  const parsed = parseVideoSource(currentItem.url);
                  if (parsed.kind === 'video') {
                    return (
                      <div className="w-full max-w-3xl aspect-video bg-black rounded overflow-hidden">
                        <video
                          src={parsed.src}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    );
                  }
                  if (parsed.kind === 'youtube' || parsed.kind === 'vimeo' || parsed.kind === 'drive') {
                    return (
                      <div className="w-full max-w-3xl aspect-video bg-black rounded overflow-hidden">
                        <iframe
                          src={parsed.embedUrl}
                          title={currentItem.titleEn}
                          className="w-full h-full border-0"
                          allow="encrypted-media; picture-in-picture; fullscreen"
                          allowFullScreen
                        />
                      </div>
                    );
                  }
                  return null;
                })() : (
                  <SafeImage
                    src={currentItem.url}
                    alt={currentItem.titleEn}
                    className="max-h-[74vh] w-auto max-w-full object-contain rounded-sm border border-[#C6A15B]/35"
                    fallbackTitle={currentItem.titleEn}
                  />
                )}
                <div className="mt-5 text-center max-w-2xl">
                  <p className="text-xs text-[#C6A15B] mb-1 tabular-nums">
                    {lightboxIndex + 1} / {lightboxEntries.length} · {currentItem.category}
                    {currentItem.isSample ? ' · Temporary Demonstration Visual' : ''}
                  </p>
                  <h3 className="text-lg font-serif-display font-semibold text-[#F8F3E9]">
                    {lang === 'bn' ? currentItem.titleBn : currentItem.titleEn}
                  </h3>
                  {(lang === 'bn' ? currentItem.captionBn : currentItem.captionEn) ? (
                    <p className="text-xs sm:text-sm text-[#F3EAD7]/85 mt-1">
                      {lang === 'bn' ? currentItem.captionBn : currentItem.captionEn}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
