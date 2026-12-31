import React, { useMemo, useState } from 'react';
import { BookOpen, Calendar, User, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeroBanner, SafeImage } from '../components/HeritageOrnament';
import type { ArticleCategory, ArticleItem } from '../types';

const ARTICLE_CATEGORIES: ('All' | ArticleCategory)[] = [
  'All',
  'Culture',
  'Theatre',
  'Music',
  'Dance',
  'Literature',
  'Campus Stories',
  'Announcements',
];

export function ArticlesPage() {
  const { articles, lang } = useApp();
  const [category, setCategory] = useState<'All' | ArticleCategory>('All');
  const [activeArticle, setActiveArticle] = useState<ArticleItem | null>(null);

  const filtered = useMemo(() => {
    const list = category === 'All' ? articles : articles.filter((a) => a.category === category);
    return list;
  }, [articles, category]);

  return (
    <div className="relative z-10">
      <PageHeroBanner
        kicker={lang === 'bn' ? 'প্রবন্ধ ও প্রকাশনা' : 'Editorial & Stories'}
        title={lang === 'bn' ? 'অভিলাষ প্রবন্ধমালা' : 'Articles & Cultural Stories'}
        subtitle={
          lang === 'bn'
            ? 'সাংস্কৃতিক চর্চা, অভিজ্ঞতা ও ক্লাবের বিভিন্ন প্রকাশনা পড়ুন।'
            : 'Read published reflections, stage guides, and cultural stories from Avilash.'
        }
      />

      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
        {/* Category Filters */}
        <div className="flex flex-wrap justify-center gap-2 mb-10">
          {ARTICLE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-[#641E32] text-[#F8F3E9] border-[#641E32]'
                  : 'bg-[#FCF9F2] text-[#3D1425] border-[#7B1E13]/25 hover:bg-[#F3EAD7]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="max-w-xl mx-auto text-center bg-[#FCF9F2]/95 rulebook-outer-frame p-10 rounded-sm">
            <BookOpen className="w-8 h-8 text-[#7B1E13] mx-auto mb-3 opacity-80" />
            <p className="font-serif-display text-lg text-[#3D1425] mb-1">
              {lang === 'bn' ? 'কোনো প্রকাশিত প্রবন্ধ নেই' : 'No published articles yet'}
            </p>
            <p className="text-xs text-[#5A4A42]">
              {lang === 'bn'
                ? 'অ্যাডমিন প্যানেল থেকে নতুন প্রবন্ধ প্রকাশ করলে এখানে দেখাবে।'
                : 'Articles published from the Admin Panel will appear here immediately.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filtered.map((art) => (
              <article
                key={art.id}
                className="bg-[#FCF9F2]/95 border border-[#7B1E13]/25 rounded-sm overflow-hidden flex flex-col hover:border-[#C6A15B] transition-colors"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#3D1425]">
                  <SafeImage
                    src={art.imageUrl}
                    alt={lang === 'bn' ? art.titleBn : art.titleEn}
                    fallbackTitle={lang === 'bn' ? art.titleBn : art.titleEn}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#7B1E13] mb-2">
                    <span className="font-semibold">{art.category}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3 h-3" />
                      {art.dateLabel}
                    </span>
                    {art.isSample ? (
                      <span className="px-1.5 py-0.5 bg-[#C6A15B]/20 text-[#641E32] rounded text-[10px]">
                        Sample
                      </span>
                    ) : null}
                  </div>
                  <h2
                    className={`text-lg font-semibold text-[#202020] leading-snug mb-2 ${
                      lang === 'bn' ? 'font-bengali-serif' : 'font-serif-display'
                    }`}
                  >
                    {lang === 'bn' ? art.titleBn : art.titleEn}
                  </h2>
                  <p className="text-sm text-[#4A3B35] leading-relaxed line-clamp-3 flex-1">
                    {lang === 'bn' ? art.summaryBn : art.summaryEn}
                  </p>
                  <div className="mt-4 pt-3 border-t border-[#7B1E13]/15 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs text-[#5A4A42] truncate">
                      <User className="w-3.5 h-3.5 text-[#7B1E13]" />
                      {art.author}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveArticle(art)}
                      className="text-xs font-semibold text-[#641E32] hover:text-[#3D1425] underline underline-offset-4 cursor-pointer shrink-0"
                    >
                      {lang === 'bn' ? 'সম্পূর্ণ পড়ুন' : 'Read Article'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Reader Modal */}
      {activeArticle ? (
        <div
          className="fixed inset-0 z-50 bg-[#202020]/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeArticle.titleEn}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveArticle(null);
          }}
        >
          <div className="bg-[#FCF9F2] border border-[#7B1E13]/40 rounded-md max-w-3xl w-full max-h-[88vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 px-6 py-4 bg-[#641E32] text-[#F8F3E9] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] text-[#E7CD91]">
                  {activeArticle.category} · {activeArticle.dateLabel} · {activeArticle.author}
                </p>
                <h3
                  className={`text-lg font-semibold truncate ${
                    lang === 'bn' ? 'font-bengali-serif' : 'font-serif-display'
                  }`}
                >
                  {lang === 'bn' ? activeArticle.titleBn : activeArticle.titleEn}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                aria-label="Close article"
                className="p-1.5 hover:bg-white/15 rounded cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {activeArticle.imageUrl ? (
              <div className="aspect-[16/8] w-full bg-[#3D1425] overflow-hidden">
                <SafeImage
                  src={activeArticle.imageUrl}
                  alt={activeArticle.titleEn}
                  fallbackTitle={activeArticle.titleEn}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : null}
            <div className="p-6 sm:p-8 space-y-4">
              <p className="text-sm font-medium text-[#641E32] leading-relaxed border-l-2 border-[#C6A15B] pl-4">
                {lang === 'bn' ? activeArticle.summaryBn : activeArticle.summaryEn}
              </p>
              <div className="text-sm sm:text-base text-[#202020] leading-8 whitespace-pre-line">
                {lang === 'bn' ? activeArticle.contentBn : activeArticle.contentEn}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
