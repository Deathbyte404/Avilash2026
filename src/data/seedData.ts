import type {
  AchievementItem,
  ArticleItem,
  CulturalEvent,
  Department,
  GalleryItem,
  NoticeItem,
  SiteContent,
  TeamProfile,
} from '../types';

export const AVILASH_LOGO_URL = '/assets/aistudio/avilash_0bb796b3.png';
export const AVILASH_LOGO_CIRCLE_URL = '/avilash-logo-circle.png';

export const CULTURAL_IMAGES = {
  hero: '/src/assets/images/hero_cultural_stage_1798632556780.jpg',
  theatre: '/src/assets/images/dept_theatre_acting_1798632559042.jpg',
  dance: '/src/assets/images/dept_classical_dance_1798632559599.jpg',
  music: '/src/assets/images/dept_music_instruments_1798632559100.jpg',
  recitation: '/src/assets/images/dept_recitation_stage_1798632560012.jpg',
  arts: '/src/assets/images/dept_creative_arts_1798632560940.jpg',
} as const;

export const IMAGE_PRESET_OPTIONS = [
  { label: 'Cultural Auditorium Stage', url: CULTURAL_IMAGES.hero },
  { label: 'Acting & Theatre Stage', url: CULTURAL_IMAGES.theatre },
  { label: 'Classical Dance & Ghungroo', url: CULTURAL_IMAGES.dance },
  { label: 'Bengali Music Instruments', url: CULTURAL_IMAGES.music },
  { label: 'Recitation & Stage Mic', url: CULTURAL_IMAGES.recitation },
  { label: 'Creative Arts & Alpona Palette', url: CULTURAL_IMAGES.arts },
];

export const DEFAULT_SITE_CONTENT: SiteContent = {
  // Hero
  heroKickerEn: 'Dinajpur Zilla School · Dinajpur, Bangladesh',
  heroKickerBn: 'দিনাজপুর জিলা স্কুল · দিনাজপুর, বাংলাদেশ',
  heroTitleEn: 'Where Dreams Find Their Expression.',
  heroTitleBn: 'যেখানে স্বপ্ন খুঁজে পায় তার প্রকাশ।',
  heroSubtitleBn: 'সংস্কৃতি, সৃজনশীলতা ও প্রতিভার এক নতুন ঠিকানা।',
  heroSubtitleEn: 'The Official Cultural Club of Dinajpur Zilla School',
  heroDescriptionEn:
    'Welcome to Avilash — the official cultural club of Dinajpur Zilla School, bringing together young minds through creativity, artistic expression, and cultural excellence.',
  heroDescriptionBn:
    'দিনাজপুর জিলা স্কুলের অফিসিয়াল সাংস্কৃতিক ক্লাব অভিলাষে স্বাগতম। সৃজনশীলতা, শৈল্পিক চর্চা ও সাংস্কৃতিক উৎকর্ষের মাধ্যমে শিক্ষার্থীদের প্রতিভা বিকাশের একটি সম্মানজনক মঞ্চ।',
  heroImageUrl: '',
  heroImages: [],
  heroSlideshowEnabled: true,
  heroSlideDurationSec: 3,
  heroPrimaryBtnEn: 'Become a Member',
  heroPrimaryBtnBn: 'সদস্য হোন',
  heroPrimaryBtnRoute: '/join',
  heroSecondaryBtnEn: 'Explore Avilash',
  heroSecondaryBtnBn: 'অভিলাষকে জানুন',
  heroSecondaryBtnRoute: '/about',
  // Welcome / Intro
  welcomeHeadingBn: 'স্বাগতম অভিলাষে',
  welcomeHeadingEn: 'Welcome to Avilash',
  welcomeBodyBn:
    'অভিলাষ হলো দিনাজপুর জিলা স্কুলের শিক্ষার্থীদের জন্য একটি সৃজনশীল সাংস্কৃতিক পরিবার—যেখানে প্রতিটি শিক্ষার্থী নাটক, নৃত্য, সংগীত, আবৃত্তি, উপস্থাপনা ও চারুকলার মাধ্যমে নিজের প্রতিভাকে আবিষ্কার করতে এবং আত্মবিশ্বাসের সাথে বিকশিত হতে পারে।',
  welcomeBodyEn:
    'Avilash is a creative cultural sanctuary for the students of Dinajpur Zilla School—a platform built on respect, discipline, and collaboration where students explore acting, dance, music, recitation, anchoring, and visual arts.',
  promoTextEn: '',
  promoTextBn: '',
  // About Preview on Home
  aboutPreviewKickerEn: 'About Avilash',
  aboutPreviewKickerBn: 'আমাদের পরিচয়',
  aboutPreviewHeadingEn: 'A Cultural Institution Grounded in Heritage & Fairness',
  aboutPreviewHeadingBn: '“অভিলাষ” — যেখানে স্বপ্ন, শৃঙ্খলা ও সৃজনশীলতা একসাথে পথ চলে',
  aboutPreviewImageUrl: CULTURAL_IMAGES.theatre,
  // Home Section Headings & Visibility
  activitiesKickerEn: 'Cultural Disciplines',
  activitiesKickerBn: 'শিল্পচর্চার ক্ষেত্র',
  activitiesHeadingEn: 'Explore Our Activities',
  activitiesHeadingBn: 'আমাদের কার্যক্রম ও বিভাগ',
  featuredEventsKickerEn: 'Events & Programs',
  featuredEventsKickerBn: 'অনুষ্ঠান ও আয়োজন',
  featuredEventsHeadingEn: 'Featured Events',
  featuredEventsHeadingBn: 'নির্বাচিত অনুষ্ঠানসমূহ',
  featuredArticlesKickerEn: 'Editorial & Stories',
  featuredArticlesKickerBn: 'প্রবন্ধ ও প্রকাশনা',
  featuredArticlesHeadingEn: 'Featured Articles',
  featuredArticlesHeadingBn: 'নির্বাচিত প্রবন্ধসমূহ',
  featuredDepartmentsHeadingEn: 'Six Dedicated Departments',
  featuredDepartmentsHeadingBn: 'আমাদের বিভাগসমূহ',
  showFeaturedEvents: true,
  showFeaturedArticles: true,
  showFeaturedDepartments: true,
  // About Page
  aboutHeroKickerEn: 'About Us',
  aboutHeroKickerBn: 'আমাদের পরিচিতি',
  aboutHeroTitleEn: 'Our Story, Vision & Purpose',
  aboutHeroTitleBn: 'অভিলাষের গল্প ও লক্ষ্য',
  aboutHeroSubtitleEn: 'Building a principled, inspiring cultural home at Dinajpur Zilla School.',
  aboutHeroSubtitleBn: 'দিনাজপুর জিলা স্কুলের শিক্ষার্থীদের সৃজনশীলতা, শৃঙ্খলা ও সৌহার্দ্যের সম্মিলিত প্রাঙ্গণ।',
  storyHeadingEn: 'Our Story',
  storyHeadingBn: 'আমাদের গল্প',
  storyBodyEn:
    'Born from the aspiration encapsulated in the Bengali word "অভিলাষ" (Avilash — aspiration and heartfelt dream), the club was envisioned to give students of Dinajpur Zilla School a structured, dignified home for cultural practice. Guided by our official Pocket Rulebook, every gathering values harmony, fairness, punctuality, and mutual encouragement.',
  storyBodyBn:
    '“অভিলাষ” শব্দের অর্থ গভীর ইচ্ছা, স্বপ্ন ও আকাঙ্ক্ষা। দিনাজপুর জিলা স্কুলের শিক্ষার্থীদের সুপ্ত সাংস্কৃতিক প্রতিভাকে একটি সুশৃঙ্খল, সৌহার্দ্যপূর্ণ ও মর্যাদাপূর্ণ প্রাতিষ্ঠানিক রূপ দেওয়ার লক্ষ্য নিয়েই অভিলাষের যাত্রা। আমাদের অফিসিয়াল রুলবুক অনুসারে প্রতিটি কার্যক্রমে শৃঙ্খলা, ন্যায়বিচার ও পারস্পরিক শ্রদ্ধা বজায় রাখা হয়।',
  storyExtraEn:
    'Avilash is grounded in patience, mutual encouragement, and democratic fairness. No unverified dates or fabricated milestones are published here—our story grows faithfully with every genuine rehearsal and student performance.',
  storyExtraBn:
    'অভিলাষ কোনো প্রতিযোগিতার দৌড় নয়—এটি একটি পরিবার, যেখানে নতুন ও অভিজ্ঞ শিক্ষার্থীরা একে অপরের কাছ থেকে শেখে এবং সম্মানজনক পরিবেশে নিজেদের সৃজনশীলতা বিকাশ করে।',
  aboutImageUrl: CULTURAL_IMAGES.music,
  visionHeadingEn: 'Our Vision',
  visionHeadingBn: 'আমাদের লক্ষ্য (Vision)',
  visionEn:
    'To nurture thoughtful, confident, and culturally rooted young citizens who carry Bengali heritage and creative expression with grace and integrity.',
  visionBn:
    'বাঙালি সংস্কৃতি ও সৃজনশীল চেতনায় সমৃদ্ধ, আত্মবিশ্বাসী ও নৈতিকতাসম্পন্ন প্রজন্ম গড়ে তোলা যারা শিল্প ও শৃঙ্খলার মাধ্যমে সমাজে ইতিবাচক ভূমিকা রাখবে।',
  missionHeadingEn: 'Our Mission',
  missionHeadingBn: 'আমাদের উদ্দেশ্য (Mission)',
  missionEn:
    'To provide accessible training, fair auditions, collaborative stage opportunities, and supportive mentorship across six core cultural disciplines.',
  missionBn:
    'ছয়টি প্রধান সাংস্কৃতিক বিভাগে নিরপেক্ষ অডিশন, নিয়মিত অনুশীলন, দলগত মঞ্চ পরিবেশনা এবং সহমর্মী দিকনির্দেশনার মাধ্যমে প্রতিটি শিক্ষার্থীর প্রতিভার বিকাশ ঘটানো।',
  objectivesHeadingEn: 'Our Core Objectives',
  objectivesHeadingBn: 'আমাদের মূল উদ্দেশ্যসমূহ',
  objectivesEn: [
    'Encouraging genuine creativity and artistic curiosity among students.',
    'Building confidence, clear communication, and dignified stage presence.',
    'Promoting Bengali language, literature, folk heritage, and cultural traditions.',
    'Developing practical acting, vocal, dance, recitation, and visual art skills.',
    'Organizing respectful, well-disciplined school cultural programs.',
    'Strengthening teamwork, ethical leadership, and mutual accountability.',
    'Providing every interested student a fair, welcoming stage to shine.',
  ].join('\n'),
  objectivesBn: [
    'শিক্ষার্থীদের মধ্যে প্রকৃত সৃজনশীলতা ও শৈল্পিক কৌতূহল উৎসাহিত করা।',
    'আত্মবিশ্বাস, স্পষ্ট প্রকাশভঙ্গি ও মার্জিত মঞ্চ উপস্থাপনা গড়ে তোলা।',
    'বাংলা ভাষা, সাহিত্য, লোক ঐতিহ্য ও সাংস্কৃতিক চেতনার প্রসার ঘটানো।',
    'অভিনয়, সংগীত, নৃত্য, আবৃত্তি ও চারুকলার ব্যবহারিক দক্ষতা বিকাশ।',
    'বিদ্যালয়ের সকল সাংস্কৃতিক অনুষ্ঠান সুশৃঙ্খল ও মর্যাদাপূর্ণভাবে আয়োজন।',
    'দলগত সহযোগিতা, নৈতিক নেতৃত্ব ও পারস্পরিক জবাবদিহিতা নিশ্চিত করা।',
    'প্রতিটি আগ্রহী শিক্ষার্থীকে নিজের প্রতিভা প্রকাশের নিরপেক্ষ সুযোগ দেওয়া।',
  ].join('\n'),
  whyHeadingEn: 'Why Avilash?',
  whyHeadingBn: 'কেন অভিলাষ?',
  whyBodyEn:
    'Alongside strong academics, students flourish in a respectful space that develops empathy, poise, and creative expression. Guided by our official Rulebook, Avilash treats every member with equal dignity regardless of experience level.',
  whyBodyBn:
    'বিদ্যালয়ের পঠনপাঠনের পাশাপাশি প্রতিটি শিক্ষার্থীর মানসিক বিকাশ, আত্মবিশ্বাস ও সহমর্মিতার চর্চার জন্য একটি নিরাপদ ও শৃঙ্খলাবদ্ধ সাংস্কৃতিক পরিবেশ প্রয়োজন। অভিলাষ সেই দায়িত্ববোধ ও সৃজনশীলতার সেতুবন্ধন।',
  journeyHeadingEn: 'Our Journey',
  journeyHeadingBn: 'আমাদের যাত্রা',
  journeyBodyEn:
    'Avilash’s documented milestones are updated transparently by authorized club administrators as verified programs and records are confirmed—never fabricated.',
  journeyBodyBn:
    'আমাদের প্রতিটি অর্জন ও ঐতিহাসিক মাইলফলক কেবল যাচাইকৃত তথ্যের ভিত্তিতেই এখানে যুক্ত করা হবে। বর্তমানের প্রতিটি অনুশীলন ও অনুষ্ঠান অভিলাষের ভবিষ্যতের অধ্যায় রচনা করছে।',
  // Pledge & CTA
  pledgeBn:
    '"আমরা একে অপরকে হারানোর জন্য নয়, একে অপরের প্রতিভাকে এগিয়ে নেওয়ার জন্য একসাথে কাজ করি।"',
  pledgeEn:
    '"We work together not to defeat one another, but to lift each other\'s talents forward."',
  ctaKickerEn: 'Membership Admission',
  ctaKickerBn: 'সদস্যপদ আবেদন',
  ctaHeadingEn: 'Your Talent Deserves a Stage.',
  ctaHeadingBn: 'আপনার প্রতিভার জন্য একটি সম্মানজনক মঞ্চ',
  ctaSubtitleBn: 'অভিলাষের সঙ্গে নিজের প্রতিভাকে নতুনভাবে আবিষ্কার করো।',
  ctaSubtitleEn: 'Discover your creative voice and grow with Avilash.',
  ctaBtnEn: 'Apply for Membership',
  ctaBtnBn: 'সদস্যপদের জন্য আবেদন করুন',
  ctaBtnRoute: '/join',
  // Contact & Social
  officialEmail: '',
  officialPhone: '',
  facebookUrl: '',
  instagramUrl: '',
  youtubeUrl: '',
  addressEn: 'Dinajpur Zilla School, Dinajpur, Bangladesh',
  addressBn: 'দিনাজপুর জিলা স্কুল, দিনাজপুর, বাংলাদেশ',
};

export const DEPARTMENTS: Department[] = [
  {
    id: 'acting-theatre',
    slug: 'acting-theatre',
    nameEn: 'Acting & Theatre Department',
    nameBn: 'অভিনয় ও নাট্য বিভাগ',
    shortDescEn: 'Stage drama, characterization, improvisation, and storytelling.',
    shortDescBn: 'মঞ্চনাটক, চরিত্রায়ন, তাৎক্ষণিক অভিনয় ও নাট্যকলা চর্চা।',
    fullDescEn:
      'Exploring expressive movement, dialogue delivery, blocking, and collaborative stage productions rooted in classic and contemporary Bengali theatre.',
    fullDescBn:
      'বাংলা নাটকের ঐতিহ্য ও আধুনিক মঞ্চভাষার সমন্বয়ে সংলাপ প্রক্ষেপণ, অভিব্যক্তি, চরিত্র বিশ্লেষণ এবং দলগত নাট্যপ্রযোজনা চর্চা করা হয়।',
    activitiesEn: ['Script reading & table work', 'Stage improvisation exercises', 'Annual & commemorative stage dramas', 'Voice & body-language workshops'],
    activitiesBn: ['পাণ্ডুলিপি পাঠ ও বিশ্লেষণ', 'তাৎক্ষণিক অভিনয় ও মহড়া', 'বিদ্যালয়ের বার্ষিক ও বিশেষ নাটক', 'কণ্ঠ ও অঙ্গভঙ্গি কর্মশালা'],
    skillsEn: ['Stage confidence', 'Emotional expression', 'Team coordination', 'Script interpretation'],
    skillsBn: ['মঞ্চ আত্মবিশ্বাস', 'ভাবপ্রকাশ ও অভিব্যক্তি', 'দলগত সমন্বয়', 'সংলাপ ও চরিত্রায়ন'],
    imageUrl: CULTURAL_IMAGES.theatre,
    orderIndex: 1,
    published: true,
  },
  {
    id: 'dance',
    slug: 'dance',
    nameEn: 'Dance Department',
    nameBn: 'নৃত্য বিভাগ',
    shortDescEn: 'Classical, folk, Rabindra-Nazrul, and contemporary Bengali choreography.',
    shortDescBn: 'শাস্ত্রীয়, লোকনৃত্য, রবীন্দ্র-নজরুল ও সৃজনশীল নৃত্যকলা।',
    fullDescEn:
      'Dedicated to rhythm (taal), graceful posture, and expressive storytelling through traditional folk heritage and choreographed ensemble performances.',
    fullDescBn:
      'তাল, লয়, মুদ্রা ও সৌন্দর্যবোধের মাধ্যমে লোকনৃত্য, শাস্ত্রীয় নৃত্য ও সমবেত নৃত্যপরিবেশনার নিয়মিত অনুশীলন পরিচালনা করা হয়।',
    activitiesEn: ['Rhythm & footwork practice', 'Folk & classical choreography', 'Group cultural formations', 'Costume & stage aesthetics guidance'],
    activitiesBn: ['তাল ও পায়ের কাজের অনুশীলন', 'লোক ও শাস্ত্রীয় নৃত্য পরিকল্পনা', 'সমবেত নৃত্য পরিবেশনা', 'পোশাক ও মঞ্চ নান্দনিকতা'],
    skillsEn: ['Rhythmic precision', 'Physical grace & posture', 'Spatial awareness', 'Ensemble discipline'],
    skillsBn: ['তাল ও লয়বোধ', 'অঙ্গসৌষ্ঠব ও ভঙ্গিমা', 'মঞ্চস্থানের সঠিক ব্যবহার', 'দলগত শৃঙ্খলা'],
    imageUrl: CULTURAL_IMAGES.dance,
    orderIndex: 2,
    published: true,
  },
  {
    id: 'music',
    slug: 'music',
    nameEn: 'Music Department',
    nameBn: 'সংগীত বিভাগ',
    shortDescEn: 'Vocal music, Rabindra-Nazrul sangeet, folk songs, and instruments.',
    shortDescBn: 'কণ্ঠসংগীত, রবীন্দ্র-নজরুল, লোকগীতি ও বাদ্যযন্ত্র চর্চা।',
    fullDescEn:
      'Bringing together student vocalists and instrumentalists for solo and choral renditions honoring classical ragas, patriotic songs, and Bengali folk traditions.',
    fullDescBn:
      'শুদ্ধ সুর, তাল ও লয়ের চর্চায় একক ও সমবেত কণ্ঠসংগীত, দেশাত্মবোধক গান, লোকসংগীত এবং হারমোনিয়াম-তবলা-বাঁশি অনুশীলন করা হয়।',
    activitiesEn: ['Vocal warm-ups & sur practice', 'Choral & group rehearsals', 'Harmonium, tabla & flute sessions', 'Cultural event music direction'],
    activitiesBn: ['সুর ও কণ্ঠসাধনা', 'সমবেত সংগীত মহড়া', 'হারমোনিয়াম, তবলা ও বাঁশি অনুশীলন', 'অনুষ্ঠানের সংগীত পরিচালনা'],
    skillsEn: ['Pitch & melody control', 'Rhythm & harmony', 'Choral synchronization', 'Performance composure'],
    skillsBn: ['সুর ও শ্রবণ দক্ষতা', 'তাল ও ছন্দবোধ', 'সমবেত সমন্বয়', 'মঞ্চের ধৈর্য ও আত্মবিশ্বাস'],
    imageUrl: CULTURAL_IMAGES.music,
    orderIndex: 3,
    published: true,
  },
  {
    id: 'recitation',
    slug: 'recitation',
    nameEn: 'Recitation Department',
    nameBn: 'আবৃত্তি বিভাগ',
    shortDescEn: 'Bengali & English poetry recitation, pronunciation, and voice craft.',
    shortDescBn: 'বাংলা ও ইংরেজি কবিতা আবৃত্তি, শুদ্ধ উচ্চারণ ও কণ্ঠশিল্প।',
    fullDescEn:
      'Celebrating the musical cadence of poetry through accurate pronunciation (promito uccharon), breath control, emotional resonance, and chorus recitation.',
    fullDescBn:
      'প্রমিত উচ্চারণ, শ্বাস নিয়ন্ত্রণ, বিরামচিহ্নের সঠিক ব্যবহার ও ভাবানুযায়ী কণ্ঠ প্রক্ষেপণের মাধ্যমে একক ও বৃন্দ আবৃত্তি চর্চা করা হয়।',
    activitiesEn: ['Promito uccharon (pronunciation) drills', 'Solo & chorus recitation', 'Literary appreciation sessions', 'Voice modulation exercises'],
    activitiesBn: ['প্রমিত উচ্চারণ অনুশীলন', 'একক ও বৃন্দ আবৃত্তি', 'সাহিত্য ও কবিতা পাঠচক্র', 'কণ্ঠস্বর নিয়ন্ত্রণ চর্চা'],
    skillsEn: ['Clear diction', 'Breath & pace control', 'Literary interpretation', 'Expressive reading'],
    skillsBn: ['স্পষ্ট ও শুদ্ধ উচ্চারণ', 'শ্বাস ও গতির নিয়ন্ত্রণ', 'সাহিত্যের গভীর বোধ', 'ভাবপূর্ণ উপস্থাপন'],
    imageUrl: CULTURAL_IMAGES.recitation,
    orderIndex: 4,
    published: true,
  },
  {
    id: 'presentation-anchoring',
    slug: 'presentation-anchoring',
    nameEn: 'Presentation & Anchoring Department',
    nameBn: 'উপস্থাপনা ও সঞ্চালনা বিভাগ',
    shortDescEn: 'Stage hosting, bilingual anchoring, public speaking, and event script craft.',
    shortDescBn: 'মঞ্চ সঞ্চালনা, দ্বিভাষিক উপস্থাপনা, বাগ্মিতা ও স্ক্রিপ্ট রচনা।',
    fullDescEn:
      'Equipping students to command institutional ceremonies, debates, and cultural evenings with poised posture, articulate scripting, and thoughtful timing.',
    fullDescBn:
      'বিদ্যালয়ের সকল সাংস্কৃতিক অনুষ্ঠান ও আনুষ্ঠানিক আয়োজনকে সাবলীল, মার্জিত ও প্রাণবন্তভাবে উপস্থাপনের জন্য সঞ্চালকদের প্রশিক্ষণ দেওয়া হয়।',
    activitiesEn: ['Cue-card & script writing', 'Bilingual stage anchoring practice', 'Audience engagement techniques', 'Live event coordination'],
    activitiesBn: ['অনুষ্ঠান সূচি ও স্ক্রিপ্ট রচনা', 'বাংলা-ইংরেজি সঞ্চালনা অনুশীলন', 'দর্শক সংযোগের কৌশল', 'মঞ্চ সময়ানুবর্তিতা সমন্বয়'],
    skillsEn: ['Public speaking poise', 'Articulate scripting', 'Spontaneous composure', 'Event leadership'],
    skillsBn: ['জনসমক্ষে বলার আত্মবিশ্বাস', 'সৃজনশীল লিখন দক্ষতা', 'তাৎক্ষণিক বুদ্ধিমত্তা', 'অনুষ্ঠান নেতৃত্ব'],
    imageUrl: CULTURAL_IMAGES.recitation,
    orderIndex: 5,
    published: true,
  },
  {
    id: 'creative-arts',
    slug: 'creative-arts',
    nameEn: 'Creative Arts Department',
    nameBn: 'চারুকলা ও সৃজনশীল শিল্প বিভাগ',
    shortDescEn: 'Alpona, stage backdrop design, painting, calligraphy, and poster art.',
    shortDescBn: 'আলপনা, মঞ্চসজ্জা, চিত্রকলা, ক্যালিগ্রাফি ও পোস্টার নকশা।',
    fullDescEn:
      'Shaping the visual identity of every Avilash program through traditional alpona patterns, handcrafted stage props, editorial posters, and fine art exhibitions.',
    fullDescBn:
      'প্রতিটি সাংস্কৃতিক আয়োজনের দৃশ্যমান সৌন্দর্য গড়ে তুলতে আলপনা অঙ্কন, মঞ্চসজ্জা, প্রপস নির্মাণ, পোস্টার নকশা ও চিত্রকলা চর্চা করা হয়।',
    activitiesEn: ['Alpona & campus art design', 'Stage backdrops & props crafting', 'Poster, banner & wall-magazine art', 'Drawing & watercolor workshops'],
    activitiesBn: ['আলপনা ও প্রাঙ্গণ শিল্পসজ্জা', 'মঞ্চের পটভূমি ও প্রপস নির্মাণ', 'পোস্টার, ব্যানার ও দেয়ালিকা', 'জলরং ও চিত্রাঙ্কন কর্মশালা'],
    skillsEn: ['Visual composition', 'Color harmony', 'Craft & stage design', 'Editorial layout sense'],
    skillsBn: ['দৃশ্যমান বিন্যাস', 'রঙের সামঞ্জস্যবোধ', 'হস্তশিল্প ও মঞ্চনকশা', 'নান্দনিক নকশাবোধ'],
    imageUrl: CULTURAL_IMAGES.arts,
    orderIndex: 6,
    published: true,
  },
];

export const INITIAL_SAMPLE_EVENTS: Omit<CulturalEvent, 'id'>[] = [
  {
    titleEn: 'Sample: Annual Cultural Festival',
    titleBn: 'নমুনা: বার্ষিক সাংস্কৃতিক উৎসব',
    category: 'Cultural Programs',
    status: 'Upcoming',
    dateLabel: 'Date TBA (Sample Entry)',
    venue: 'Dinajpur Zilla School Auditorium',
    descriptionEn:
      'Placeholder sample entry demonstrating how upcoming cultural festivals appear once published by administrators. Replace with confirmed schedule and details in the Admin Panel.',
    descriptionBn:
      'প্রশাসকের মাধ্যমে প্রকৃত তথ্য যুক্ত করার আগে প্রদর্শনের জন্য নমুনা এন্ট্রি। অ্যাডমিন প্যানেল থেকে আসল তারিখ ও বিবরণ হালনাগাদ করা যাবে।',
    imageUrl: CULTURAL_IMAGES.hero,
    isSample: true,
    published: true,
  },
  {
    titleEn: 'Sample: Stage Theatre Showcase',
    titleBn: 'নমুনা: মঞ্চনাটক প্রদর্শনী',
    category: 'Theatre Performances',
    status: 'Upcoming',
    dateLabel: 'Date TBA (Sample Entry)',
    venue: 'School Stage Hall',
    descriptionEn:
      'Sample theatre event showcasing card layout, category filtering, and bilingual copy. Edit or remove anytime from Events Management.',
    descriptionBn:
      'নাট্য বিভাগের অনুষ্ঠানের নমুনা তথ্য। অ্যাডমিন প্যানেল থেকে যেকোনো সময় পরিবর্তন বা মুছে ফেলা যাবে।',
    imageUrl: CULTURAL_IMAGES.theatre,
    isSample: true,
    published: true,
  },
  {
    titleEn: 'Sample: Music & Recitation Evening',
    titleBn: 'নমুনা: সংগীত ও আবৃত্তি সন্ধ্যা',
    category: 'Music Events',
    status: 'Past',
    dateLabel: 'Archive Sample (Date TBA)',
    venue: 'Dinajpur Zilla School Campus',
    descriptionEn:
      'Sample archival entry illustrating past cultural event records. Do not publish real dates until officially confirmed.',
    descriptionBn:
      'বিগত অনুষ্ঠানের নমুনা সংরক্ষণাগার এন্ট্রি। যাচাইকৃত তারিখ ও তথ্য অ্যাডমিন প্যানেল থেকে যুক্ত করুন।',
    imageUrl: CULTURAL_IMAGES.music,
    isSample: true,
    published: true,
  },
];

export const INITIAL_SAMPLE_GALLERY: Omit<GalleryItem, 'id'>[] = [
  {
    titleEn: 'Auditorium Stage Setup (Demo)',
    titleBn: 'মঞ্চ আলোকসজ্জা (ডেমো চিত্র)',
    category: 'Performances',
    mediaType: 'image',
    mediaUrl: CULTURAL_IMAGES.hero,
    captionEn: 'Demonstration visual representing Bengali cultural stage atmosphere. Replace with verified club photos via Admin Panel.',
    captionBn: 'মঞ্চ পরিবেশের ডেমো চিত্র। অ্যাডমিন প্যানেল থেকে ক্লাবের প্রকৃত আলোকচিত্র যুক্ত করা যাবে।',
    isSample: true,
    published: true,
  },
  {
    titleEn: 'Theatre Rehearsal Space (Demo)',
    titleBn: 'নাট্য মহড়ার মঞ্চ (ডেমো চিত্র)',
    category: 'Rehearsals',
    mediaType: 'image',
    mediaUrl: CULTURAL_IMAGES.theatre,
    captionEn: 'Demonstration visual illustrating the Acting & Theatre rehearsal mood.',
    captionBn: 'অভিনয় ও নাট্য বিভাগের মহড়ার ডেমো চিত্র।',
    isSample: true,
    published: true,
  },
  {
    titleEn: 'Classical Dance Elements (Demo)',
    titleBn: 'নৃত্যশিল্পের উপকরণ (ডেমো চিত্র)',
    category: 'Performances',
    mediaType: 'image',
    mediaUrl: CULTURAL_IMAGES.dance,
    captionEn: 'Demonstration visual showing ghungroo, silk drape, and traditional alpona motif.',
    captionBn: 'ঘুঙুর ও আলপনার প্রতীকী ডেমো চিত্র।',
    isSample: true,
    published: true,
  },
  {
    titleEn: 'Harmonium & Tabla (Demo)',
    titleBn: 'হারমোনিয়াম ও তবলা (ডেমো চিত্র)',
    category: 'Behind the Scenes',
    mediaType: 'image',
    mediaUrl: CULTURAL_IMAGES.music,
    captionEn: 'Demonstration visual for the Music Department.',
    captionBn: 'সংগীত বিভাগের প্রতীকী ডেমো চিত্র।',
    isSample: true,
    published: true,
  },
  {
    titleEn: 'Recitation & Poetry Desk (Demo)',
    titleBn: 'আবৃত্তি ও কবিতার মঞ্চ (ডেমো চিত্র)',
    category: 'Events',
    mediaType: 'image',
    mediaUrl: CULTURAL_IMAGES.recitation,
    captionEn: 'Demonstration visual for Recitation and Anchoring.',
    captionBn: 'আবৃত্তি ও সঞ্চালনা বিভাগের প্রতীকী ডেমো চিত্র।',
    isSample: true,
    published: true,
  },
  {
    titleEn: 'Stagecraft & Watercolor Studio (Demo)',
    titleBn: 'চারুকলা ও আলপনা উপকরণ (ডেমো চিত্র)',
    category: 'Behind the Scenes',
    mediaType: 'image',
    mediaUrl: CULTURAL_IMAGES.arts,
    captionEn: 'Demonstration visual for the Creative Arts Department.',
    captionBn: 'চারুকলা ও সৃজনশীল শিল্প বিভাগের প্রতীকী ডেমো চিত্র।',
    isSample: true,
    published: true,
  },
];

export const INITIAL_SAMPLE_GALLERY_ALBUMS: Omit<import('../types').GalleryAlbum, 'id'>[] = [
  {
    titleEn: 'Cultural Stage & Disciplines (Demo Album)',
    titleBn: 'সাংস্কৃতিক মঞ্চ ও বিভাগসমূহ (ডেমো অ্যালবাম)',
    descriptionEn:
      'Starter multi-photo album demonstrating how event albums appear on the public Gallery page. Add your real club photograph URLs directly from Admin Panel → Gallery Albums.',
    descriptionBn:
      'একাধিক ছবির অ্যালবাম কীভাবে পাবলিক গ্যালারিতে দেখাবে তার নমুনা। অ্যাডমিন প্যানেল থেকে ক্লাবের প্রকৃত ছবির URL সরাসরি যোগ করুন।',
    category: 'Performances',
    coverImageUrl: CULTURAL_IMAGES.hero,
    photos: [
      {
        id: 'demo-p1',
        url: CULTURAL_IMAGES.hero,
        captionEn: 'Auditorium Stage Setup (Demo)',
        captionBn: 'মঞ্চ আলোকসজ্জা (ডেমো)',
        orderIndex: 1,
      },
      {
        id: 'demo-p2',
        url: CULTURAL_IMAGES.theatre,
        captionEn: 'Theatre Rehearsal Space (Demo)',
        captionBn: 'নাট্য মহড়ার মঞ্চ (ডেমো)',
        orderIndex: 2,
      },
      {
        id: 'demo-p3',
        url: CULTURAL_IMAGES.dance,
        captionEn: 'Classical Dance Elements (Demo)',
        captionBn: 'নৃত্যশিল্পের উপকরণ (ডেমো)',
        orderIndex: 3,
      },
      {
        id: 'demo-p4',
        url: CULTURAL_IMAGES.music,
        captionEn: 'Harmonium & Tabla (Demo)',
        captionBn: 'হারমোনিয়াম ও তবলা (ডেমো)',
        orderIndex: 4,
      },
    ],
    isSample: true,
    published: true,
  },
];

export const INITIAL_SAMPLE_NOTICES: Omit<NoticeItem, 'id'>[] = [
  {
    titleEn: 'Online Membership Applications Open (Sample Notice)',
    titleBn: 'অনলাইন সদস্যপদ আবেদন চলছে (নমুনা নোটিশ)',
    category: 'Membership',
    dateLabel: 'Sample Notice · Date Configurable',
    bodyEn:
      'Students of Dinajpur Zilla School interested in Acting, Dance, Music, Recitation, Anchoring, or Creative Arts may submit an online application through the Join Us page. Replace this sample notice with confirmed audition dates from the Admin Panel.',
    bodyBn:
      'অভিনয়, নৃত্য, সংগীত, আবৃত্তি, উপস্থাপনা ও চারুকলায় আগ্রহী দিনাজপুর জিলা স্কুলের শিক্ষার্থীরা “যোগ দিন” পাতার মাধ্যমে অনলাইন আবেদন করতে পারবে। প্রকৃত তারিখ ও সময়সূচি অ্যাডমিন প্যানেল থেকে হালনাগাদ করুন।',
    attachmentUrl: '/assets/aistudio/Abhilash_Sanskritik_Club_Rulebook_643c2fc4.pdf',
    attachmentLabel: 'Official Rulebook PDF',
    pinned: true,
    published: true,
  },
  {
    titleEn: 'Official Pocket Rulebook Guidelines (Reference)',
    titleBn: 'অফিসিয়াল পকেট রুলবুক নির্দেশিকা (তথ্যসূত্র)',
    category: 'Important',
    dateLabel: 'Official Reference',
    bodyEn:
      'All members and applicants are expected to read and respect the Avilash Cultural Club Rulebook covering mutual respect, confidentiality, punctuality, artistic ethics, and democratic fairness.',
    bodyBn:
      'সকল সদস্য ও আবেদনকারীর জন্য অভিলাষ সাংস্কৃতিক ক্লাবের অফিসিয়াল রুলবুক পাঠ ও অনুসরণ করা আবশ্যক।',
    attachmentUrl: '/assets/aistudio/Abhilash_Sanskritik_Club_Rulebook_643c2fc4.pdf',
    attachmentLabel: 'Download Rulebook (PDF)',
    pinned: false,
    published: true,
  },
];

export const INITIAL_TEAM_PLACEHOLDERS: Omit<TeamProfile, 'id'>[] = [
  {
    nameEn: '[Editable Placeholder — Official Name]',
    nameBn: '[হালনাগাদযোগ্য স্থান — প্রধান পৃষ্ঠপোষক]',
    roleEn: 'School Authority / Chief Patron',
    roleBn: 'বিদ্যালয় কর্তৃপক্ষ / প্রধান পৃষ্ঠপোষক',
    group: 'Authority',
    department: 'Dinajpur Zilla School',
    bioEn: 'Assign verified official name, designation, and photograph through Admin Panel → Team Management.',
    bioBn: 'অ্যাডমিন প্যানেল থেকে যাচাইকৃত নাম, পদবি ও ছবি যুক্ত করুন।',
    photoUrl: '',
    orderIndex: 1,
    isPlaceholder: true,
    published: true,
  },
  {
    nameEn: '[Editable Placeholder — Faculty Advisor]',
    nameBn: '[হালনাগাদযোগ্য স্থান — শিক্ষক উপদেষ্টা]',
    roleEn: 'Faculty Advisor',
    roleBn: 'শিক্ষক উপদেষ্টা',
    group: 'Advisors',
    department: 'Cultural Guidance',
    bioEn: 'Editable placeholder reserved for an authorized faculty advisor. No names are pre-filled until verified.',
    bioBn: 'অনুমোদিত শিক্ষক উপদেষ্টার তথ্যের জন্য সংরক্ষিত স্থান।',
    photoUrl: '',
    orderIndex: 2,
    isPlaceholder: true,
    published: true,
  },
  {
    nameEn: '[Editable Placeholder — Founder / President]',
    nameBn: '[হালনাগাদযোগ্য স্থান — সভাপতি / প্রতিষ্ঠাতা]',
    roleEn: 'President',
    roleBn: 'সভাপতি',
    group: 'Leadership',
    department: 'Executive Committee',
    bioEn: 'Update with the verified office-bearer profile and short biography in the Admin Panel.',
    bioBn: 'অ্যাডমিন প্যানেল থেকে দায়িত্বপ্রাপ্ত কর্মকর্তার যাচাইকৃত তথ্য যুক্ত করুন।',
    photoUrl: '',
    orderIndex: 3,
    isPlaceholder: true,
    published: true,
  },
  {
    nameEn: '[Editable Placeholder — Vice President]',
    nameBn: '[হালনাগাদযোগ্য স্থান — সহ-সভাপতি]',
    roleEn: 'Vice President',
    roleBn: 'সহ-সভাপতি',
    group: 'Leadership',
    department: 'Executive Committee',
    bioEn: 'Editable leadership slot.',
    bioBn: 'হালনাগাদযোগ্য নেতৃত্ব স্থান।',
    photoUrl: '',
    orderIndex: 4,
    isPlaceholder: true,
    published: true,
  },
  {
    nameEn: '[Editable Placeholder — General Secretary]',
    nameBn: '[হালনাগাদযোগ্য স্থান — সাধারণ সম্পাদক]',
    roleEn: 'General Secretary',
    roleBn: 'সাধারণ সম্পাদক',
    group: 'Leadership',
    department: 'Executive Committee',
    bioEn: 'Editable leadership slot.',
    bioBn: 'হালনাগাদযোগ্য নেতৃত্ব স্থান।',
    photoUrl: '',
    orderIndex: 5,
    isPlaceholder: true,
    published: true,
  },
  {
    nameEn: '[Editable Placeholder — Cultural Secretary]',
    nameBn: '[হালনাগাদযোগ্য স্থান — সাংস্কৃতিক সম্পাদক]',
    roleEn: 'Cultural Secretary',
    roleBn: 'সাংস্কৃতিক সম্পাদক',
    group: 'Coordinators',
    department: 'Cultural Programs',
    bioEn: 'Editable coordinator slot.',
    bioBn: 'হালনাগাদযোগ্য সমন্বয়কারী স্থান।',
    photoUrl: '',
    orderIndex: 6,
    isPlaceholder: true,
    published: true,
  },
];

export const INITIAL_SAMPLE_ACHIEVEMENTS: Omit<AchievementItem, 'id'>[] = [
  {
    titleEn: 'Sample Achievement Slot (Replace with Verified Record)',
    titleBn: 'নমুনা অর্জন এন্ট্রি (যাচাইকৃত তথ্য যুক্ত করুন)',
    category: 'Recognitions',
    dateLabel: 'Pending Verification',
    descriptionEn:
      'Only verified awards, competitions, and stage recognitions should be published here. Use Admin Panel → Achievements Management to add real honors and certificates.',
    descriptionBn:
      'এখানে কেবল যাচাইকৃত পুরস্কার ও স্বীকৃতি প্রকাশ করা উচিত। অ্যাডমিন প্যানেল থেকে প্রকৃত তথ্য ও সনদপত্র যুক্ত করুন।',
    imageUrl: CULTURAL_IMAGES.arts,
    isSample: true,
    published: true,
  },
];

export const INITIAL_SAMPLE_ARTICLES: Omit<ArticleItem, 'id'>[] = [
  {
    titleEn: 'Sample: The Meaning of Avilash in Student Culture',
    titleBn: 'নমুনা: শিক্ষার্থী সংস্কৃতিতে অভিলাষের তাৎপর্য',
    category: 'Culture',
    author: 'Editorial Board',
    dateLabel: '2026-01-15',
    summaryEn:
      'A sample editorial article exploring how creative clubs build confidence, empathy, and teamwork among students. Edit or replace this entry anytime from Admin Panel → Articles.',
    summaryBn:
      'সৃজনশীল সাংস্কৃতিক চর্চা কীভাবে শিক্ষার্থীদের আত্মবিশ্বাস, সহমর্মিতা ও দলগত চেতনা গড়ে তোলে—তা নিয়ে একটি নমুনা প্রবন্ধ। অ্যাডমিন প্যানেল থেকে যেকোনো সময় পরিবর্তন বা মুছে ফেলা যাবে।',
    contentEn:
      'This is a clearly labeled sample article demonstrating how published editorial stories appear on Avilash. From rehearsal rooms to auditorium stages, cultural practice invites students to listen thoughtfully, express ideas with grace, and celebrate Bengali heritage together.\n\nAdministrators can edit the title, summary, full body, image, category, publication date, and visibility status directly from the Admin Panel without touching any code.',
    contentBn:
      'এটি একটি নমুনা প্রবন্ধ, যা অ্যাডমিন প্যানেল থেকে প্রকাশ করার পর ওয়েবসাইটে কীভাবে দেখাবে তা প্রদর্শন করে। মহড়া কক্ষ থেকে শুরু করে বিদ্যালয়ের মঞ্চ পর্যন্ত সাংস্কৃতিক চর্চা শিক্ষার্থীদের সহমর্মিতা, শৃঙ্খলা ও সৃজনশীল আত্মবিশ্বাস গড়ে তোলে।\n\nপ্রশাসকরা অ্যাডমিন প্যানেল থেকে সরাসরি শিরোনাম, সারসংক্ষেপ, মূল লেখা, ছবি, বিভাগ ও প্রকাশের তারিখ হালনাগাদ করতে পারবেন।',
    imageUrl: CULTURAL_IMAGES.hero,
    isSample: true,
    published: true,
  },
  {
    titleEn: 'Sample: Preparing for Your First Stage Performance',
    titleBn: 'নমুনা: প্রথম মঞ্চ পরিবেশনার প্রস্তুতি',
    category: 'Theatre',
    author: 'Editorial Board',
    dateLabel: '2026-02-01',
    summaryEn:
      'Practical tips on voice projection, posture, and calming stage nerves before stepping into the spotlight.',
    summaryBn:
      'মঞ্চে ওঠার আগে কণ্ঠ নিয়ন্ত্রণ, দেহভঙ্গি ও আত্মবিশ্বাস ধরে রাখার কয়েকটি সহজ অনুশীলন।',
    contentEn:
      'Every memorable performance starts with steady preparation and supportive peers. Focus on clear breathing, slow articulation during rehearsals, and knowing the cue transitions for your team.\n\nRemember the core pledge of Avilash: we work together not to defeat one another, but to lift each other\'s talents forward.',
    contentBn:
      'প্রতিটি সুন্দর পরিবেশনার পেছনে থাকে নিয়মিত অনুশীলন ও সহকর্মীদের সহযোগিতা। মহড়ার সময় স্পষ্ট উচ্চারণ, স্বাভাবিক শ্বাস-প্রশ্বাস এবং দলের সবার সঙ্গে সমন্বয় বজায় রাখার চেষ্টা করুন।\n\nঅভিলাষের মূল অঙ্গীকার মনে রাখুন: আমরা একে অপরকে হারানোর জন্য নয়, একে অপরের প্রতিভাকে এগিয়ে নেওয়ার জন্য একসাথে কাজ করি।',
    imageUrl: CULTURAL_IMAGES.theatre,
    isSample: true,
    published: true,
  },
];
