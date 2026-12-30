import React from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CULTURAL_IMAGES } from '../data/seedData';
import {
  PageHeroBanner,
  RulebookChapterHeader,
  RulebookDivider,
  SafeImage,
} from '../components/HeritageOrnament';

const OBJECTIVES = [
  {
    en: 'Encouraging genuine creativity and artistic curiosity among students.',
    bn: 'শিক্ষার্থীদের মধ্যে প্রকৃত সৃজনশীলতা ও শৈল্পিক কৌতূহল উৎসাহিত করা।',
  },
  {
    en: 'Building confidence, clear communication, and dignified stage presence.',
    bn: 'আত্মবিশ্বাস, স্পষ্ট প্রকাশভঙ্গি ও মার্জিত মঞ্চ উপস্থাপনা গড়ে তোলা।',
  },
  {
    en: 'Promoting Bengali language, literature, folk heritage, and cultural traditions.',
    bn: 'বাংলা ভাষা, সাহিত্য, লোক ঐতিহ্য ও সাংস্কৃতিক চেতনার প্রসার ঘটানো।',
  },
  {
    en: 'Developing practical acting, vocal, dance, recitation, and visual art skills.',
    bn: 'অভিনয়, সংগীত, নৃত্য, আবৃত্তি ও চারুকলার ব্যবহারিক দক্ষতা বিকাশ।',
  },
  {
    en: 'Organizing respectful, well-disciplined school cultural programs.',
    bn: 'বিদ্যালয়ের সকল সাংস্কৃতিক অনুষ্ঠান সুশৃঙ্খল ও মর্যাদাপূর্ণভাবে আয়োজন।',
  },
  {
    en: 'Strengthening teamwork, ethical leadership, and mutual accountability.',
    bn: 'দলগত সহযোগিতা, নৈতিক নেতৃত্ব ও পারস্পরিক জবাবদিহিতা নিশ্চিত করা।',
  },
  {
    en: 'Providing every interested student a fair, welcoming stage to shine.',
    bn: 'প্রতিটি আগ্রহী শিক্ষার্থীকে নিজের প্রতিভা প্রকাশের নিরপেক্ষ সুযোগ দেওয়া।',
  },
];

export function AboutPage() {
  const { lang, navigate, siteContent } = useApp();

  return (
    <div className="relative z-10">
      <PageHeroBanner
        kicker={lang === 'bn' ? 'আমাদের পরিচিতি' : 'About Us'}
        title={lang === 'bn' ? 'অভিলাষের গল্প ও লক্ষ্য' : 'Our Story, Vision & Purpose'}
        subtitle={
          lang === 'bn'
            ? 'দিনাজপুর জিলা স্কুলের শিক্ষার্থীদের সৃজনশীলতা, শৃঙ্খলা ও সৌহার্দ্যের সম্মিলিত প্রাঙ্গণ।'
            : 'Building a principled, inspiring cultural home at Dinajpur Zilla School.'
        }
      />

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 space-y-16">
        {/* Our Story */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-7 bg-[#FCF9F2]/95 rulebook-outer-frame p-8 sm:p-10 rounded-sm">
            <h2 className="text-2xl sm:text-3xl font-serif-display font-semibold text-[#641E32] mb-4">
              {lang === 'bn' ? 'আমাদের গল্প' : 'Our Story'}
            </h2>
            <p className="text-sm sm:text-base text-[#2D2420] leading-[1.85] mb-5">
              {lang === 'bn' ? siteContent.storyBodyBn : siteContent.storyBodyEn}
            </p>
            <p className="text-sm sm:text-base text-[#4A3B35] leading-[1.85]">
              {lang === 'bn'
                ? 'অভিলাষ কোনো প্রতিযোগিতার দৌড় নয়—এটি একটি পরিবার, যেখানে নতুন ও অভিজ্ঞ শিক্ষার্থীরা একে অপরের কাছ থেকে শেখে এবং সম্মানজনক পরিবেশে নিজেদের সৃজনশীলতা বিকাশ করে।'
                : 'Avilash is grounded in patience, mutual encouragement, and democratic fairness. No unverified dates or fabricated milestones are published here—our story grows faithfully with every genuine rehearsal and student performance.'}
            </p>
          </div>
          <div className="lg:col-span-5 overflow-hidden rounded-sm border border-[#7B1E13]/30 bg-[#3D1425]">
            <SafeImage
              src={CULTURAL_IMAGES.music}
              alt="Traditional Bengali harmonium, tabla, and flute"
              className="w-full h-full min-h-[280px] object-cover"
              fallbackTitle="Bengali Cultural Heritage"
            />
          </div>
        </section>

        {/* Vision & Mission */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#FCF9F2]/95 border border-[#7B1E13]/25 rounded-sm overflow-hidden">
            <RulebookChapterHeader
              title={lang === 'bn' ? 'আমাদের লক্ষ্য (Vision)' : 'Our Vision'}
            />
            <div className="p-7 text-sm sm:text-base text-[#2D2420] leading-[1.8]">
              {lang === 'bn' ? siteContent.visionBn : siteContent.visionEn}
            </div>
          </div>
          <div className="bg-[#FCF9F2]/95 border border-[#7B1E13]/25 rounded-sm overflow-hidden">
            <RulebookChapterHeader
              title={lang === 'bn' ? 'আমাদের উদ্দেশ্য (Mission)' : 'Our Mission'}
            />
            <div className="p-7 text-sm sm:text-base text-[#2D2420] leading-[1.8]">
              {lang === 'bn' ? siteContent.missionBn : siteContent.missionEn}
            </div>
          </div>
        </section>

        {/* Core Objectives */}
        <section className="bg-[#FCF9F2]/95 border border-[#7B1E13]/25 rounded-sm overflow-hidden">
          <RulebookChapterHeader
            title={lang === 'bn' ? 'আমাদের মূল উদ্দেশ্যসমূহ' : 'Our Core Objectives'}
            meta={lang === 'bn' ? '৭টি স্তম্ভ' : '7 Guiding Pillars'}
          />
          <div className="p-7 sm:p-9 grid grid-cols-1 md:grid-cols-2 gap-5">
            {OBJECTIVES.map((obj, idx) => (
              <div
                key={idx}
                className="flex items-start gap-3.5 pb-4 border-b border-dashed border-[#7B1E13]/20"
              >
                <span className="font-serif-display text-lg font-semibold text-[#C6A15B] tabular-nums shrink-0">
                  0{idx + 1}.
                </span>
                <p className="text-sm sm:text-base text-[#2D2420] leading-relaxed">
                  {lang === 'bn' ? obj.bn : obj.en}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Why Avilash & Our Journey */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          <div>
            <h2 className="text-2xl font-serif-display font-semibold text-[#3D1425] mb-3">
              {lang === 'bn' ? 'কেন অভিলাষ?' : 'Why Avilash?'}
            </h2>
            <p className="text-sm sm:text-base text-[#4A3B35] leading-[1.85]">
              {lang === 'bn'
                ? 'বিদ্যালয়ের পঠনপাঠনের পাশাপাশি প্রতিটি শিক্ষার্থীর মানসিক বিকাশ, আত্মবিশ্বাস ও সহমর্মিতার চর্চার জন্য একটি নিরাপদ ও শৃঙ্খলাবদ্ধ সাংস্কৃতিক পরিবেশ প্রয়োজন। অভিলাষ সেই দায়িত্ববোধ ও সৃজনশীলতার সেতুবন্ধন।'
                : 'Alongside strong academics, students flourish in a respectful space that develops empathy, poise, and creative expression. Guided by our official Rulebook, Avilash treats every member with equal dignity regardless of experience level.'}
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-serif-display font-semibold text-[#3D1425] mb-3">
              {lang === 'bn' ? 'আমাদের যাত্রা' : 'Our Journey'}
            </h2>
            <p className="text-sm sm:text-base text-[#4A3B35] leading-[1.85]">
              {lang === 'bn'
                ? 'আমাদের প্রতিটি অর্জন ও ঐতিহাসিক মাইলফলক কেবল যাচাইকৃত তথ্যের ভিত্তিতেই এখানে যুক্ত করা হবে। বর্তমানের প্রতিটি অনুশীলন ও অনুষ্ঠান অভিলাষের ভবিষ্যতের অধ্যায় রচনা করছে।'
                : 'Avilash’s documented milestones are updated transparently by authorized club administrators as verified programs and records are confirmed—never fabricated.'}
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
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md transition-colors cursor-pointer"
            >
              {lang === 'bn' ? 'সদস্য হোন' : 'Become a Member'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
