import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RulebookDivider } from '../components/HeritageOrnament';

export function NotFoundPage() {
  const { lang, navigate } = useApp();

  return (
    <div className="relative z-10 min-h-[65vh] flex items-center justify-center px-5 py-20">
      <div className="max-w-lg w-full bg-[#FCF9F2]/95 rulebook-outer-frame p-10 text-center rounded-sm">
        <p className="font-serif-display text-6xl font-bold text-[#641E32]">404</p>
        <RulebookDivider className="my-5" />
        <h1 className="text-2xl font-serif-display font-semibold text-[#3D1425] mb-3">
          {lang === 'bn' ? 'পৃষ্ঠাটি খুঁজে পাওয়া যায়নি' : 'Page Not Found'}
        </h1>
        <p className="text-sm text-[#5A4A42] mb-7 leading-relaxed">
          {lang === 'bn'
            ? 'আপনি যে পৃষ্ঠাটি খুঁজছেন তা সরানো হয়েছে বা উপলব্ধ নয়।'
            : 'The page you requested could not be found. Return to the main stage.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {lang === 'bn' ? 'হোম পেজে ফিরে যান' : 'Return Home'}
        </button>
      </div>
    </div>
  );
}
