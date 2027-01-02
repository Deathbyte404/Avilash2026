import React, { useEffect, useId, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Layers,
  UserCircle2,
  X,
} from 'lucide-react';
import { mergeDisplayImages } from '../utils/imageUrls';
import { RulebookDivider, SafeImage } from './HeritageOrnament';
import { MediaVideoSection } from './MediaVideoSection';
import type { Language, TeamGroup, TeamProfile } from '../types';

const GROUP_LABELS: Record<TeamGroup, { en: string; bn: string }> = {
  Authority: { en: 'School Authority', bn: 'বিদ্যালয় কর্তৃপক্ষ' },
  Advisors: { en: 'Faculty Advisors', bn: 'শিক্ষক উপদেষ্টা' },
  Leadership: { en: 'Executive Leadership', bn: 'পরিচালনা পর্ষদ' },
  Coordinators: { en: 'Department Coordinators', bn: 'বিভাগীয় সমন্বয়কারী' },
  Executive: { en: 'Executive Members', bn: 'কার্যনির্বাহী সদস্যবৃন্দ' },
};

interface TeamMemberModalProps {
  member: TeamProfile | null;
  lang: Language;
  onClose: () => void;
}

export function TeamMemberModal({ member, lang, onClose }: TeamMemberModalProps) {
  const titleId = useId();
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  // Reset selected photo whenever a different team member is opened
  useEffect(() => {
    setActivePhotoIdx(0);
  }, [member?.id]);

  // Body scroll lock & Escape key support (consistent with Gallery Viewer / AppModal)
  useEffect(() => {
    if (!member || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
    };
  }, [member, onClose]);

  const galleryPhotos = useMemo(() => {
    if (!member) return [];
    return mergeDisplayImages(member.photoUrl, member.images);
  }, [member]);

  if (typeof document === 'undefined') return null;

  const safePhotoIdx =
    galleryPhotos.length > 0 ? activePhotoIdx % galleryPhotos.length : 0;
  const activePhoto = galleryPhotos[safePhotoIdx] || null;

  const primaryName = member ? (lang === 'bn' ? member.nameBn || member.nameEn : member.nameEn || member.nameBn) : '';
  const secondaryName = member
    ? lang === 'bn'
      ? member.nameEn && member.nameEn !== member.nameBn
        ? member.nameEn
        : ''
      : member.nameBn && member.nameBn !== member.nameEn
      ? member.nameBn
      : ''
    : '';
  const primaryRole = member ? (lang === 'bn' ? member.roleBn || member.roleEn : member.roleEn || member.roleBn) : '';
  const secondaryRole = member
    ? lang === 'bn'
      ? member.roleEn && member.roleEn !== member.roleBn
        ? member.roleEn
        : ''
      : member.roleBn && member.roleBn !== member.roleEn
      ? member.roleBn
      : ''
    : '';
  const primaryBio = member
    ? (lang === 'bn'
        ? member.bioBn?.trim() || member.bioEn?.trim()
        : member.bioEn?.trim() || member.bioBn?.trim()) || ''
    : '';
  const groupLabel = member
    ? lang === 'bn'
      ? GROUP_LABELS[member.group]?.bn || member.group
      : GROUP_LABELS[member.group]?.en || member.group
    : '';

  return createPortal(
    <AnimatePresence>
      {member ? (
        <motion.div
          key="team-member-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="app-modal-backdrop fixed inset-0 z-[1000] bg-[#1E0A12]/78 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            key={member.id}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="app-modal-panel relative w-full max-w-3xl flex flex-col min-h-0 overflow-hidden bg-[#FCF9F2] text-[#202020] border border-[#C6A15B]/70 rounded-md shadow-2xl"
          >
            {/* Fixed Burgundy Header */}
            <header className="shrink-0 px-4 sm:px-6 py-3.5 sm:py-4 bg-[#3D1425] border-b border-[#C6A15B]/45 text-[#F8F3E9] flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-[#E7CD91] tracking-wide mb-0.5">
                  {lang === 'bn' ? 'সদস্য পরিচিতি' : 'Member Profile'}
                </p>
                <p
                  className={`text-base sm:text-lg font-semibold text-[#F8F3E9] leading-snug break-words ${
                    lang === 'bn' ? 'font-bengali-serif' : 'font-serif-display'
                  }`}
                >
                  {groupLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={lang === 'bn' ? 'বন্ধ করুন' : 'Close profile popup'}
                className="shrink-0 p-1.5 text-[#F8F3E9] bg-white/10 hover:bg-[#641E32] border border-[#C6A15B]/35 rounded-md transition-colors cursor-pointer"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </header>

            {/* Scrollable Profile Body */}
            <div className="app-modal-body flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
              <div className="p-5 sm:p-7 space-y-6">
                {/* Photo + Core Identity Split */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                  {/* Large Profile Photograph */}
                  <div className="md:col-span-5 space-y-2.5">
                    <div className="relative aspect-[4/5] w-full max-w-[220px] sm:max-w-[260px] mx-auto md:max-w-none overflow-hidden rounded-sm border-2 border-[#C6A15B]/60 bg-[#3D1425] shadow-md">
                      {activePhoto ? (
                        <SafeImage
                          src={activePhoto.url}
                          alt={activePhoto.caption || primaryName}
                          fallbackTitle={primaryName}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-[#F3EAD7] text-[#641E32]/65 p-4 text-center">
                          <UserCircle2 className="w-20 h-20 mb-2 stroke-[1.4]" />
                          <span className="text-xs font-medium text-[#5A4A42]">
                            {lang === 'bn' ? 'কোনো ছবি যুক্ত করা হয়নি' : 'No photograph provided'}
                          </span>
                        </div>
                      )}

                      {galleryPhotos.length > 1 ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setActivePhotoIdx(
                                (prev) => (prev - 1 + galleryPhotos.length) % galleryPhotos.length
                              )
                            }
                            aria-label="Previous photo"
                            className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-[#260B15]/70 hover:bg-[#641E32] text-[#F8F3E9] border border-[#C6A15B]/40 cursor-pointer"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setActivePhotoIdx((prev) => (prev + 1) % galleryPhotos.length)
                            }
                            aria-label="Next photo"
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-[#260B15]/70 hover:bg-[#641E32] text-[#F8F3E9] border border-[#C6A15B]/40 cursor-pointer"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                          <span className="absolute bottom-2 right-2 px-2 py-0.5 text-[11px] font-medium bg-[#260B15]/80 text-[#F8F3E9] rounded tabular-nums">
                            {safePhotoIdx + 1} / {galleryPhotos.length}
                          </span>
                        </>
                      ) : null}
                    </div>

                    {activePhoto?.caption ? (
                      <p className="text-xs text-center text-[#5A4A42] italic px-1">
                        {activePhoto.caption}
                      </p>
                    ) : null}

                    {galleryPhotos.length > 1 ? (
                      <div className="grid grid-cols-4 gap-1.5 pt-1">
                        {galleryPhotos.map((img, i) => (
                          <button
                            key={`${member.id}-thumb-${i}`}
                            type="button"
                            onClick={() => setActivePhotoIdx(i)}
                            aria-label={`View photo ${i + 1}`}
                            className={`aspect-square rounded-sm overflow-hidden border-2 transition-colors cursor-pointer bg-[#3D1425] ${
                              i === safePhotoIdx
                                ? 'border-[#641E32] ring-1 ring-[#C6A15B]'
                                : 'border-[#7B1E13]/20 hover:border-[#C6A15B]'
                            }`}
                          >
                            <SafeImage
                              src={img.url}
                              alt={img.caption || `${primaryName} photo ${i + 1}`}
                              fallbackTitle=""
                              className="w-full h-full object-cover object-top"
                            />
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  {/* Full Name, Designation, Department & Complete Biography */}
                  <div className="md:col-span-7 space-y-4 min-w-0">
                    <div className="space-y-1.5">
                      <h2
                        id={titleId}
                        className={`text-2xl sm:text-3xl font-semibold text-[#3D1425] leading-tight break-words ${
                          lang === 'bn' ? 'font-bengali-serif' : 'font-serif-display'
                        }`}
                      >
                        {primaryName}
                      </h2>
                      {secondaryName ? (
                        <p
                          className={`text-sm sm:text-base text-[#5A4A42] break-words ${
                            lang === 'bn' ? 'font-serif-display' : 'font-bengali-serif'
                          }`}
                        >
                          {secondaryName}
                        </p>
                      ) : null}
                    </div>

                    {/* Structured Info Rows */}
                    <div className="bg-[#F8F3E9] border border-[#7B1E13]/25 rounded-sm divide-y divide-[#7B1E13]/15">
                      <div className="px-4 py-3 flex items-start gap-2.5">
                        <Briefcase className="w-4 h-4 text-[#7B1E13] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium uppercase tracking-wider text-[#7B1E13]">
                            {lang === 'bn' ? 'পদবি / দায়িত্ব' : 'Designation / Position'}
                          </p>
                          <p className="text-sm font-semibold text-[#202020] break-words">
                            {primaryRole}
                          </p>
                          {secondaryRole ? (
                            <p className="text-xs text-[#5A4A42] break-words mt-0.5">
                              {secondaryRole}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      {member.department?.trim() ? (
                        <div className="px-4 py-3 flex items-start gap-2.5">
                          <Layers className="w-4 h-4 text-[#7B1E13] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium uppercase tracking-wider text-[#7B1E13]">
                              {lang === 'bn' ? 'বিভাগ / ইউনিট' : 'Department / Wing'}
                            </p>
                            <p className="text-sm font-medium text-[#202020] break-words">
                              {member.department}
                            </p>
                          </div>
                        </div>
                      ) : null}
                    </div>

                    <RulebookDivider className="my-2" />

                    {/* Complete Biography (NEVER truncated) */}
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7B1E13]">
                        {lang === 'bn' ? 'সম্পূর্ণ পরিচিতি ও বিবরণ' : 'About & Full Biography'}
                      </p>
                      {primaryBio ? (
                        <div
                          className={`text-sm sm:text-[15px] text-[#2D2420] leading-[1.85] whitespace-pre-line break-words ${
                            lang === 'bn' ? 'font-bengali-sans' : ''
                          }`}
                        >
                          {primaryBio}
                        </div>
                      ) : (
                        <p className="text-sm italic text-[#5A4A42]">
                          {lang === 'bn'
                            ? 'এই সদস্যের জন্য এখনো বিস্তারিত পরিচিতি যুক্ত করা হয়নি।'
                            : 'No detailed biography has been added for this member yet.'}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <MediaVideoSection
                  videos={member.videos}
                  lang={lang}
                  heading={lang === 'bn' ? 'সদস্যের ভিডিওসমূহ' : 'Featured Videos'}
                  compact
                  className="pt-4 border-t border-[#7B1E13]/15"
                />
              </div>
            </div>

            {/* Fixed Footer */}
            <footer className="shrink-0 px-4 sm:px-6 py-3 bg-[#F3EAD7] border-t border-[#7B1E13]/25 flex items-center justify-between gap-3">
              <p className="text-[11px] sm:text-xs text-[#5A4A42] truncate">
                {lang === 'bn' ? 'অভিলাষ · দিনাজপুর জিলা স্কুল' : 'Avilash · Dinajpur Zilla School'}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md transition-colors cursor-pointer shrink-0"
              >
                {lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
              </button>
            </footer>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}
