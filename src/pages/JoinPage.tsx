import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEPARTMENTS } from '../data/seedData';
import {
  DuplicateApplicationError,
  fetchMemberRegistry,
  submitMembershipApplication,
} from '../lib/firestoreService';
import { computeStudentKey, evaluateRegistrationBlock } from '../utils/membership';
import {
  ALLOWED_CLASSES,
  ALLOWED_INTERESTS,
  formatErrorForUser,
  generateReferenceNumber,
  validateApplicationStep1,
  validateApplicationStep2,
  validateApplicationStep3,
  validateApplicationStep4,
} from '../utils/validation';
import {
  PageHeroBanner,
  RulebookChapterHeader,
  RulebookDivider,
} from '../components/HeritageOrnament';

export function JoinPage() {
  const {
    lang,
    navigate,
    selectedDepartmentId,
    departments: liveDepartments,
    memberSession,
    memberSessionLoading,
    bindMemberSession,
    clearMemberSession,
  } = useApp();
  const activeDepartments = liveDepartments.length > 0 ? liveDepartments : DEPARTMENTS;
  const DEPARTMENT_OPTIONS = activeDepartments.map((d) =>
    d.nameEn.replace(' Department', '').trim()
  );

  const initialDept =
    DEPARTMENT_OPTIONS.find(
      (name) =>
        name.toLowerCase() === selectedDepartmentId?.toLowerCase() ||
        selectedDepartmentId === activeDepartments.find((d) => d.nameEn.startsWith(name))?.id
    ) || DEPARTMENT_OPTIONS[0];

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [checkingDuplicate, setCheckingDuplicate] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  // Step 1
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [studentClass, setStudentClass] = useState<string>('Class 8');
  const [section, setSection] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [email, setEmail] = useState('');

  // Step 2
  const [interests, setInterests] = useState<string[]>([]);
  const [preferredDepartment, setPreferredDepartment] = useState<string>(initialDept);

  // Step 3
  const [hasParticipated, setHasParticipated] = useState<boolean>(false);
  const [experienceDetails, setExperienceDetails] = useState('');
  const [motivation, setMotivation] = useState('');
  const [skillsToDevelop, setSkillsToDevelop] = useState('');

  // Step 4
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [guardianConsentConfirmed, setGuardianConsentConfirmed] = useState(false);

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleNext = async () => {
    setSubmitError('');
    if (step === 1) {
      const res = validateApplicationStep1({
        fullName,
        studentId,
        studentClass,
        section,
        contactNumber,
        email,
      });
      if (!res.valid) {
        setErrors(res.errors);
        return;
      }
      setErrors({});
      setCheckingDuplicate(true);
      try {
        const studentKey = computeStudentKey(studentClass, section, studentId);
        const existing = await fetchMemberRegistry(studentKey);
        const blockCheck = evaluateRegistrationBlock(existing);
        if (blockCheck.blocked) {
          if (existing?.status === 'approved' || existing?.status === 'pending') {
            await bindMemberSession(studentKey);
          }
          setSubmitError(
            lang === 'bn'
              ? blockCheck.messageBn || 'আপনি ইতিমধ্যেই অভিলাষের একজন সদস্য।'
              : blockCheck.messageEn || 'You are already a member of Avilash.'
          );
          return;
        }
        setStep(2);
      } catch (err) {
        // Proceed to next step if read check fails unexpectedly; final submit enforces DB transaction rules.
        setStep(2);
      } finally {
        setCheckingDuplicate(false);
      }
    } else if (step === 2) {
      const res = validateApplicationStep2(interests, preferredDepartment);
      if (!res.valid) {
        setErrors(res.errors);
        return;
      }
      setErrors({});
      setStep(3);
    } else if (step === 3) {
      const res = validateApplicationStep3(motivation, skillsToDevelop, experienceDetails);
      if (!res.valid) {
        setErrors(res.errors);
        return;
      }
      setErrors({});
      setStep(4);
    }
  };

  const handleSubmit = async () => {
    setSubmitError('');
    const res = validateApplicationStep4(consentAccepted, guardianConsentConfirmed);
    if (!res.valid) {
      setErrors(res.errors);
      return;
    }
    setErrors({});
    setSubmitting(true);

    const referenceNumber = generateReferenceNumber();
    try {
      const result = await submitMembershipApplication({
        referenceNumber,
        fullName,
        studentId,
        studentClass,
        section,
        contactNumber,
        email,
        interests,
        preferredDepartment,
        hasParticipated,
        experienceDetails,
        motivation,
        skillsToDevelop,
        consentAccepted: true,
        guardianConsentConfirmed: true,
      });
      await bindMemberSession(result.studentKey);
      setSubmittedRef(referenceNumber);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof DuplicateApplicationError) {
        setSubmitError(lang === 'bn' ? err.messageBn : err.messageEn);
        if (err.reason === 'already_member' || err.reason === 'already_pending') {
          await bindMemberSession(err.studentKey);
        }
      } else {
        setSubmitError(formatErrorForUser(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const stepLabels = [
    { num: 1, en: 'Personal Info', bn: 'ব্যক্তিগত তথ্য' },
    { num: 2, en: 'Interests', bn: 'আগ্রহের ক্ষেত্র' },
    { num: 3, en: 'Experience', bn: 'অভিজ্ঞতা ও লক্ষ্য' },
    { num: 4, en: 'Confirmation', bn: 'নিশ্চিতকরণ' },
  ];

  if (submittedRef) {
    return (
      <div className="relative z-10">
        <PageHeroBanner
          kicker={lang === 'bn' ? 'আবেদন গৃহীত হয়েছে' : 'Application Submitted'}
          title={lang === 'bn' ? 'অভিলাষে আপনার আবেদন সফলভাবে জমা হয়েছে' : 'Application Received'}
        />
        <div className="max-w-2xl mx-auto px-5 sm:px-8 py-16">
          <div className="bg-[#FCF9F2]/95 rulebook-outer-frame p-8 sm:p-12 text-center rounded-sm">
            <CheckCircle2 className="w-12 h-12 text-[#641E32] mx-auto mb-4" />
            <h2 className="text-2xl sm:text-3xl font-serif-display font-semibold text-[#3D1425]">
              {lang === 'bn' ? 'পর্যালোচনার জন্য অপেক্ষমাণ' : 'Pending Administrative Review'}
            </h2>
            <p className="mt-3 text-sm text-[#5A4A42] leading-relaxed">
              {lang === 'bn'
                ? 'আপনার সদস্যপদ আবেদনটি নিরাপদে সংরক্ষিত হয়েছে। কর্তৃপক্ষ যাচাই করার পর যোগাযোগ করবে। এটি স্বয়ংক্রিয় সদস্যপদ নিশ্চিতকরণ নয়।'
                : 'Your application has been saved securely in our database. Club administrators will review it and follow up regarding auditions. Membership is not automatically confirmed.'}
            </p>

            <div className="mt-7 py-5 px-6 bg-[#F3EAD7] border border-dashed border-[#7B1E13]/45 rounded-sm">
              <p className="text-xs text-[#7B1E13] uppercase tracking-widest mb-1">
                {lang === 'bn' ? 'আবেদন রেফারেন্স নম্বর' : 'Application Reference Number'}
              </p>
              <p className="text-2xl sm:text-3xl font-serif-display font-bold text-[#641E32] tabular-nums tracking-wider">
                {submittedRef}
              </p>
            </div>

            <RulebookDivider className="my-7" />

            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/rulebook')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#641E32] border border-[#7B1E13]/35 hover:bg-[#F3EAD7] rounded-md cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                {lang === 'bn' ? 'রুলবুক পড়ুন' : 'Read the Rulebook'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-6 py-2.5 text-sm font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md cursor-pointer"
              >
                {lang === 'bn' ? 'হোম পেজে ফিরুন' : 'Return Home'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!memberSessionLoading && memberSession?.status === 'approved') {
    return (
      <div className="relative z-10">
        <PageHeroBanner
          kicker={lang === 'bn' ? 'অনুমোদিত সদস্য' : 'Verified Member'}
          title={lang === 'bn' ? 'আপনি ইতিমধ্যেই অভিলাষের সদস্য।' : 'You are already a member of Avilash.'}
        />
        <div className="max-w-2xl mx-auto px-5 sm:px-8 py-16">
          <div className="bg-[#FCF9F2]/95 rulebook-outer-frame p-8 sm:p-12 text-center rounded-sm">
            <UserCheck className="w-12 h-12 text-[#1E523A] mx-auto mb-4" />
            <h2 className="text-2xl sm:text-3xl font-serif-display font-semibold text-[#3D1425]">
              {memberSession.displayName}
            </h2>
            <p className="mt-2 text-sm text-[#5A4A42] leading-relaxed">
              {lang === 'bn'
                ? 'আপনি ইতিমধ্যেই অভিলাষের সদস্য। একই শিক্ষার্থীর নামে পুনরায় আবেদন করা যাবে না।'
                : 'You are already a member of Avilash. Duplicate membership registrations are not permitted.'}
            </p>

            {memberSession.membershipId ? (
              <div className="mt-7 py-5 px-6 bg-[#F3EAD7] border border-dashed border-[#7B1E13]/45 rounded-sm">
                <p className="text-xs text-[#7B1E13] uppercase tracking-widest mb-1">
                  {lang === 'bn' ? 'সদস্যপদ আইডি' : 'Official Membership ID'}
                </p>
                <p className="text-xl sm:text-2xl font-mono font-bold text-[#641E32] tabular-nums tracking-wider">
                  {memberSession.membershipId}
                </p>
              </div>
            ) : null}

            <RulebookDivider className="my-7" />

            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/rulebook')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#641E32] border border-[#7B1E13]/35 hover:bg-[#F3EAD7] rounded-md cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                {lang === 'bn' ? 'রুলবুক পড়ুন' : 'Read the Rulebook'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-6 py-2.5 text-sm font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md cursor-pointer"
              >
                {lang === 'bn' ? 'হোম পেজে ফিরুন' : 'Return Home'}
              </button>
            </div>

            <button
              type="button"
              onClick={clearMemberSession}
              className="mt-6 text-xs text-[#5A4A42] hover:text-[#641E32] underline underline-offset-4 cursor-pointer"
            >
              {lang === 'bn' ? 'আপনি নন? অন্য শিক্ষার্থী হিসেবে আবেদন করুন' : 'Not you? Switch Student'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!memberSessionLoading && memberSession?.status === 'pending') {
    return (
      <div className="relative z-10">
        <PageHeroBanner
          kicker={lang === 'bn' ? 'আবেদন পর্যালোচনাধীন' : 'Application Under Review'}
          title={lang === 'bn' ? 'আপনার আবেদন ইতিমধ্যেই জমা রয়েছে' : 'Application Pending Review'}
        />
        <div className="max-w-2xl mx-auto px-5 sm:px-8 py-16">
          <div className="bg-[#FCF9F2]/95 rulebook-outer-frame p-8 sm:p-12 text-center rounded-sm">
            <Clock className="w-12 h-12 text-[#8C6415] mx-auto mb-4" />
            <h2 className="text-2xl font-serif-display font-semibold text-[#3D1425]">
              {memberSession.displayName || (lang === 'bn' ? 'আবেদনকারী' : 'Applicant')}
            </h2>
            <p className="mt-3 text-sm text-[#5A4A42] leading-relaxed">
              {lang === 'bn'
                ? 'এই শিক্ষার্থীর একটি সদস্যপদ আবেদন ইতিমধ্যেই পর্যালোচনার জন্য অপেক্ষমাণ রয়েছে। অনুমোদনের পর আপনার নাম নেভিগেশন বারে দেখা যাবে।'
                : 'A membership application for this student is already awaiting administrative review. Once approved by an administrator, your display name will appear in place of the Become a Member button.'}
            </p>
            <RulebookDivider className="my-7" />
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-6 py-2.5 text-sm font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md cursor-pointer"
              >
                {lang === 'bn' ? 'হোম পেজে ফিরুন' : 'Return Home'}
              </button>
            </div>
            <button
              type="button"
              onClick={clearMemberSession}
              className="mt-6 text-xs text-[#5A4A42] hover:text-[#641E32] underline underline-offset-4 cursor-pointer"
            >
              {lang === 'bn' ? 'ভিন্ন শিক্ষার্থী আইডি ব্যবহার করুন' : 'Use a different student ID'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (
    !memberSessionLoading &&
    memberSession &&
    (memberSession.status === 'rejected' || memberSession.status === 'removed') &&
    !memberSession.allowReapply
  ) {
    return (
      <div className="relative z-10">
        <PageHeroBanner
          kicker={lang === 'bn' ? 'আবেদন সীমাবদ্ধ' : 'Registration Restricted'}
          title={
            memberSession.status === 'removed'
              ? lang === 'bn'
                ? 'সদস্যপদ নিষ্ক্রিয় করা হয়েছে'
                : 'Membership Previously Removed'
              : lang === 'bn'
              ? 'পূর্ববর্তী আবেদন অনুমোদিত হয়নি'
              : 'Previous Application Not Approved'
          }
        />
        <div className="max-w-2xl mx-auto px-5 sm:px-8 py-16">
          <div className="bg-[#FCF9F2]/95 rulebook-outer-frame p-8 sm:p-12 text-center rounded-sm">
            <ShieldAlert className="w-12 h-12 text-[#7B1E13] mx-auto mb-4" />
            <p className="text-sm text-[#5A4A42] leading-relaxed">
              {memberSession.status === 'removed'
                ? lang === 'bn'
                  ? 'এই শিক্ষার্থীর সদস্যপদ রেকর্ড পূর্বের কারণে অপসারণ করা হয়েছে। পুনরায় আবেদন করতে অনুগ্রহ করে অভিলাষ কর্তৃপক্ষের সাথে যোগাযোগ করুন।'
                  : 'This student has a previous membership record that was removed by an administrator. Please contact Avilash administration if you need permission to re-apply.'
                : lang === 'bn'
                ? 'এই শিক্ষার্থীর পূর্ববর্তী আবেদনটি বর্তমানে পুনরায় জমা দেওয়ার জন্য উন্মুক্ত নয়। অনুগ্রহ করে অভিলাষ কর্তৃপক্ষের সাথে যোগাযোগ করুন।'
                : 'A previous membership application for this student is not currently permitted to re-apply. Please contact Avilash administration for further assistance.'}
            </p>
            <RulebookDivider className="my-7" />
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="px-5 py-2.5 text-sm font-medium text-[#641E32] border border-[#7B1E13]/35 hover:bg-[#F3EAD7] rounded-md cursor-pointer"
              >
                {lang === 'bn' ? 'যোগাযোগ করুন' : 'Contact Administration'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-6 py-2.5 text-sm font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md cursor-pointer"
              >
                {lang === 'bn' ? 'হোম পেজে ফিরুন' : 'Return Home'}
              </button>
            </div>
            <button
              type="button"
              onClick={clearMemberSession}
              className="mt-6 text-xs text-[#5A4A42] hover:text-[#641E32] underline underline-offset-4 cursor-pointer"
            >
              {lang === 'bn' ? 'ভিন্ন শিক্ষার্থী আইডি ব্যবহার করুন' : 'Use a different student ID'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10">
      <PageHeroBanner
        kicker={lang === 'bn' ? 'সদস্যপদ আবেদন' : 'Online Membership Admission'}
        title={lang === 'bn' ? 'অভিলাষের অংশ হোন' : 'Become a Part of Avilash'}
        subtitle={
          lang === 'bn'
            ? 'প্রতিটি প্রতিভারই একটি সুযোগ প্রাপ্য। আজই আপনার সাংস্কৃতিক যাত্রা শুরু করুন।'
            : 'Every talent deserves an opportunity. Start your cultural journey with us.'
        }
      />

      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-14">
        {/* Privacy Note */}
        <div className="mb-6 flex items-start gap-2.5 bg-[#F3EAD7]/90 border border-[#7B1E13]/25 px-4 py-3 rounded-sm text-xs text-[#3D1425]">
          <ShieldAlert className="w-4 h-4 text-[#641E32] shrink-0 mt-0.5" />
          <p>
            {lang === 'bn'
              ? 'শিক্ষার্থীদের ব্যক্তিগত তথ্য সম্পূর্ণ গোপন রাখা হয় এবং কেবল অনুমোদিত অ্যাডমিনদের জন্য সংরক্ষিত। অভিভাবক ও বিদ্যালয়ের নীতিমালা অনুযায়ী আবেদন করুন।'
              : 'Student information is kept strictly private and visible only to authorized Avilash administrators. Please submit with guardian and school awareness.'}
          </p>
        </div>

        {memberSession &&
        (memberSession.status === 'rejected' || memberSession.status === 'removed') &&
        memberSession.allowReapply ? (
          <div className="mb-6 flex items-start gap-2.5 bg-[#1E523A]/10 border border-[#1E523A]/30 px-4 py-3 rounded-sm text-xs text-[#1E523A]">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <p>
              {lang === 'bn'
                ? 'অ্যাডমিন কর্তৃপক্ষ আপনাকে পুনরায় আবেদন করার অনুমতি দিয়েছেন। অনুগ্রহ করে নিচের ফর্মটি সঠিকভাবে পূরণ করুন।'
                : 'An administrator has granted permission for this student to submit a new membership application. Please complete the form below.'}
            </p>
          </div>
        ) : null}

        {/* Stepper */}
        <div
          className="grid grid-cols-4 gap-2 mb-6 bg-[#FCF9F2]/90 px-3 py-1 rounded-sm border border-[#7B1E13]/15"
          role="list"
          aria-label="Application steps"
        >
          {stepLabels.map((s) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <div
                key={s.num}
                className={`text-center py-2.5 px-1 border-b-2 transition-colors ${
                  active
                    ? 'border-[#641E32] text-[#641E32]'
                    : done
                    ? 'border-[#C6A15B] text-[#3D1425]'
                    : 'border-[#7B1E13]/20 text-[#5A4A42]/60'
                }`}
              >
                <p className="text-[11px] tabular-nums font-semibold">0{s.num}</p>
                <p className="text-xs font-medium truncate">
                  {lang === 'bn' ? s.bn : s.en}
                </p>
              </div>
            );
          })}
        </div>

        {/* Form Frame */}
        <div className="bg-[#FCF9F2]/95 border border-[#7B1E13]/30 rounded-sm overflow-hidden">
          <RulebookChapterHeader
            title={`${lang === 'bn' ? 'ধাপ' : 'Step'} ${step}: ${
              lang === 'bn' ? stepLabels[step - 1].bn : stepLabels[step - 1].en
            }`}
            meta={`${step} / 4`}
          />

          <div className="p-6 sm:p-8 space-y-5">
            {submitError ? (
              <p className="text-xs text-[#7B1E13] bg-[#7B1E13]/10 border border-[#7B1E13]/30 px-4 py-3 rounded-md">
                {submitError}
              </p>
            ) : null}

            {/* STEP 1 */}
            {step === 1 ? (
              <div className="space-y-4">
                <div>
                  <label htmlFor="app-name" className="block text-xs font-semibold text-[#3D1425] mb-1.5">
                    {lang === 'bn' ? 'পূর্ণ নাম *' : 'Full Name *'}
                  </label>
                  <input
                    id="app-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    maxLength={120}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                    placeholder={lang === 'bn' ? 'আপনার পূর্ণ নাম লিখুন' : 'Enter your full name'}
                  />
                  {errors.fullName ? (
                    <p className="text-xs text-[#7B1E13] mt-1">{errors.fullName}</p>
                  ) : null}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="app-id" className="block text-xs font-semibold text-[#3D1425] mb-1.5">
                      {lang === 'bn' ? 'রোল / শিক্ষার্থী আইডি *' : 'Student ID / Roll *'}
                    </label>
                    <input
                      id="app-id"
                      type="text"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      maxLength={40}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                    />
                    {errors.studentId ? (
                      <p className="text-xs text-[#7B1E13] mt-1">{errors.studentId}</p>
                    ) : null}
                  </div>

                  <div>
                    <label htmlFor="app-class" className="block text-xs font-semibold text-[#3D1425] mb-1.5">
                      {lang === 'bn' ? 'শ্রেণি *' : 'Class *'}
                    </label>
                    <select
                      id="app-class"
                      value={studentClass}
                      onChange={(e) => setStudentClass(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                    >
                      {ALLOWED_CLASSES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="app-section" className="block text-xs font-semibold text-[#3D1425] mb-1.5">
                      {lang === 'bn' ? 'শাখা / শিফট *' : 'Section *'}
                    </label>
                    <input
                      id="app-section"
                      type="text"
                      value={section}
                      onChange={(e) => setSection(e.target.value)}
                      maxLength={20}
                      placeholder="A / Morning"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                    />
                    {errors.section ? (
                      <p className="text-xs text-[#7B1E13] mt-1">{errors.section}</p>
                    ) : null}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="app-phone" className="block text-xs font-semibold text-[#3D1425] mb-1.5">
                      {lang === 'bn' ? 'যোগাযোগ নম্বর (অভিভাবক/শিক্ষার্থী) *' : 'Contact Number *'}
                    </label>
                    <input
                      id="app-phone"
                      type="tel"
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      maxLength={24}
                      placeholder="01XXXXXXXXX"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                    />
                    {errors.contactNumber ? (
                      <p className="text-xs text-[#7B1E13] mt-1">{errors.contactNumber}</p>
                    ) : null}
                  </div>
                  <div>
                    <label htmlFor="app-email" className="block text-xs font-semibold text-[#3D1425] mb-1.5">
                      {lang === 'bn' ? 'ইমেইল (ঐচ্ছিক)' : 'Email Address (Optional)'}
                    </label>
                    <input
                      id="app-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      maxLength={180}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                    />
                    {errors.email ? (
                      <p className="text-xs text-[#7B1E13] mt-1">{errors.email}</p>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}

            {/* STEP 2 */}
            {step === 2 ? (
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-semibold text-[#3D1425] mb-3">
                    {lang === 'bn'
                      ? 'আপনার সাংস্কৃতিক আগ্রহের ক্ষেত্র নির্বাচন করুন (একাধিক হতে পারে) *'
                      : 'Select your cultural interests (choose one or more) *'}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {ALLOWED_INTERESTS.map((interest) => {
                      const active = interests.includes(interest);
                      return (
                        <button
                          key={interest}
                          type="button"
                          onClick={() => toggleInterest(interest)}
                          aria-pressed={active}
                          className={`px-3.5 py-2.5 text-sm font-medium rounded-md border text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#641E32] text-[#F8F3E9] border-[#641E32]'
                              : 'bg-white text-[#3D1425] border-[#7B1E13]/25 hover:border-[#641E32]'
                          }`}
                        >
                          {interest}
                        </button>
                      );
                    })}
                  </div>
                  {errors.interests ? (
                    <p className="text-xs text-[#7B1E13] mt-2">{errors.interests}</p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="app-dept" className="block text-xs font-semibold text-[#3D1425] mb-1.5">
                    {lang === 'bn' ? 'পছন্দের বিভাগ *' : 'Preferred Department *'}
                  </label>
                  <select
                    id="app-dept"
                    value={preferredDepartment}
                    onChange={(e) => setPreferredDepartment(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                  >
                    {DEPARTMENT_OPTIONS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                  {errors.preferredDepartment ? (
                    <p className="text-xs text-[#7B1E13] mt-1">{errors.preferredDepartment}</p>
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* STEP 3 */}
            {step === 3 ? (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-semibold text-[#3D1425] mb-2">
                    {lang === 'bn'
                      ? 'আপনি কি পূর্বে কোনো সাংস্কৃতিক অনুষ্ঠানে অংশগ্রহণ করেছেন?'
                      : 'Have you participated in any cultural activities before?'}
                  </p>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setHasParticipated(true)}
                      className={`px-5 py-2 text-sm font-medium rounded-md border cursor-pointer ${
                        hasParticipated
                          ? 'bg-[#641E32] text-[#F8F3E9] border-[#641E32]'
                          : 'bg-white text-[#3D1425] border-[#7B1E13]/25'
                      }`}
                    >
                      {lang === 'bn' ? 'হ্যাঁ' : 'Yes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setHasParticipated(false)}
                      className={`px-5 py-2 text-sm font-medium rounded-md border cursor-pointer ${
                        !hasParticipated
                          ? 'bg-[#641E32] text-[#F8F3E9] border-[#641E32]'
                          : 'bg-white text-[#3D1425] border-[#7B1E13]/25'
                      }`}
                    >
                      {lang === 'bn' ? 'না' : 'No'}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="app-exp" className="block text-xs font-semibold text-[#3D1425] mb-1.5">
                    {lang === 'bn'
                      ? 'পূর্বের অভিজ্ঞতা (যদি থাকে)'
                      : 'Previous Experience Details (Optional)'}
                  </label>
                  <textarea
                    id="app-exp"
                    rows={3}
                    value={experienceDetails}
                    onChange={(e) => setExperienceDetails(e.target.value)}
                    maxLength={1200}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                  />
                </div>

                <div>
                  <label htmlFor="app-motivation" className="block text-xs font-semibold text-[#3D1425] mb-1.5">
                    {lang === 'bn'
                      ? 'কেন অভিলাষে যোগ দিতে চান? *'
                      : 'Why do you want to join Avilash? *'}
                  </label>
                  <textarea
                    id="app-motivation"
                    rows={3}
                    value={motivation}
                    onChange={(e) => setMotivation(e.target.value)}
                    maxLength={1200}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                  />
                  {errors.motivation ? (
                    <p className="text-xs text-[#7B1E13] mt-1">{errors.motivation}</p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="app-skills" className="block text-xs font-semibold text-[#3D1425] mb-1.5">
                    {lang === 'bn'
                      ? 'কোন দক্ষতাগুলো বিকাশ করতে চান? *'
                      : 'What skills do you want to develop? *'}
                  </label>
                  <textarea
                    id="app-skills"
                    rows={2}
                    value={skillsToDevelop}
                    onChange={(e) => setSkillsToDevelop(e.target.value)}
                    maxLength={600}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                  />
                  {errors.skillsToDevelop ? (
                    <p className="text-xs text-[#7B1E13] mt-1">{errors.skillsToDevelop}</p>
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* STEP 4: Review & Consent */}
            {step === 4 ? (
              <div className="space-y-5">
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 bg-[#F3EAD7]/70 p-5 rounded-sm border border-[#7B1E13]/20 text-sm">
                  <div>
                    <dt className="text-xs text-[#7B1E13]">Full Name</dt>
                    <dd className="font-semibold text-[#202020]">{fullName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#7B1E13]">Student ID / Class / Section</dt>
                    <dd className="font-semibold text-[#202020]">
                      {studentId} · {studentClass} ({section})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#7B1E13]">Contact Number</dt>
                    <dd className="font-semibold text-[#202020]">{contactNumber}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#7B1E13]">Preferred Department</dt>
                    <dd className="font-semibold text-[#202020]">{preferredDepartment}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-[#7B1E13]">Interests</dt>
                    <dd className="text-[#202020]">{interests.join(', ')}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-[#7B1E13]">Motivation</dt>
                    <dd className="text-[#4A3B35]">{motivation}</dd>
                  </div>
                </dl>

                <div className="space-y-3 pt-2">
                  <label className="flex items-start gap-2.5 text-sm text-[#202020] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentAccepted}
                      onChange={(e) => setConsentAccepted(e.target.checked)}
                      className="mt-1 accent-[#641E32]"
                    />
                    <span>
                      {lang === 'bn'
                        ? 'আমি অভিলাষ সাংস্কৃতিক ক্লাবের অফিসিয়াল রুলবুক ও শৃঙ্খলা নীতিমালা মেনে চলতে সম্মত।'
                        : 'I agree to read and uphold the official Avilash Cultural Club Rulebook and conduct guidelines.'}
                    </span>
                  </label>
                  {errors.consentAccepted ? (
                    <p className="text-xs text-[#7B1E13]">{errors.consentAccepted}</p>
                  ) : null}

                  <label className="flex items-start gap-2.5 text-sm text-[#202020] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={guardianConsentConfirmed}
                      onChange={(e) => setGuardianConsentConfirmed(e.target.checked)}
                      className="mt-1 accent-[#641E32]"
                    />
                    <span>
                      {lang === 'bn'
                        ? 'আমি নিশ্চিত করছি যে এই আবেদনটি অভিভাবকের অবগতি ও বিদ্যালয়ের নীতিমালা অনুযায়ী জমা দেওয়া হচ্ছে।'
                        : 'I confirm that this student application is submitted with guardian awareness and school consent guidelines.'}
                    </span>
                  </label>
                  {errors.guardianConsentConfirmed ? (
                    <p className="text-xs text-[#7B1E13]">{errors.guardianConsentConfirmed}</p>
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* Navigation Buttons */}
            <div className="pt-5 border-t border-[#7B1E13]/15 flex items-center justify-between gap-4">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setErrors({});
                    setStep((prev) => (prev - 1) as 1 | 2 | 3 | 4);
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#F3EAD7] rounded-md cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  {lang === 'bn' ? 'পূর্ববর্তী' : 'Back'}
                </button>
              ) : (
                <div />
              )}

              {step < 4 ? (
                <button
                  type="button"
                  disabled={checkingDuplicate}
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 text-sm font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-60 rounded-md cursor-pointer"
                >
                  {checkingDuplicate
                    ? lang === 'bn'
                      ? 'যাচাই করা হচ্ছে...'
                      : 'Checking...'
                    : lang === 'bn'
                    ? 'পরবর্তী ধাপ'
                    : 'Continue'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmit}
                  className="inline-flex items-center gap-2 px-7 py-2.5 text-sm font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-60 rounded-md cursor-pointer"
                >
                  {submitting
                    ? lang === 'bn'
                      ? 'জমা দেওয়া হচ্ছে...'
                      : 'Submitting...'
                    : lang === 'bn'
                    ? 'আবেদন জমা দিন'
                    : 'Submit Application'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
