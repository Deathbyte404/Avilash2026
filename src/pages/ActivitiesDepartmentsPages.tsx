import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEPARTMENTS } from '../data/seedData';
import {
  PageHeroBanner,
  RulebookChapterHeader,
  SafeImage,
} from '../components/HeritageOrnament';

export function ActivitiesPage() {
  const { lang, navigate } = useApp();

  return (
    <div className="relative z-10">
      <PageHeroBanner
        kicker={lang === 'bn' ? 'আমাদের কার্যক্রম' : 'Activities'}
        title={lang === 'bn' ? 'সৃজনশীল চর্চা ও পরিবেশনা' : 'Creative Practice & Performances'}
        subtitle={
          lang === 'bn'
            ? 'অভিলাষের প্রতিটি কার্যক্রম শিক্ষার্থীদের শিল্পবোধ, শৃঙ্খলা ও দলগত দক্ষতা বিকাশে নিবেদিত।'
            : 'Regular rehearsals, workshops, and cultural presentations across six core artistic disciplines.'
        }
      />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {DEPARTMENTS.map((dept, idx) => (
            <article
              key={dept.id}
              className="bg-[#FCF9F2]/95 border border-[#7B1E13]/25 rounded-sm overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-[#3D1425] overflow-hidden">
                <SafeImage
                  src={dept.imageUrl}
                  alt={dept.nameEn}
                  className="w-full h-full object-cover"
                  fallbackTitle={dept.nameEn}
                />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <p className="text-xs text-[#7B1E13] tabular-nums mb-1.5">
                  0{idx + 1}. {lang === 'bn' ? 'সাংস্কৃতিক ক্ষেত্র' : 'Cultural Discipline'}
                </p>
                <h2 className="text-xl font-serif-display font-semibold text-[#3D1425] mb-2">
                  {lang === 'bn' ? dept.nameBn : dept.nameEn}
                </h2>
                <p className="text-sm text-[#4A3B35] leading-relaxed mb-4 flex-1">
                  {lang === 'bn' ? dept.shortDescBn : dept.shortDescEn}
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/departments', { department: dept.id })}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#641E32] hover:text-[#3D1425] cursor-pointer"
                >
                  {lang === 'bn' ? 'বিভাগটি দেখুন' : 'Explore Department'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

export function DepartmentsPage() {
  const { lang, navigate, selectedDepartmentId, setSelectedDepartmentId } = useApp();

  const handleJoinDept = (deptName: string) => {
    setSelectedDepartmentId(deptName);
    navigate('/join', { department: deptName });
  };

  return (
    <div className="relative z-10">
      <PageHeroBanner
        kicker={lang === 'bn' ? 'বিভাগসমূহ' : 'Departments'}
        title={lang === 'bn' ? 'ছয়টি সাংস্কৃতিক বিভাগ' : 'Six Cultural Departments'}
        subtitle={
          lang === 'bn'
            ? 'আপনার আগ্রহের বিভাগ নির্বাচন করুন এবং অভিলাষের সাথে সাংস্কৃতিক যাত্রা শুরু করুন।'
            : 'Choose your preferred artistic discipline and apply directly to join that department.'
        }
      />

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 space-y-12">
        {/* Quick Filter Bar */}
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedDepartmentId(null)}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md border transition-colors cursor-pointer ${
              !selectedDepartmentId
                ? 'bg-[#641E32] text-[#F8F3E9] border-[#641E32]'
                : 'bg-[#FCF9F2] text-[#3D1425] border-[#7B1E13]/25 hover:border-[#641E32]'
            }`}
          >
            {lang === 'bn' ? 'সকল বিভাগ' : 'All Departments'}
          </button>
          {DEPARTMENTS.map((dept) => {
            const active = selectedDepartmentId === dept.id;
            return (
              <button
                key={dept.id}
                type="button"
                onClick={() => setSelectedDepartmentId(dept.id)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#641E32] text-[#F8F3E9] border-[#641E32]'
                    : 'bg-[#FCF9F2] text-[#3D1425] border-[#7B1E13]/25 hover:border-[#641E32]'
                }`}
              >
                {lang === 'bn'
                  ? dept.nameBn.replace(' বিভাগ', '')
                  : dept.nameEn.replace(' Department', '')}
              </button>
            );
          })}
        </div>

        {/* Department Detailed Cards */}
        <div className="space-y-10">
          {DEPARTMENTS.filter(
            (d) =>
              !selectedDepartmentId ||
              d.id === selectedDepartmentId ||
              d.nameEn === selectedDepartmentId
          ).map((dept, index) => (
            <section
              key={dept.id}
              className="bg-[#FCF9F2]/95 border border-[#7B1E13]/30 rounded-sm overflow-hidden"
            >
              <RulebookChapterHeader
                title={lang === 'bn' ? dept.nameBn : dept.nameEn}
                meta={`0${index + 1} · ${lang === 'bn' ? dept.nameEn.replace(' Department', '') : dept.nameBn}`}
              />
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-5 bg-[#3D1425] overflow-hidden">
                  <SafeImage
                    src={dept.imageUrl}
                    alt={dept.nameEn}
                    className="w-full h-full min-h-[260px] object-cover"
                    fallbackTitle={dept.nameEn}
                  />
                </div>
                <div className="lg:col-span-7 p-7 sm:p-9 flex flex-col justify-between">
                  <div>
                    <p className="text-sm sm:text-base text-[#2D2420] leading-[1.8] mb-6">
                      {lang === 'bn' ? dept.fullDescBn : dept.fullDescEn}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-7">
                      <div>
                        <h3 className="text-sm font-semibold text-[#641E32] mb-2.5">
                          {lang === 'bn' ? 'প্রধান কার্যক্রম' : 'Key Activities'}
                        </h3>
                        <ul className="space-y-2 text-sm text-[#4A3B35]">
                          {(lang === 'bn' ? dept.activitiesBn : dept.activitiesEn).map((act) => (
                            <li key={act} className="flex items-start gap-2">
                              <Check className="w-4 h-4 text-[#C6A15B] shrink-0 mt-0.5" />
                              <span>{act}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-[#641E32] mb-2.5">
                          {lang === 'bn' ? 'যে দক্ষতা তৈরি হয়' : 'Skills You Develop'}
                        </h3>
                        <ul className="space-y-2 text-sm text-[#4A3B35]">
                          {(lang === 'bn' ? dept.skillsBn : dept.skillsEn).map((skill) => (
                            <li key={skill} className="flex items-start gap-2">
                              <Check className="w-4 h-4 text-[#7B1E13] shrink-0 mt-0.5" />
                              <span>{skill}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => handleJoinDept(dept.nameEn.replace(' Department', ''))}
                      className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md transition-colors cursor-pointer"
                    >
                      {lang === 'bn' ? 'এই বিভাগে যোগ দিন' : 'Join This Department'}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
