// ==============================================================================
// OLDVERSE TV & OLDVERSE STUDIO — SHARED CONTRACTS & SCHEMAS
// ==============================================================================

export type UserRole = 'USER' | 'ADMIN' | 'EDITOR' | 'MODERATOR' | 'OWNER';
export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';

export interface SafeUser {
  id: string;
  fullName: string;
  email: string;
  emailVerified: boolean;
  status: UserStatus;
  role: UserRole;
  createdAt: string | Date;
}

export type ContentType = 'MOVIE' | 'SERIES' | 'SHORT_FILM' | 'DOCUMENTARY' | 'SPECIAL';
export type PublishStatus = 'DRAFT' | 'IN_REVIEW' | 'SCHEDULED' | 'PUBLISHED' | 'ARCHIVED';

export interface ContentItemDto {
  id: string;
  title: string;
  slug: string;
  type: ContentType;
  status: PublishStatus;
  synopsis: string;
  description: string;
  kicker?: string;
  tagline?: string;
  releaseYear: number;
  runtimeMinutes?: number;
  maturityRating: string;
  matchScore: number;
  language: string;
  audioLanguages: string[];
  subtitleLanguages: string[];
  isOriginal: boolean;
  isFeatured: boolean;
  posterUrl: string;
  backdropUrl: string;
  trailerUrl?: string;
  videoUrl?: string;
  streamType: string;
  castMembers: string[];
  crewMembers?: Array<{ role: string; name: string }>;
  director?: string;
  producer?: string;
  distributionRights?: string;
  copyrightNotice?: string;
  publishedAt?: string | Date;
  scheduledPublishAt?: string | Date;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface EpisodeDto {
  id: string;
  seasonId: string;
  seriesId: string;
  episodeNumber: number;
  title: string;
  synopsis: string;
  durationSeconds: number;
  videoUrl: string;
  streamType: string;
  thumbnailUrl: string;
  introStartSeconds?: number;
  introEndSeconds?: number;
  creditsStartSeconds?: number;
  isPublished: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface SeasonDto {
  id: string;
  seriesId: string;
  seasonNumber: number;
  title: string;
  synopsis?: string;
  posterUrl?: string;
  releaseYear?: number;
  isPublished: boolean;
  episodes?: EpisodeDto[];
}

export interface HeroSlideDto {
  id: string;
  contentId: string;
  kicker?: string;
  titleOverride?: string;
  tagline?: string;
  narrativeParagraphs: string[];
  backdropOverride?: string;
  ctaText: string;
  ctaUrl?: string;
  displayOrder: number;
  isActive: boolean;
  content?: Partial<ContentItemDto>;
}

export interface CuratedRowDto {
  id: string;
  title: string;
  rowType: 'TRENDING' | 'NEW_RELEASES' | 'ORIGINALS' | 'TOP_10' | 'GENRE' | 'CUSTOM';
  genreSlug?: string;
  displayOrder: number;
  isActive: boolean;
  itemCount?: number;
  items?: Array<{ id: string; contentId: string; displayOrder: number; content?: Partial<ContentItemDto> }>;
}

export interface MediaJobDto {
  id: string;
  contentId: string;
  status: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  progressPercent: number;
  currentStage: string;
  errorLog?: string;
  masterManifestUrl?: string;
  renditions?: Array<{ resolution: string; bitrateKbps: number; manifestUrl: string }>;
  createdAt: string | Date;
}

export interface ReviewDto {
  id: string;
  userId: string;
  userFullName?: string;
  contentId: string;
  contentTitle?: string;
  ratingValue: number;
  reviewTitle?: string;
  reviewBody: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'FLAGGED';
  moderationReason?: string;
  createdAt: string | Date;
}

export interface NotificationDto {
  id: string;
  title: string;
  message: string;
  targetAudience: string;
  type: 'ANNOUNCEMENT' | 'NEW_RELEASE' | 'SYSTEM' | 'ALERT';
  isSent: boolean;
  sentAt?: string | Date;
  createdAt: string | Date;
}

export interface LegalPolicyDto {
  id: string;
  slug: string;
  title: string;
  version: string;
  contentMarkdown: string;
  isPublished: boolean;
  effectiveDate: string | Date;
  updatedAt: string | Date;
}

export interface StudioDashboardStats {
  totalMovies: number;
  totalSeries: number;
  totalEpisodes: number;
  totalRegisteredViewers: number;
  activeViewersCount: number;
  totalQualifiedViews: number;
  totalWatchHours: number;
  storageUsageGb: number;
  bandwidthUsageGb: number;
  activeQueueJobsCount: number;
  failedQueueJobsCount: number;
  topPerformingTitles: Array<{ id: string; title: string; views: number; watchHours: number }>;
  recentAuditLogs: Array<{ id: string; user: string; action: string; time: string }>;
  systemHealth: { status: 'OPTIMAL' | 'DEGRADED'; uptimeSeconds: number; cpuUsagePercent: number; memoryUsagePercent: number };
}
