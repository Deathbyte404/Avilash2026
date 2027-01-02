export type Language = 'en' | 'bn';

export type PageRoute =
  | '/'
  | '/about'
  | '/activities'
  | '/departments'
  | '/simulator'
  | '/events'
  | '/articles'
  | '/gallery'
  | '/official-things'
  | '/videos'
  | '/team'
  | '/achievements'
  | '/notices'
  | '/rulebook'
  | '/join'
  | '/contact'
  | '/admin';

export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export type MemberRegistryStatus = 'pending' | 'approved' | 'rejected' | 'removed';

export type MemberLifecycleStatus = 'active' | 'inactive' | 'removed';

export type MemberAuditAction =
  | 'approved'
  | 'rejected'
  | 'pending'
  | 'manual_create'
  | 'edited'
  | 'removed'
  | 'reactivated'
  | 'allow_reapply_changed'
  | 'registry_synced';

export interface MemberAuditLog {
  id: string;
  action: MemberAuditAction;
  memberId: string;
  applicationId: string;
  studentKey: string;
  membershipId: string;
  displayName: string;
  note: string;
  performedByUid: string;
  performedByName: string;
  createdAt?: unknown;
}

export interface MembershipApplication {
  id: string;
  referenceNumber: string;
  studentKey?: string;
  fullName: string;
  studentId: string;
  studentClass: string;
  section: string;
  contactNumber: string;
  email: string;
  interests: string[];
  preferredDepartment: string;
  hasParticipated: boolean;
  experienceDetails: string;
  motivation: string;
  skillsToDevelop: string;
  consentAccepted: boolean;
  guardianConsentConfirmed: boolean;
  status: ApplicationStatus;
  adminNotes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClubMember {
  id: string;
  membershipId?: string;
  displayName?: string;
  studentKey?: string;
  fullName: string;
  studentId: string;
  studentClass: string;
  section: string;
  department: string;
  contactNumber: string;
  email: string;
  applicationId: string;
  joinedLabel: string;
  active: boolean;
  memberStatus?: MemberLifecycleStatus;
  allowReapply?: boolean;
  removedAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MediaImageItem {
  url: string;
  pathname?: string;
  storagePath?: string;
  title?: string;
  alt?: string;
  caption?: string;
  size?: number;
  contentType?: string;
}

export interface MediaVideoItem {
  url: string;
  titleEn: string;
  titleBn?: string;
  descriptionEn?: string;
  descriptionBn?: string;
  thumbnailUrl?: string;
  published: boolean;
}

export type EventCategory =
  | 'Cultural Programs'
  | 'Theatre Performances'
  | 'Dance Performances'
  | 'Music Events'
  | 'Competitions'
  | 'Special Celebrations'
  | 'Workshops';

export interface CulturalEvent {
  id: string;
  titleEn: string;
  titleBn: string;
  category: EventCategory;
  status: 'Upcoming' | 'Past' | 'Draft';
  dateLabel: string;
  venue: string;
  descriptionEn: string;
  descriptionBn: string;
  imageUrl: string;
  imagePathname?: string;
  images?: MediaImageItem[];
  videos?: MediaVideoItem[];
  isSample: boolean;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ArticleCategory =
  | 'Culture'
  | 'Theatre'
  | 'Music'
  | 'Dance'
  | 'Literature'
  | 'Campus Stories'
  | 'Announcements';

export interface ArticleItem {
  id: string;
  titleEn: string;
  titleBn: string;
  category: ArticleCategory;
  author: string;
  dateLabel: string;
  summaryEn: string;
  summaryBn: string;
  contentEn: string;
  contentBn: string;
  imageUrl: string;
  imagePathname?: string;
  images?: MediaImageItem[];
  videos?: MediaVideoItem[];
  isSample: boolean;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type GalleryCategory =
  | 'Performances'
  | 'Rehearsals'
  | 'Behind the Scenes'
  | 'Events'
  | 'Team Moments'
  | 'Achievements';

export interface GalleryItem {
  id: string;
  titleEn: string;
  titleBn: string;
  category: GalleryCategory;
  mediaType: 'image' | 'video';
  mediaUrl: string;
  mediaPathname?: string;
  captionEn: string;
  captionBn: string;
  isSample: boolean;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GalleryAlbumPhoto {
  id: string;
  url: string;
  pathname?: string;
  storagePath?: string;
  title?: string;
  alt?: string;
  captionEn: string;
  captionBn: string;
  size?: number;
  contentType?: string;
  orderIndex: number;
}

export interface GalleryAlbum {
  id: string;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  category: GalleryCategory;
  coverImageUrl: string;
  coverImagePathname?: string;
  photos: GalleryAlbumPhoto[];
  videos?: MediaVideoItem[];
  isSample: boolean;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type NoticeCategory = 'Membership' | 'Audition' | 'Event' | 'Rehearsal' | 'Important';

export interface NoticeItem {
  id: string;
  titleEn: string;
  titleBn: string;
  category: NoticeCategory;
  dateLabel: string;
  bodyEn: string;
  bodyBn: string;
  attachmentUrl: string;
  attachmentLabel: string;
  videos?: MediaVideoItem[];
  pinned: boolean;
  isSample?: boolean;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type TeamGroup = 'Authority' | 'Advisors' | 'Leadership' | 'Coordinators' | 'Executive';

export interface TeamProfile {
  id: string;
  nameEn: string;
  nameBn: string;
  roleEn: string;
  roleBn: string;
  group: TeamGroup;
  department: string;
  bioEn: string;
  bioBn: string;
  photoUrl: string;
  photoPathname?: string;
  images?: MediaImageItem[];
  videos?: MediaVideoItem[];
  orderIndex: number;
  featured?: boolean;
  isPlaceholder: boolean;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AchievementCategory =
  | 'Awards'
  | 'Competitions'
  | 'Theatre'
  | 'School Events'
  | 'Recognitions';

export interface AchievementItem {
  id: string;
  titleEn: string;
  titleBn: string;
  category: AchievementCategory;
  dateLabel: string;
  descriptionEn: string;
  descriptionBn: string;
  fullDetailsEn?: string;
  fullDetailsBn?: string;
  imageUrl: string;
  imagePathname?: string;
  images?: MediaImageItem[];
  videos?: MediaVideoItem[];
  isSample: boolean;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type OfficialThingCategory =
  | 'Official Song'
  | 'Song Lyrics'
  | 'Music Release'
  | 'Official Poem'
  | 'Cultural Publication'
  | 'Official Announcement'
  | 'Creative Work';

export interface OfficialThingItem {
  id: string;
  titleEn: string;
  titleBn: string;
  category: OfficialThingCategory;
  dateLabel: string;
  descriptionEn: string;
  descriptionBn: string;
  lyricsOrContentEn?: string;
  lyricsOrContentBn?: string;
  imageUrl: string;
  imagePathname?: string;
  images?: MediaImageItem[];
  audioUrl?: string;
  videoUrl?: string;
  videos?: MediaVideoItem[];
  orderIndex: number;
  featured?: boolean;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type VideoCategory =
  | 'Official Videos'
  | 'Performances'
  | 'Event Recordings'
  | 'Promotional'
  | 'Rehearsals'
  | 'Cultural Clips';

export interface VideoItem {
  id: string;
  titleEn: string;
  titleBn: string;
  category: VideoCategory;
  descriptionEn: string;
  descriptionBn: string;
  videoUrl: string;
  thumbnailUrl: string;
  thumbnailPathname?: string;
  dateLabel?: string;
  orderIndex: number;
  featured?: boolean;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SiteContent {
  // Hero
  heroKickerEn?: string;
  heroKickerBn?: string;
  heroTitleEn: string;
  heroTitleBn: string;
  heroSubtitleBn: string;
  heroSubtitleEn: string;
  heroDescriptionEn: string;
  heroDescriptionBn: string;
  heroImageUrl: string;
  heroImagePathname?: string;
  heroImages?: MediaImageItem[];
  heroSlideshowEnabled?: boolean;
  heroSlideDurationSec?: number;
  heroPrimaryBtnEn?: string;
  heroPrimaryBtnBn?: string;
  heroPrimaryBtnRoute?: string;
  heroSecondaryBtnEn?: string;
  heroSecondaryBtnBn?: string;
  heroSecondaryBtnRoute?: string;
  // Home Welcome / Intro
  welcomeHeadingBn: string;
  welcomeHeadingEn: string;
  welcomeBodyBn: string;
  welcomeBodyEn: string;
  promoTextEn?: string;
  promoTextBn?: string;
  // Home About Preview
  aboutPreviewKickerEn?: string;
  aboutPreviewKickerBn?: string;
  aboutPreviewHeadingEn?: string;
  aboutPreviewHeadingBn?: string;
  aboutPreviewImageUrl?: string;
  aboutPreviewImagePathname?: string;
  aboutPreviewImages?: MediaImageItem[];
  // Home Sections Headings & Toggles
  activitiesKickerEn?: string;
  activitiesKickerBn?: string;
  activitiesHeadingEn?: string;
  activitiesHeadingBn?: string;
  featuredEventsKickerEn?: string;
  featuredEventsKickerBn?: string;
  featuredEventsHeadingEn?: string;
  featuredEventsHeadingBn?: string;
  featuredArticlesKickerEn?: string;
  featuredArticlesKickerBn?: string;
  featuredArticlesHeadingEn?: string;
  featuredArticlesHeadingBn?: string;
  featuredDepartmentsHeadingEn?: string;
  featuredDepartmentsHeadingBn?: string;
  showFeaturedEvents?: boolean;
  showFeaturedArticles?: boolean;
  showFeaturedDepartments?: boolean;
  showTeamPreview?: boolean;
  teamPreviewHeadingEn?: string;
  teamPreviewHeadingBn?: string;
  showOfficialThingsPreview?: boolean;
  officialThingsPreviewHeadingEn?: string;
  officialThingsPreviewHeadingBn?: string;
  showVideosPreview?: boolean;
  videosPreviewHeadingEn?: string;
  videosPreviewHeadingBn?: string;
  homeVideos?: MediaVideoItem[];
  // About Page
  aboutHeroKickerEn?: string;
  aboutHeroKickerBn?: string;
  aboutHeroTitleEn?: string;
  aboutHeroTitleBn?: string;
  aboutHeroSubtitleEn?: string;
  aboutHeroSubtitleBn?: string;
  storyHeadingEn?: string;
  storyHeadingBn?: string;
  storyBodyEn: string;
  storyBodyBn: string;
  storyExtraEn?: string;
  storyExtraBn?: string;
  aboutImageUrl?: string;
  aboutImagePathname?: string;
  aboutImages?: MediaImageItem[];
  aboutVideos?: MediaVideoItem[];
  visionHeadingEn?: string;
  visionHeadingBn?: string;
  visionEn: string;
  visionBn: string;
  missionHeadingEn?: string;
  missionHeadingBn?: string;
  missionEn: string;
  missionBn: string;
  objectivesHeadingEn?: string;
  objectivesHeadingBn?: string;
  objectivesEn?: string;
  objectivesBn?: string;
  whyHeadingEn?: string;
  whyHeadingBn?: string;
  whyBodyEn?: string;
  whyBodyBn?: string;
  journeyHeadingEn?: string;
  journeyHeadingBn?: string;
  journeyBodyEn?: string;
  journeyBodyBn?: string;
  // Pledge & CTA
  pledgeBn: string;
  pledgeEn: string;
  ctaKickerEn?: string;
  ctaKickerBn?: string;
  ctaHeadingEn: string;
  ctaHeadingBn?: string;
  ctaSubtitleBn: string;
  ctaSubtitleEn?: string;
  ctaBtnEn?: string;
  ctaBtnBn?: string;
  ctaBtnRoute?: string;
  // Contact & Social
  officialEmail: string;
  officialPhone: string;
  facebookUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  addressEn: string;
  addressBn: string;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface ContactMessage {
  id: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  status: 'new' | 'reviewed';
  createdAt?: unknown;
}

export interface AdminUser {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: 'owner' | 'admin';
  addedBy: string;
  createdAt?: unknown;
}

export interface Department {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  shortDescEn: string;
  shortDescBn: string;
  fullDescEn: string;
  fullDescBn: string;
  activitiesEn: string[];
  activitiesBn: string[];
  skillsEn: string[];
  skillsBn: string[];
  imageUrl: string;
  imagePathname?: string;
  images?: MediaImageItem[];
  videos?: MediaVideoItem[];
  orderIndex?: number;
  published?: boolean;
  isSample?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type SimulatorSongCategory =
  | 'Rabindra Sangeet'
  | 'Nazrul Geeti'
  | 'Baul & Folk'
  | 'Raga Practice'
  | 'Alankar & Basics'
  | 'Patriotic & Cultural';

export type SimulatorRightsStatus = 'public_domain' | 'authorized' | 'needs_authorization';

export interface SimulatorSongLine {
  labelEn?: string;
  labelBn?: string;
  lyrics?: string;
  notation: string;
}

export interface SimulatorSong {
  id: string;
  titleEn: string;
  titleBn: string;
  composerEn: string;
  composerBn: string;
  category: SimulatorSongCategory;
  ragaId: string;
  ragaLabel: string;
  taalLabel?: string;
  tonicMidiOffset: number;
  tempoBpm: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  rightsStatus: SimulatorRightsStatus;
  rightsNoteEn?: string;
  rightsNoteBn?: string;
  instructionsEn?: string;
  instructionsBn?: string;
  demoAudioUrl?: string;
  lines: SimulatorSongLine[];
  orderIndex: number;
  featured?: boolean;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

