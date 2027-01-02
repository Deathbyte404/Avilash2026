import React from 'react';
import { ArrowRight, BookOpen, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { parseLinesList } from '../utils/validation';
import { mergeDisplayImages } from '../utils/imageUrls';
import {
  PageHeroBanner,
  RulebookChapterHeader,
  RulebookDivider,
  SafeImage,
} from '../components/HeritageOrnament';
import { MediaVideoSection } from '../components/MediaVideoSection';

export function AboutPage() {
  const { lang, navigate, siteContent, siteContentLoaded, memberSession } = useApp();
  const isApprovedMember = memberSession?.status === 'approved' && Boolean(memberSession.displayName);

  const objectives = parseLinesList(lang === 'bn' ? siteContent.objectivesBn : siteContent.objectivesEn);

  return (
    <div className="relative z-10">
      <PageHeroBanner
        kicker={
          lang === 'bn'
            ? siteContent.aboutHeroKickerBn || 'আমাদের পরিচিতি'
            : siteContent.aboutHeroKickerEn || 'About Us'
        }
        title={
          lang === 'bn'
            ? siteContent.aboutHeroTitleBn || 'অভিলাষের গল্প ও লক্ষ্য'
            : siteContent.aboutHeroTitleEn || 'Our Story, Vision & Purpose'
        }
        subtitle={
          lang === 'bn'
            ? siteContent.aboutHeroSubtitleBn ||
              'দিনাজপুর জিলা স্কুলের শিক্ষার্থীদের সৃজনশীলতা, শৃঙ্খলা ও সৌহার্দ্যের সম্মিলিত প্রাঙ্গণ।'
            : siteContent.aboutHeroSubtitleEn ||
              'Building a principled, inspiring cultural home at Dinajpur Zilla School.'
        }
      />

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 space-y-16">
        {/* Our Story */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-7 bg-[#FCF9F2]/95 rulebook-outer-frame p-8 sm:p-10 rounded-sm">
            <h2 className="text-2xl sm:text-3xl font-serif-display font-semibold text-[#641E32] mb-4">
              {lang === 'bn'
                ? siteContent.storyHeadingBn || 'আমাদের গল্প'
                : siteContent.storyHeadingEn || 'Our Story'}
            </h2>
            <p className="text-sm sm:text-base text-[#2D2420] leading-[1.85] mb-5 whitespace-pre-line">
              {lang === 'bn' ? siteContent.storyBodyBn : siteContent.storyBodyEn}
            </p>
            {(lang === 'bn' ? siteContent.storyExtraBn : siteContent.storyExtraEn) ? (
              <p className="text-sm sm:text-base text-[#4A3B35] leading-[1.85] whitespace-pre-line">
                {lang === 'bn' ? siteContent.storyExtraBn : siteContent.storyExtraEn}
              </p>
            ) : null}
          </div>
          <div className="lg:col-span-5 overflow-hidden rounded-sm border border-[#7B1E13]/30 bg-[#3D1425]">
            <SafeImage
              src={siteContent.aboutImageUrl || ''}
              alt="Avilash cultural heritage"
              loading="eager"
              fetchPriority="high"
              pending={!siteContentLoaded}
              className="w-full h-full min-h-[280px] object-cover"
              fallbackTitle="Bengali Cultural Heritage"
            />
          </div>
        </section>

        {/* Additional About Gallery Images */}
        {(() => {
          const extraAboutImages = mergeDisplayImages(
            siteContent.aboutImageUrl || '',
            siteContent.aboutImages
          ).slice(1);
          if (extraAboutImages.length === 0) return null;
          return (
            <section className="space-y-4">
              <h2 className="text-xl sm:text-2xl font-serif-display font-semibold text-[#3D1425]">
                {lang === 'bn' ? 'আমাদের ঝলক ও স্মৃতি' : 'Moments from Avilash'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {extraAboutImages.map((img, i) => (
                  <figure
                    key={`about-gal-${i}`}
                    className="bg-[#FCF9F2] border border-[#7B1E13]/25 rounded-sm overflow-hidden"
                  >
                    <div className="aspect-[4/3] bg-[#3D1425] overflow-hidden">
                      <SafeImage
                        src={img.url}
                        alt={img.caption || `Avilash moment ${i + 1}`}
                        className="w-full h-full object-cover"
                        fallbackTitle=""
                      />
                    </div>
                    {img.caption ? (
                      <figcaption className="px-3.5 py-2.5 text-xs text-[#4A3B35]">
                        {img.caption}
                      </figcaption>
                    ) : null}
                  </figure>
                ))}
              </div>
            </section>
          );
        })()}

        {/* Optional About Page Videos */}
        <MediaVideoSection
          videos={siteContent.aboutVideos}
          lang={lang}
          heading={lang === 'bn' ? 'অভিলাষ পরিচিতি ভিডিও' : 'About Avilash Videos'}
        />

        {/* Vision & Mission */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#FCF9F2]/95 border border-[#7B1E13]/25 rounded-sm overflow-hidden">
            <RulebookChapterHeader
              title={
                lang === 'bn'
                  ? siteContent.visionHeadingBn || 'আমাদের লক্ষ্য (Vision)'
                  : siteContent.visionHeadingEn || 'Our Vision'
              }
            />
            <div className="p-7 text-sm sm:text-base text-[#2D2420] leading-[1.8] whitespace-pre-line">
              {lang === 'bn' ? siteContent.visionBn : siteContent.visionEn}
            </div>
          </div>
          <div className="bg-[#FCF9F2]/95 border border-[#7B1E13]/25 rounded-sm overflow-hidden">
            <RulebookChapterHeader
              title={
                lang === 'bn'
                  ? siteContent.missionHeadingBn || 'আমাদের উদ্দেশ্য (Mission)'
                  : siteContent.missionHeadingEn || 'Our Mission'
              }
            />
            <div className="p-7 text-sm sm:text-base text-[#2D2420] leading-[1.8] whitespace-pre-line">
              {lang === 'bn' ? siteContent.missionBn : siteContent.missionEn}
            </div>
          </div>
        </section>

        {/* Core Objectives */}
        {objectives.length > 0 ? (
          <section className="bg-[#FCF9F2]/95 border border-[#7B1E13]/25 rounded-sm overflow-hidden">
            <RulebookChapterHeader
              title={
                lang === 'bn'
                  ? siteContent.objectivesHeadingBn || 'আমাদের মূল উদ্দেশ্যসমূহ'
                  : siteContent.objectivesHeadingEn || 'Our Core Objectives'
              }
              meta={
                lang === 'bn'
                  ? `${objectives.length}টি স্তম্ভ`
                  : `${objectives.length} Guiding Pillars`
              }
            />
            <div className="p-7 sm:p-9 grid grid-cols-1 md:grid-cols-2 gap-5">
              {objectives.map((obj, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3.5 pb-4 border-b border-dashed border-[#7B1E13]/20"
                >
                  <span className="font-serif-display text-lg font-semibold text-[#C6A15B] tabular-nums shrink-0">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <p className="text-sm sm:text-base text-[#2D2420] leading-relaxed">{obj}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Why Avilash & Our Journey */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          <div>
            <h2 className="text-2xl font-serif-display font-semibold text-[#3D1425] mb-3">
              {lang === 'bn'
                ? siteContent.whyHeadingBn || 'কেন অভিলাষ?'
                : siteContent.whyHeadingEn || 'Why Avilash?'}
            </h2>
            <p className="text-sm sm:text-base text-[#4A3B35] leading-[1.85] whitespace-pre-line">
              {lang === 'bn' ? siteContent.whyBodyBn : siteContent.whyBodyEn}
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-serif-display font-semibold text-[#3D1425] mb-3">
              {lang === 'bn'
                ? siteContent.journeyHeadingBn || 'আমাদের যাত্রা'
                : siteContent.journeyHeadingEn || 'Our Journey'}
            </h2>
            <p className="text-sm sm:text-base text-[#4A3B35] leading-[1.85] whitespace-pre-line">
              {lang === 'bn' ? siteContent.journeyBodyBn : siteContent.journeyBodyEn}
            </p>
          </div>
        </section>

        <RulebookDivider />

        {/* Pledge & Action */}
        <div className="bg-[#FCF9F2]/95 rulebook-outer-frame p-8 sm:p-10 text-center rounded-sm">
          <p className="text-lg sm:text-2xl font-bengali-serif text-[#3D1425] max-w-3xl mx-auto leading-relaxed">
            {lang === 'bn' ? siteContent.pledgeBn : siteContent.pledgeEn}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/rulebook')}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-[#641E32] border border-[#7B1E13]/40 hover:bg-[#F3EAD7] rounded-md transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              {lang === 'bn' ? 'সম্পূর্ণ রুলবুক পড়ুন' : 'View Official Rulebook'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/join')}
              title={isApprovedMember ? memberSession!.displayName : undefined}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md transition-colors cursor-pointer"
            >
              {isApprovedMember ? (
                <>
                  <UserCheck className="w-4 h-4 text-[#E7CD91] shrink-0" />
                  <span className="truncate max-w-[180px]">{memberSession!.displayName}</span>
                </>
              ) : (
                <>
                  {lang === 'bn' ? 'সদস্য হোন' : 'Become a Member'}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
