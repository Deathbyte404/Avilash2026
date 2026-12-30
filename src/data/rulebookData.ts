export interface RuleChapter {
  id: string;
  chapterBn: string;
  chapterEn: string;
  rangeBn: string;
  rules: { numBn: string; numEn: number; textBn: string; textEn: string }[];
}

export const RULEBOOK_PDF_URL = '/assets/aistudio/Abhilash_Sanskritik_Club_Rulebook_643c2fc4.pdf';

export const RULEBOOK_PLEDGE = {
  titleBn: 'অভিলাষ সাংস্কৃতিক ক্লাবের মূল অঙ্গীকার',
  titleEn: 'Core Pledge of Avilash Cultural Club',
  quoteBn: '"আমরা একে অপরকে হারানোর জন্য নয়, একে অপরের প্রতিভাকে এগিয়ে নেওয়ার জন্য একসাথে কাজ করি।"',
  quoteEn: '"We work together not to defeat one another, but to lift each other\'s talents forward."',
  pillarsBn: 'সংস্কৃতি • ঐক্য • শৃঙ্খলা • ন্যায়বিচার',
  pillarsEn: 'Culture • Unity • Discipline • Justice',
};

export const RULEBOOK_INTRO = {
  titleBn: 'অভিলাষ সাংস্কৃতিক ক্লাব',
  subtitleBn: 'অফিসিয়াল পকেট রুলবুক ও পরিচালন নির্দেশিকা',
  mottoBn: 'সংস্কৃতি • শৃঙ্খলা • সৌহার্দ্য • ন্যায়বিচার',
  titleEn: 'Avilash Cultural Club',
  subtitleEn: 'Official Pocket Rulebook & Operating Guidelines',
  mottoEn: 'Culture • Discipline • Harmony • Justice',
};

export const RULEBOOK_CHAPTERS: RuleChapter[] = [
  {
    id: 'chapter-0',
    chapterBn: 'অধ্যায় ০: প্রাথমিক বিধান, পদত্যাগ ও শাস্তিনীতি',
    chapterEn: 'Chapter 0: Fundamental Provisions, Resignation & Discipline Policy',
    rangeBn: 'বিধান ১–২',
    rules: [
      {
        numBn: '১',
        numEn: 1,
        textBn:
          'স্বেচ্ছায় সদস্যপদ ত্যাগ: কোনো সাধারণ সদস্য ক্লাব ত্যাগ করতে চাইলে তাকে অবশ্যই উপযুক্ত ও গ্রহণযোগ্য কারণ (Valid Reason) দর্শাতে হবে। তবে ক্লাবের বিশেষ দায়িত্বপ্রাপ্ত কর্মকর্তা বা নির্দিষ্ট পদবির সদস্যদের ক্ষেত্রে হুট করে স্বেচ্ছায় বের হওয়া প্রযোজ্য নয়; তাদের ক্ষেত্রে আনুষ্ঠানিকভাবে দায়িত্ব হস্তান্তর ও বিশেষ প্রশাসনিক অনুমোদনের প্রয়োজন হবে।',
        textEn:
          'Voluntary resignation: Any general member wishing to leave must provide a valid reason. Office-bearers or members holding assigned responsibilities must complete a formal handover and receive administrative approval.',
      },
      {
        numBn: '২',
        numEn: 2,
        textBn:
          'গণতান্ত্রিক পদ্ধতিতে বহিষ্কার: কোনো সদস্যের বিরুদ্ধে গুরুতর শৃঙ্খলাভঙ্গ বা অন্যায়ের প্রমাণ থাকলে, সম্পূর্ণ গণতান্ত্রিক উপায়ে ক্লাবের সর্বসম্মতিক্রমে তাকে স্থায়ী বা সাময়িক বহিষ্কার করা যাবে।',
        textEn:
          'Democratic suspension/expulsion: In cases of proven serious misconduct, disciplinary action up to temporary or permanent suspension may be taken through a fair democratic process.',
      },
      {
        numBn: '৩',
        numEn: 3,
        textBn:
          'শৃঙ্খলাভঙ্গ ও শান্তিমূলক ব্যবস্থা: ক্লাবের যেকোনো নিয়ম অমান্য বা বিশৃঙ্খলা সৃষ্টি করলে গণতান্ত্রিক উপায়ে পরিস্থিতি বিবেচনা করে পদক্ষেপ নেওয়া হবে। অপরাধের মাত্রা বিবেচনা করে সর্বনিম্ন ২০ টাকা জরিমানা থেকে শুরু করে সর্বোচ্চ ক্লাব থেকে স্থায়ী বহিষ্কার পর্যন্ত ব্যবস্থা বলবৎ থাকবে। এই বিচার প্রক্রিয়া সবার জন্য সমভাবে প্রযোজ্য।',
        textEn:
          'Disciplinary measures apply equally to general members and leadership alike, evaluated proportionally and democratically in accordance with club policy.',
      },
    ],
  },
  {
    id: 'chapter-1',
    chapterBn: 'অধ্যায় ১: আচরণ ও পারস্পরিক সম্মান',
    chapterEn: 'Chapter 1: Conduct & Mutual Respect',
    rangeBn: 'নিয়ম ১–১১',
    rules: [
      { numBn: '১', numEn: 1, textBn: 'প্রত্যেক সদস্যকে অন্য সদস্যের প্রতি সম্মানজনক আচরণ করতে হবে।', textEn: 'Every member must treat fellow members with respect.' },
      { numBn: '২', numEn: 2, textBn: 'ক্লাবের কোনো সদস্যের সঙ্গে মারামারি বা উগ্র আচরণ করা যাবে না।', textEn: 'Physical fights or aggressive behavior toward any member are strictly prohibited.' },
      { numBn: '৩', numEn: 3, textBn: 'কোনো ধরনের শারীরিক আক্রমণ, ধাক্কাধাক্কি বা ভয় দেখানো সম্পূর্ণ নিষিদ্ধ।', textEn: 'Any physical assault, pushing, or intimidation is completely forbidden.' },
      { numBn: '৪', numEn: 4, textBn: 'মতের অমিল হলে শান্তভাবে আলোচনা করে সমাধান করতে হবে।', textEn: 'Differences of opinion must be resolved calmly through dialogue.' },
      { numBn: '৫', numEn: 5, textBn: 'রাগের মাথায় কাউকে কটু বা অপমানজনক কথা বলা যাবে না।', textEn: 'Never speak harsh or insulting words to anyone in anger.' },
      { numBn: '৬', numEn: 6, textBn: 'কারও ব্যক্তিগত দুর্বলতা নিয়ে উপহাস করা যাবে না।', textEn: 'Never mock or ridicule anyone’s personal weaknesses.' },
      { numBn: '৭', numEn: 7, textBn: 'কারও চেহারা, কণ্ঠস্বর, পোশাক বা শারীরিক বৈশিষ্ট্য নিয়ে বিদ্রূপ করা যাবে না।', textEn: 'Never tease anyone about appearance, voice, attire, or physical traits.' },
      { numBn: '৮', numEn: 8, textBn: 'কোনো সদস্যকে ইচ্ছাকৃতভাবে একঘরে করা যাবে না।', textEn: 'No member may be intentionally excluded or isolated.' },
      { numBn: '৯', numEn: 9, textBn: 'নতুন সদস্যদের সঙ্গে আন্তরিক ও বন্ধুত্বপূর্ণ আচরণ করতে হবে।', textEn: 'Welcome and treat new members warmly and hospitably.' },
      { numBn: '১০', numEn: 10, textBn: 'প্রত্যেক সদস্যের মতামত প্রকাশের সমান সুযোগ থাকতে হবে।', textEn: 'Every member must have an equal opportunity to express their views.' },
      { numBn: '১১', numEn: 11, textBn: 'অন্যের কথা বলার সময় মাঝখানে অযথা বাধা দেওয়া যাবে না।', textEn: 'Do not interrupt others unnecessarily while they are speaking.' },
    ],
  },
  {
    id: 'chapter-2',
    chapterBn: 'অধ্যায় ২: ঝগড়া, বিরোধ ও শৃঙ্খলা',
    chapterEn: 'Chapter 2: Conflict Resolution & Discipline',
    rangeBn: 'নিয়ম ১২–২২',
    rules: [
      { numBn: '১২', numEn: 12, textBn: 'ব্যক্তিগত ঝগড়া বা ব্যক্তিগত শত্রুতা ক্লাবের কার্যক্রমে নিয়ে আসা যাবে না।', textEn: 'Personal quarrels or rivalries must not be brought into club activities.' },
      { numBn: '১৩', numEn: 13, textBn: 'সদস্যদের মধ্যে বিরোধ তৈরি হলে তা শান্তভাবে মেটানোর চেষ্টা করতে হবে।', textEn: 'Strive to settle disputes between members peacefully.' },
      { numBn: '১৪', numEn: 14, textBn: 'ঝগড়ার সময় অন্য সদস্যদের পক্ষ নিয়ে ক্লাবের ভেতরে দলাদলি করা যাবে না।', textEn: 'Do not form factions or take divisive sides during conflicts.' },
      { numBn: '১৫', numEn: 15, textBn: 'কোনো উপযুক্ত ভিত্তি ছাড়া কারও বিরুদ্ধে মিথ্যা অভিযোগ করা যাবে না।', textEn: 'Never make baseless or false accusations against any member.' },
      { numBn: '১৬', numEn: 16, textBn: 'কেবল গুজব শুনে কাউকে দোষী সাব্যস্ত করা যাবে না।', textEn: 'Do not judge or declare someone guilty based on rumors alone.' },
      { numBn: '১৭', numEn: 17, textBn: 'কারও বিরুদ্ধে অভিযোগ থাকলে প্রমাণ ও সংশ্লিষ্ট ব্যক্তির বক্তব্য বিবেচনা করতে হবে।', textEn: 'When complaints arise, review both evidence and the involved member’s statement.' },
    ],
  },
  {
    id: 'chapter-3',
    chapterBn: 'অধ্যায় ৩: গোপনীয়তা ও ক্লাবের অভ্যন্তরীণ বিষয়',
    chapterEn: 'Chapter 3: Confidentiality & Internal Affairs',
    rangeBn: 'নিয়ম ২৩–৩৩',
    rules: [
      { numBn: '২৩', numEn: 23, textBn: 'ক্লাবের গোপনীয় ও অভ্যন্তরীণ আলোচনা অনুমতি ছাড়া বাইরে প্রকাশ করা যাবে না।', textEn: 'Confidential internal club discussions must not be shared externally without permission.' },
      { numBn: '২৪', numEn: 24, textBn: 'অন্য সদস্যের ব্যক্তিগত বার্তা অনুমতি ছাড়া জনসমক্ষে আনা যাবে না।', textEn: 'Private messages of fellow members must never be made public without consent.' },
      { numBn: '২৫', numEn: 25, textBn: 'ক্লাবের ব্যক্তিগত স্ক্রিনশট অনুমতি ছাড়া কোথাও শেয়ার করা নিষিদ্ধ।', textEn: 'Sharing internal club screenshots without permission is prohibited.' },
      { numBn: '২৬', numEn: 26, textBn: 'কারও ব্যক্তিগত গোপন তথ্য অন্যের কাছে প্রকাশ করা যাবে না।', textEn: 'Never disclose another member’s private personal information.' },
      { numBn: '২৯', numEn: 29, textBn: 'ক্লাবের কোনো সদস্যের ব্যক্তিগত ছবি অনুমতি ছাড়া পোস্ট করা যাবে না।', textEn: 'Do not post any member’s personal photo without their consent.' },
      { numBn: '৩০', numEn: 30, textBn: 'গোপনীয়তার নিয়ম সকল পদের সদস্যদের জন্য সমভাবে প্রযোজ্য হবে।', textEn: 'Privacy rules apply equally to members of every rank and role.' },
      { numBn: '৩১', numEn: 31, textBn: 'ক্লাবের সকল গুরুত্বপূর্ণ সিদ্ধান্ত সাধারণ সদস্যদের স্পষ্ট জানাতে হবে।', textEn: 'All major club decisions must be communicated transparently to general members.' },
      { numBn: '৩২', numEn: 32, textBn: 'সদস্যদের ব্যক্তিগত তথ্য কেবল ক্লাবের প্রয়োজনেই ব্যবহৃত হতে পারবে।', textEn: 'Member personal data may only be used for official club purposes.' },
      { numBn: '৩৩', numEn: 33, textBn: 'হয়রানি বা অন্যায়ের অভিযোগ প্রয়োজনানুসারে অভিভাবক বা কর্তৃপক্ষকে জানানো যাবে।', textEn: 'Reports of harassment or injustice may be escalated to guardians or school authorities when needed.' },
    ],
  },
  {
    id: 'chapter-4',
    chapterBn: 'অধ্যায় ৪: বাইরের বিতর্ক ও সামাজিক আচরণ',
    chapterEn: 'Chapter 4: External Conduct & Social Responsibility',
    rangeBn: 'নিয়ম ৩৪–৪৪',
    rules: [
      { numBn: '৩৪', numEn: 34, textBn: 'কোনো সদস্যের ব্যক্তিগত বক্তব্যকে পুরো ক্লাবের মতামত হিসেবে প্রকাশ করা যাবে না।', textEn: 'Personal statements must not be presented as the official stance of Avilash.' },
      { numBn: '৩৫', numEn: 35, textBn: 'বাইরের মানুষের সাথে কটু আচরণ বা ঝগড়া করে ক্লাবের সুনাম নষ্ট করা যাবে না।', textEn: 'Do not harm the club’s reputation through rudeness or conflict with outsiders.' },
      { numBn: '৩৭', numEn: 37, textBn: 'যেকোনো প্রতিযোগিতায় প্রতিপক্ষ দলের বিরুদ্ধে বিদ্বেষ ছড়ানো যাবে না।', textEn: 'Maintain sportsmanship; never spread hostility against opposing teams.' },
      { numBn: '৩৮', numEn: 38, textBn: 'ক্লাবের নাম ব্যবহার করে নিজের ব্যক্তিগত স্বার্থ বা প্রতিশোধ নেওয়া যাবে না।', textEn: 'Never misuse the club’s name for personal gain or retaliation.' },
      { numBn: '৪০', numEn: 40, textBn: 'ভুল তথ্য বা বিভ্রান্তিকর বার্তা দিয়ে ক্লাবের প্রচারণা চালানো যাবে না।', textEn: 'Do not promote the club using false or misleading information.' },
      { numBn: '৪২', numEn: 42, textBn: 'অন্যের মতাদর্শ বা বিশ্বাসের প্রতি সর্বদা সম্মান বজায় রাখতে হবে।', textEn: 'Always respect the beliefs and perspectives of others.' },
      { numBn: '৪৩', numEn: 43, textBn: 'বাইরের কোনো বিরোধে ক্লাবের নাম জড়ানোর আগে পরিচালনা পর্ষদকে জানাতে হবে।', textEn: 'Inform the executive committee before involving the club’s name in any external dispute.' },
    ],
  },
  {
    id: 'chapter-5',
    chapterBn: 'অধ্যায় ৫: নেতৃত্ব ও দায়িত্ব',
    chapterEn: 'Chapter 5: Leadership & Accountability',
    rangeBn: 'নিয়ম ৪৫–৫৫',
    rules: [
      { numBn: '৪৫', numEn: 45, textBn: 'ক্লাবের দায়িত্বশীল নেতাদের সাধারণ সদস্যদের সাথে সর্বদাই ন্যায় আচরণ করতে হবে।', textEn: 'Club leaders must always act fairly toward general members.' },
      { numBn: '৪৬', numEn: 46, textBn: 'কোনো নেতা তার পদবি ব্যবহার করে সদস্যদের ভয়ভীতি প্রদর্শন করতে পারবেন না।', textEn: 'No leader may misuse their position to intimidate members.' },
      { numBn: '৪৭', numEn: 47, textBn: 'নেতৃত্ব মানে দায়িত্ব পালন ও সেবা প্রদান, কোনো কর্তৃত্ব দেখানো নয়।', textEn: 'Leadership means responsibility and service, not exercising dominance.' },
      { numBn: '৪৮', numEn: 48, textBn: 'গুরুত্বপূর্ণ যেকোনো সিদ্ধান্তে সাধারণ সদস্যদের যৌক্তিক মতামত গ্রহণ করা উচিত।', textEn: 'Major decisions should incorporate thoughtful input from general members.' },
      { numBn: '৪৯', numEn: 49, textBn: 'দায়িত্ব বণ্টনের ক্ষেত্রে যোগ্যতা, দক্ষতা ও সময়কে প্রাধান্য দিতে হবে।', textEn: 'Assign duties fairly based on capability, skill, and availability.' },
      { numBn: '৫১', numEn: 51, textBn: 'প্রতিটি দায়িত্বপ্রাপ্ত সদস্যকে নিজ কাজের স্বচ্ছ হিসাব নিশ্চিত করতে হবে।', textEn: 'Every office-bearer must maintain transparent accountability for their work.' },
      { numBn: '৫২', numEn: 52, textBn: 'কোনো নেতা ভুল করলে তাকেও নিয়ম অনুযায়ী জবাবদিহি করতে হবে।', textEn: 'Leaders are equally accountable under the same rules when mistakes occur.' },
      { numBn: '৫৩', numEn: 53, textBn: 'নেতৃত্ব পরিবর্তন ও নতুন পদ বণ্টনের প্রক্রিয়া সম্পূর্ণ স্বচ্ছ হতে হবে।', textEn: 'Transitions in leadership and role assignments must be fully transparent.' },
    ],
  },
  {
    id: 'chapter-6',
    chapterBn: 'অধ্যায় ৬: সময়ানুবর্তিতা ও কার্যক্রম',
    chapterEn: 'Chapter 6: Punctuality & Club Activities',
    rangeBn: 'নিয়ম ৫৬–৬৬',
    rules: [
      { numBn: '৫৬', numEn: 56, textBn: 'নির্ধারিত সময়ে ক্লাবের যেকোনো সভা ও অনুশীলনে উপস্থিত থাকতে হবে।', textEn: 'Arrive on time for all scheduled meetings and rehearsals.' },
      { numBn: '৫৭', numEn: 57, textBn: 'উপস্থিত হতে অপারগ হলে যথাসময়ে পূর্বে দায়িত্বশীল ব্যক্তিকে অবগত করতে হবে।', textEn: 'Notify the responsible coordinator in advance if unable to attend.' },
      { numBn: '৫৮', numEn: 58, textBn: 'মহড়া বা রিয়ার্সেলের সময় অযথা হইচই বা বিশৃঙ্খলা করা যাবে না।', textEn: 'Maintain focus and avoid disruption during rehearsals.' },
      { numBn: '৫৯', numEn: 59, textBn: 'অর্পিত কাজ নির্ধারিত সময়সীমার ভেতরেই সম্পন্ন করতে হবে।', textEn: 'Complete assigned responsibilities within the agreed timeframe.' },
      { numBn: '৬৩', numEn: 63, textBn: 'ক্লাবের ব্যবহৃত সরঞ্জাম কাজ শেষে নির্দিষ্ট স্থানে গুছিয়ে রাখতে হবে।', textEn: 'Return and organize all club equipment in its designated place after use.' },
      { numBn: '৬৪', numEn: 64, textBn: 'যেকোনো অনুষ্ঠান সমাপ্তির পর সার্বিক গোছানোর কাজে সহযোগিতা করতে হবে।', textEn: 'Help clean up and organize together after every program concludes.' },
      { numBn: '৬৬', numEn: 66, textBn: 'লেখাপড়া ও পারিবারিক দায়িত্ব অক্ষুণ্ণ রেখে ক্লাবের সময় নির্ধারণ করতে হবে।', textEn: 'Schedule club activities while fully respecting academic and family duties.' },
    ],
  },
  {
    id: 'chapter-7',
    chapterBn: 'অধ্যায় ৭: গান, নাচ, অভিনয় ও শিল্পচর্চা',
    chapterEn: 'Chapter 7: Music, Dance, Acting & Artistic Practice',
    rangeBn: 'নিয়ম ৬৭–৭৭',
    rules: [
      { numBn: '৬৭', numEn: 67, textBn: 'সকল সদস্যের শিল্প ও সাংস্কৃতিক চেতনার প্রতি শ্রদ্ধা প্রদর্শন করতে হবে।', textEn: 'Respect the artistic and cultural expression of every member.' },
      { numBn: '৬৮', numEn: 68, textBn: 'কারও পরিবেশনা প্রাথমিক পর্যায়ে ভালো না হলে তাকে অপমান করা যাবে না।', textEn: 'Never belittle someone whose performance is still developing.' },
      { numBn: '৬৯', numEn: 69, textBn: 'ভুলভ্রান্তি হলে সহমর্মিতার সাথে গঠনমূলক পরামর্শ প্রদান করতে হবে।', textEn: 'Offer constructive, empathetic feedback to help fellow artists grow.' },
      { numBn: '৭২', numEn: 72, textBn: 'অডিশন বা শিল্পী নির্বাচনের ক্ষেত্রে নিরপেক্ষ মানদণ্ড বজায় রাখতে হবে।', textEn: 'Maintain fair and impartial standards in auditions and selections.' },
      { numBn: '৭৪', numEn: 74, textBn: 'অন্যের সৃজনশীল লেখা বা কাজ নিজের নামে প্রচার করা গুরুতর অপরাধ।', textEn: 'Claiming someone else’s creative writing or work as your own is a serious violation.' },
      { numBn: '৭৫', numEn: 75, textBn: 'গান, নাটক বা শিল্পের মূল স্রষ্টাকে উপযুক্ত সম্মান ও স্বীকৃতি দিতে হবে।', textEn: 'Always credit and honor the original creators of songs, plays, and art.' },
      { numBn: '৭৬', numEn: 76, textBn: 'কারও ব্যক্তিগত পরিবেশনা ভিডিও করার পূর্বে অবশ্যই সম্মতি নিতে হবে।', textEn: 'Always obtain consent before recording someone’s individual performance.' },
      { numBn: '৭৭', numEn: 77, textBn: 'পরিবেশনা ও মঞ্চ মহড়ার ক্ষেত্রে প্রয়োজনীয় নিরাপত্তা নিশ্চিত রাখতে হবে।', textEn: 'Ensure proper safety during all rehearsals and stage performances.' },
    ],
  },
  {
    id: 'chapter-8',
    chapterBn: 'অধ্যায় ৮: অর্থ, সরঞ্জাম ও সম্পদ',
    chapterEn: 'Chapter 8: Funds, Equipment & Property',
    rangeBn: 'নিয়ম ৭৮–৮৭',
    rules: [
      { numBn: '৭৮', numEn: 78, textBn: 'ক্লাবের তহবিল ব্যক্তিগত কাজে ব্যবহার করা সম্পূর্ণ নিষিদ্ধ।', textEn: 'Using club funds for personal purposes is strictly forbidden.' },
      { numBn: '৭৯', numEn: 79, textBn: 'ক্লাবের সর্বপ্রকার আয়-ব্যয়ের হিসাব স্পষ্ট ও স্বচ্ছ রাখতে হবে।', textEn: 'Keep all income and expense records clear and transparent.' },
      { numBn: '৮০', numEn: 80, textBn: 'যেকোনো চাঁদা বা তহবিল সংগ্রহের সুনির্দিষ্ট কারণ প্রকাশ করতে হবে।', textEn: 'State the specific purpose clearly for any collection or fundraising.' },
      { numBn: '৮১', numEn: 81, textBn: 'কোনো সদস্যকে জোরপূর্বক অর্থ প্রদানে বাধ্য করা যাবে না।', textEn: 'No member may ever be pressured or forced to contribute money.' },
      { numBn: '৮২', numEn: 82, textBn: 'সংগৃহীত অর্থের যথাযথ রশিদ ও রসিদ খাতা সংরক্ষণ করতে হবে।', textEn: 'Maintain proper receipts and records for all collected funds.' },
      { numBn: '৮৩', numEn: 83, textBn: 'ক্লাবের সকল সরঞ্জাম অতি সযত্নে ব্যবহার করতে হবে।', textEn: 'Handle all club instruments, costumes, and props with care.' },
      { numBn: '৮৫', numEn: 85, textBn: 'অনুমতি ব্যতিরেকে ক্লাবের কোনো সম্পদ বাইরে নিয়ে যাওয়া যাবে না।', textEn: 'No club property may be taken outside without authorization.' },
    ],
  },
  {
    id: 'chapter-9',
    chapterBn: 'অধ্যায় ৯: সদস্যপদ ও বন্ধুত্ব',
    chapterEn: 'Chapter 9: Membership & Fellowship',
    rangeBn: 'নিয়ম ৮৮–৯৭',
    rules: [
      { numBn: '৮৮', numEn: 88, textBn: 'নতুন সদস্য অন্তর্ভুক্তির সময় নির্ধারিত নিয়ম অনুসরণ করা আবশ্যক।', textEn: 'Follow the established admission guidelines when welcoming new members.' },
      { numBn: '৮৯', numEn: 89, textBn: 'স্বজনপ্রীতি বা ব্যক্তিগত বন্ধুত্বের খাতিরে কাউকে বিশেষ সুবিধা দেওয়া নিষিদ্ধ।', textEn: 'Favoritism based on personal friendship or connections is forbidden.' },
      { numBn: '৯২', numEn: 92, textBn: 'ক্লাবের সদস্যদের মাঝে ক্ষতিকর বা অস্বাস্থ্যকর প্রতিযোগিতা বন্ধ রাখতে হবে।', textEn: 'Discourage harmful or unhealthy rivalry among members.' },
      { numBn: '৯৩', numEn: 93, textBn: 'সহকর্মীর যেকোনো সৎ সাফল্যকে মন থেকে অভিনন্দন জানাতে হবে।', textEn: 'Celebrate teammates’ honest achievements wholeheartedly.' },
      { numBn: '৯৪', numEn: 94, textBn: 'বিপদে পড়া বা সমস্যাগ্রস্ত সদস্যকে সাধ্যমতো পারস্পরিক সহযোগিতা দিতে হবে।', textEn: 'Support fellow members whenever they face difficulties.' },
      { numBn: '৯৬', numEn: 96, textBn: 'অনিচ্ছা সত্ত্বেও কাউকে কোনো অনুষ্ঠানে অংশগ্রহণে বাধ্য করা নিষিদ্ধ।', textEn: 'Never force any member to perform or participate against their will.' },
      { numBn: '৯৭', numEn: 97, textBn: 'সকল সদস্যের মাঝে পারস্পরিক অটুট বিশ্বাস ও সৌহার্দ্য বজায় থাকবে।', textEn: 'Uphold lasting mutual trust and goodwill among all members.' },
    ],
  },
  {
    id: 'chapter-10',
    chapterBn: 'অধ্যায় ১০: নিরাপত্তা, নৈতিকতা ও অনলাইন আচরণ',
    chapterEn: 'Chapter 10: Safety, Ethics & Online Conduct',
    rangeBn: 'নিয়ম ৯৮–১০৬',
    rules: [
      { numBn: '৯৮', numEn: 98, textBn: 'কাউকে শারীরিক কিংবা মানসিকভাবে লাঞ্ছিত বা হয়রানি করা যাবে না।', textEn: 'No form of physical or psychological harassment is tolerated.' },
      { numBn: '৯৯', numEn: 99, textBn: 'ভয়ভীতি বা ব্ল্যাকমেইল করে কিছু আদায় করা কঠোর শাস্তিযোগ্য অপরাধ।', textEn: 'Coercion or intimidation of any kind is a serious offense.' },
      { numBn: '১০০', numEn: 100, textBn: 'অনুমতি ব্যতিরেকে অন্যের ডিভাইস, মেসেজ বা নথি ব্যবহার সম্পূর্ণ নিষিদ্ধ।', textEn: 'Accessing another person’s device, messages, or files without permission is strictly forbidden.' },
      { numBn: '১০১', numEn: 101, textBn: 'ক্লাবের অফিশিয়াল গ্রুপে অশালীন বা উস্কানিমূলক বার্তা পাঠানো যাবে না।', textEn: 'Do not send inappropriate or provocative messages in official club groups.' },
      { numBn: '১০২', numEn: 102, textBn: 'কারও সম্মতি ছাড়া ভুয়া পরিচয় প্রকাশ বা ফেক অ্যাকাউন্ট ব্যবহার নিষিদ্ধ।', textEn: 'Impersonation or deceptive accounts are strictly prohibited.' },
      { numBn: '১০৪', numEn: 104, textBn: 'ভ্রমণ বা অনুষ্ঠানের সময় ক্লাবের নির্ধারিত সুরক্ষা নিয়ম মানতে হবে।', textEn: 'Follow all designated safety protocols during events and outings.' },
      { numBn: '১০৬', numEn: 106, textBn: 'যেকোনো প্রকার হয়রানির অভিযোগকে সর্বোচ্চ গুরুত্ব দিয়ে দেখা হবে।', textEn: 'Every harassment report is treated with the highest priority and care.' },
    ],
  },
  {
    id: 'chapter-11',
    chapterBn: 'অধ্যায় ১১: নিয়ম ভঙ্গ, বিচার ও উন্নতি',
    chapterEn: 'Chapter 11: Fair Review, Accountability & Growth',
    rangeBn: 'নিয়ম ১০৭–১১১',
    rules: [
      { numBn: '১০৭', numEn: 107, textBn: 'যেকোনো নিয়ম ভঙ্গের ক্ষেত্রে গণতান্ত্রিক উপায়ে সঠিক তদন্ত করা হবে।', textEn: 'Rule violations are investigated fairly and democratically.' },
      { numBn: '১০৮', numEn: 108, textBn: 'প্রথমবার লঘুপাপের ক্ষেত্রে সতর্কীকরণ ও শুধরে নেওয়ার সুযোগ থাকবে।', textEn: 'First-time minor issues allow warning and opportunity for improvement.' },
      { numBn: '১০৯', numEn: 109, textBn: 'গুরুতর অপরাধে পরিচালনা পর্ষদ ও অভিভাবক কর্তৃপক্ষের সহায়তা নেওয়া হবে।', textEn: 'Serious matters involve the executive board, guardians, and school authorities.' },
      { numBn: '১১০', numEn: 110, textBn: 'অভিযুক্ত সদস্যকে আত্মপক্ষ সমর্থনের জন্য পূর্ণ সুযোগ প্রদান করা বাধ্য।', textEn: 'Every accused member must receive a fair opportunity to be heard.' },
      { numBn: '১১১', numEn: 111, textBn: 'সকল নিয়ম ক্লাবের মঙ্গল ও ন্যায়বিচারের জন্য গঠিত; প্রয়োজনে তা সংশোধনযোগ্য।', textEn: 'All rules exist for the club’s welfare and justice, and may be amended when needed.' },
    ],
  },
];
