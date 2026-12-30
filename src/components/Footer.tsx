import React from 'react';
import { BookOpen, Facebook, Instagram, Youtube, Mail, MapPin, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AVILASH_LOGO_URL } from '../data/seedData';
import type { PageRoute } from '../types';

export function Footer() {
  const { lang, navigate, siteContent } = useApp();

  const quickLinks: { route: PageRoute; en: string; bn: string }[] = [
    { route: '/', en: 'Home', bn: 'হোম' },
    { route: '/about', en: 'About', bn: 'পরিচিতি' },
    { route: '/activities', en: 'Activities', bn: 'কার্যক্রম' },
    { route: '/departments', en: 'Departments', bn: 'বিভাগসমূহ' },
    { route: '/events', en: 'Events', bn: 'অনুষ্ঠান' },
    { route: '/gallery', en: 'Gallery', bn: 'গ্যালারি' },
    { route: '/achievements', en: 'Achievements', bn: 'অর্জন' },
    { route: '/rulebook', en: 'Rulebook', bn: 'রুলবুক' },
    { route: '/join', en: 'Join Us', bn: 'যোগ দিন' },
    { route: '/contact', en: 'Contact', bn: 'যোগাযোগ' },
  ];

  const socialItems = [
    { url: siteContent.facebookUrl, label: 'Facebook', Icon: Facebook },
    { url: siteContent.instagramUrl, label: 'Instagram', Icon: Instagram },
    { url: siteContent.youtubeUrl, label: 'YouTube', Icon: Youtube },
  ];

  return (
    <footer className="relative z-10 bg-[#3D1425] text-[#F8F3E9] border-t-2 border-[#C6A15B]/70 mt-auto">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-[#F8F3E9] p-1.5 rounded-md shrink-0">
                <img
                  src={AVILASH_LOGO_URL}
                  alt="Avilash Cultural Club Logo"
                  referrerPolicy="no-referrer"
                  className="h-12 w-auto object-contain"
                />
              </div>
              <div>
                <p className="font-serif-display text-2xl font-bold tracking-wider text-[#F8F3E9]">
                  AVILASH
                </p>
                <p className="font-bengali-serif text-lg text-[#C6A15B]">অভিলাষ</p>
              </div>
            </div>
            <p className="text-sm text-[#F3EAD7]/90 max-w-sm leading-relaxed">
              {lang === 'bn'
                ? 'দিনাজপুর জিলা স্কুলের অফিসিয়াল সাংস্কৃতিক ক্লাব। সংস্কৃতি, শৃঙ্খলা, সৌহার্দ্য ও ন্যায়বিচার।'
                : 'The Official Cultural Club of Dinajpur Zilla School. Culture, Discipline, Harmony & Justice.'}
            </p>
            <div className="mt-5 flex items-start gap-2 text-xs text-[#F3EAD7]/80">
              <MapPin className="w-4 h-4 text-[#C6A15B] shrink-0 mt-0.5" />
              <span>{lang === 'bn' ? siteContent.addressBn : siteContent.addressEn}</span>
            </div>
            {siteContent.officialEmail ? (
              <div className="mt-2 flex items-center gap-2 text-xs text-[#F3EAD7]/80">
                <Mail className="w-4 h-4 text-[#C6A15B] shrink-0" />
                <a
                  href={`mailto:${siteContent.officialEmail}`}
                  className="hover:text-[#C6A15B] transition-colors"
                >
                  {siteContent.officialEmail}
                </a>
              </div>
            ) : null}
          </div>

          {/* Quick Links */}
          <div className="md:col-span-4">
            <h3 className="font-serif-display text-sm tracking-wider text-[#C6A15B] mb-4">
              {lang === 'bn' ? 'প্রয়োজনীয় লিংক' : 'Quick Links'}
            </h3>
            <ul className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm">
              {quickLinks.map((link) => (
                <li key={link.route}>
                  <button
                    type="button"
                    onClick={() => navigate(link.route)}
                    className="text-[#F3EAD7]/85 hover:text-[#C6A15B] transition-colors cursor-pointer"
                  >
                    {lang === 'bn' ? link.bn : link.en}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Social & Resources */}
          <div className="md:col-span-3">
            <h3 className="font-serif-display text-sm tracking-wider text-[#C6A15B] mb-4">
              {lang === 'bn' ? 'সংযুক্ত থাকুন' : 'Connect & Portal'}
            </h3>
            <div className="flex items-center gap-2.5 mb-5">
              {socialItems.map(({ url, label, Icon }) =>
                url ? (
                  <a
                    key={label}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="w-9 h-9 rounded-md border border-[#C6A15B]/45 flex items-center justify-center text-[#F3EAD7] hover:bg-[#C6A15B] hover:text-[#3D1425] transition-colors"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                ) : (
                  <span
                    key={label}
                    title={`${label} (configure in Admin Settings)`}
                    className="w-9 h-9 rounded-md border border-[#F3EAD7]/20 flex items-center justify-center text-[#F3EAD7]/40"
                    aria-label={`${label} not yet configured`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                )
              )}
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => navigate('/rulebook')}
                className="inline-flex items-center gap-2 text-xs text-[#F3EAD7]/85 hover:text-[#C6A15B] transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#C6A15B]" />
                {lang === 'bn' ? 'অফিসিয়াল পকেট রুলবুক' : 'Official Pocket Rulebook'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="inline-flex items-center gap-2 text-xs text-[#F3EAD7]/85 hover:text-[#C6A15B] transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#C6A15B]" />
                {lang === 'bn' ? 'অ্যাডমিন ড্যাশবোর্ড' : 'Admin Dashboard'}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#C6A15B]/25 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#F3EAD7]/75">
          <p>© 2026 Avilash Cultural Club. All Rights Reserved.</p>
          <p className="font-serif-display italic text-[#C6A15B]">
            Crafted with Creativity &amp; Passion.
          </p>
        </div>
      </div>
    </footer>
  );
}
