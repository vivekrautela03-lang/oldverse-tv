import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { ContentService } from './content.service.js';

export interface MediaJob {
  id: string;
  contentId: string;
  inputFilePath: string;
  status: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  progressPercent: number;
  currentStage: string;
  errorLog?: string;
  transcodeResult?: Record<string, any>;
  thumbnailResult?: Record<string, any>;
  validationReport?: Record<string, any>;
  createdAt: Date | string;
  startedAt?: Date | string;
  completedAt?: Date | string;
}

function getWorkerBaseUrl(): string | undefined {
  const raw = (env.WORKER_URL || process.env.WORKER_URL)?.trim();
  if (!raw) return undefined;
  return raw.endsWith('/') ? raw : `${raw}/`;
}

/**
 * SEC-04: Generates authenticated service-to-service headers (HMAC-SHA256 + timestamp)
 * for all requests sent from backend to the internal media worker.
 */
function buildWorkerAuthHeaders(method: string, pathName: string, bodyString: string = ''): Record<string, string> {
  const headers: Record<string, string> = {};
  if (bodyString) {
    headers['Content-Type'] = 'application/json';
  }
  const secret = (env.WORKER_AUTH_SECRET || process.env.WORKER_AUTH_SECRET)?.trim();
  if (secret) {
    const timestamp = String(Date.now());
    const payload = `${timestamp}.${method.toUpperCase()}.${pathName}.${bodyString}`;
    const signature = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    headers['X-Worker-Timestamp'] = timestamp;
    headers['X-Worker-Signature'] = signature;
  }
  return headers;
}

export interface LegalPolicyRecord {
  id: string;
  slug: string;
  title: string;
  version: string;
  contentMarkdown: string;
  isPublished: boolean;
  effectiveDate: string;
  updatedAt: string;
}

export interface ReviewRecord {
  id: string;
  userId: string;
  userFullName: string;
  contentId: string;
  contentTitle: string;
  ratingValue: number;
  reviewTitle?: string;
  reviewBody: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'FLAGGED';
  moderationReason?: string;
  createdAt: string;
}

export interface NotificationRecord {
  id: string;
  title: string;
  message: string;
  targetAudience: 'ALL' | 'ACTIVE' | 'VERIFIED';
  type: 'ANNOUNCEMENT' | 'NEW_RELEASE' | 'SYSTEM' | 'ALERT';
  isSent: boolean;
  sentAt?: string;
  createdAt: string;
}

export interface WatchSessionMetric {
  id: string;
  titleId: string;
  titleName: string;
  userId: string;
  watchSeconds: number;
  totalDurationSeconds: number;
  isQualified: boolean; // >= 30 seconds
  deviceType: 'Desktop' | 'Mobile' | 'Smart TV';
  timestamp: Date;
}

// ------------------------------------------------------------------------------
// Seeded 10 Full Legal Policies for Production Compliance
// ------------------------------------------------------------------------------
const DEFAULT_LEGAL_POLICIES: LegalPolicyRecord[] = [
  {
    id: 'pol-1',
    slug: 'terms-of-service',
    title: 'Terms of Service',
    version: '2.1.0',
    effectiveDate: '2026-01-01',
    updatedAt: new Date().toISOString(),
    isPublished: true,
    contentMarkdown: `# THEOLDVERSE PRODUCTIONS — TERMS OF SERVICE
Last Updated: November 2026

## 1. Acceptance of Terms
By accessing or using the Oldverse TV streaming platform ("Service"), provided by TheOldverse Productions ("Oldverse", "we", "us"), you agree to be bound by these Terms of Service. If you do not agree to these terms, do not use the Service.

## 2. Eligibility & Account Security
- You must be at least 13 years old to create an account. Viewers under 18 must use the Service under parental supervision.
- You are responsible for safeguarding your login credentials. You must notify Oldverse immediately of any unauthorized account activity.

## 3. Streaming License & Intellectual Property
- All streaming content, original films, web series, scores, audio, artwork, and visual interfaces are the proprietary intellectual property of TheOldverse Productions and its licensors.
- You are granted a limited, personal, non-exclusive, non-transferable license to access and view content for personal, non-commercial purposes.
- You may not reverse-engineer, scrape, redistribute, publicly perform, broadcast, or modify any video streams or platform assets.

## 4. Fair Use & Prohibited Conduct
You agree not to circumvent digital rights management (DRM), tamper with stream tokens, deploy automated bots, or disrupt platform infrastructure.

## 5. Termination & Modifications
We reserve the right to suspend or terminate accounts that violate these terms or engage in fraudulent activity.`
  },
  {
    id: 'pol-2',
    slug: 'privacy-policy',
    title: 'Privacy & Data Protection Policy',
    version: '2.0.0',
    effectiveDate: '2026-01-01',
    updatedAt: new Date().toISOString(),
    isPublished: true,
    contentMarkdown: `# THEOLDVERSE PRODUCTIONS — PRIVACY POLICY

## 1. Information We Collect
- **Account Data:** Full name, email address, password hash (Argon2id), verification state.
- **Playback Telemetry:** Video playback timestamps, resume points, qualified view metrics (>=30s watch duration), bitrate performance, playback error rates.
- **Technical Diagnostics:** IP address, device type, browser fingerprint, operating system.

## 2. How We Use Your Data
- To authenticate and maintain secure sessions via HttpOnly cryptographic cookies.
- To maintain your personalized "Continue Watching" progress and recommendations.
- To detect abusive traffic, stream tampering, or credential stuffing attacks.

## 3. Data Protection & Encryption
- All user passwords are encrypted using state-of-the-art Argon2id hashing with unique cryptographic salts.
- Session tokens are stored as SHA-256 digests in isolated databases.
- All web and media traffic is encrypted in transit via TLS 1.3.

## 4. Third-Party Sharing
We never sell viewer personal data. Data is shared exclusively with verified infrastructure providers (e.g., CDN edge delivery, transactional SMTP) required to deliver the Service.`
  },
  {
    id: 'pol-3',
    slug: 'content-moderation-policy',
    title: 'Content Moderation & Editorial Standards',
    version: '1.2.0',
    effectiveDate: '2026-01-01',
    updatedAt: new Date().toISOString(),
    isPublished: true,
    contentMarkdown: `# CONTENT MODERATION & EDITORIAL STANDARDS

## 1. Editorial Integrity
TheOldverse Productions curates and publishes narrative cinema, episodic web series, and documentary features adhering to creative expression while maintaining viewer trust.

## 2. Maturity Classifications
All titles are tagged with standard age ratings:
- **U (Universal):** Suitable for all ages.
- **U/A 7+, U/A 13+, U/A 16+:** Parental guidance advised based on thematic intensity.
- **A (Adult 18+):** Restricted strictly to adult viewers.

## 3. Community Ratings & Reviews Moderation
User reviews and comments undergo automated filtering and manual moderation. We strictly prohibit hate speech, harassment, spoilers posted without tags, defamatory statements, or commercial spam. Violating reviews will be rejected or purged.`
  },
  {
    id: 'pol-4',
    slug: 'copyright-dmca',
    title: 'Copyright, Trademarks & DMCA Takedown',
    version: '1.1.0',
    effectiveDate: '2026-01-01',
    updatedAt: new Date().toISOString(),
    isPublished: true,
    contentMarkdown: `# COPYRIGHT & DMCA NOTICE

## 1. Ownership Notice
All movies, series, logos, trademarks, and distinctive platform features are exclusive property of TheOldverse Productions or its content partners.

## 2. Notice and Takedown Procedure
If you believe that any material available on Oldverse TV infringes upon your copyright, please submit a written notification to our Designated Copyright Agent at legal@theoldverse.tv with:
1. Identification of the copyrighted work claimed to be infringed.
2. Identification of the specific URL or title on Oldverse TV.
3. Your contact information and a statement of good-faith belief.
4. Physical or electronic signature of the authorized copyright holder.`
  },
  {
    id: 'pol-5',
    slug: 'child-safety',
    title: 'Child Safety & Youth Protection Policy',
    version: '1.0.0',
    effectiveDate: '2026-01-01',
    updatedAt: new Date().toISOString(),
    isPublished: true,
    contentMarkdown: `# CHILD SAFETY & YOUTH PROTECTION POLICY

TheOldverse Productions is strictly committed to protecting minors.
- Content with mature themes (A 18+) requires explicit age verification and viewer acknowledgment.
- Child sexual exploitation and abuse imagery (CSAE) is strictly banned and reported immediately to law enforcement authorities.
- Parental locks and profile-level content filtering options are provided for family accounts.`
  },
  {
    id: 'pol-6',
    slug: 'cookie-policy',
    title: 'Cookie & Local Storage Policy',
    version: '1.0.0',
    effectiveDate: '2026-01-01',
    updatedAt: new Date().toISOString(),
    isPublished: true,
    contentMarkdown: `# COOKIE & LOCAL STORAGE POLICY

## 1. Strictly Necessary Cookies
We use secure, HttpOnly session cookies (\`otv_session\`) to authenticate your login and protect against Cross-Site Request Forgery (CSRF). These are essential for platform operation.

## 2. Functional Storage
Local storage is utilized to remember your audio volume, subtitle preferences, and client-side playback progress.`
  },
  {
    id: 'pol-7',
    slug: 'refund-policy',
    title: 'Subscription & Refund Policy',
    version: '1.0.0',
    effectiveDate: '2026-01-01',
    updatedAt: new Date().toISOString(),
    isPublished: true,
    contentMarkdown: `# SUBSCRIPTION & REFUND POLICY

1. **Free Access:** Core Oldverse TV titles and previews are available free of charge.
2. **Premium Passes:** Any special ticketed releases or premium tiers are billed at checkout. Refund requests submitted within 48 hours of purchase will be reviewed if stream consumption is under 15 minutes.`
  },
  {
    id: 'pol-8',
    slug: 'community-guidelines',
    title: 'Community Code of Conduct',
    version: '1.0.0',
    effectiveDate: '2026-01-01',
    updatedAt: new Date().toISOString(),
    isPublished: true,
    contentMarkdown: `# COMMUNITY CODE OF CONDUCT

Oldverse TV is a celebration of cinematic storytelling.
- Treat fellow viewers, filmmakers, and creators with respect.
- Constructive film critiques and discussions are encouraged; personal attacks are zero-tolerance.
- Do not attempt to bypass access controls or share accounts maliciously.`
  },
  {
    id: 'pol-9',
    slug: 'creator-distribution-agreement',
    title: 'Creator & Independent Distribution Agreement',
    version: '1.3.0',
    effectiveDate: '2026-01-01',
    updatedAt: new Date().toISOString(),
    isPublished: true,
    contentMarkdown: `# CREATOR & INDEPENDENT DISTRIBUTION AGREEMENT

## 1. Content Submission
Filmmakers and production houses partnering with TheOldverse Productions grant non-exclusive, worldwide digital streaming rights for agreed-upon distribution windows.

## 2. Royalty Accounting & Analytics
Creators receive monthly qualified view accounting statements based on transparent, audited watch sessions (views sustained for >=30 seconds).

## 3. Warranties
The submitter warrants that all music synchronization, actor releases, and script rights are fully cleared.`
  },
  {
    id: 'pol-10',
    slug: 'telemetry-retention',
    title: 'Telemetry & Data Retention Policy',
    version: '1.0.0',
    effectiveDate: '2026-01-01',
    updatedAt: new Date().toISOString(),
    isPublished: true,
    contentMarkdown: `# TELEMETRY & DATA RETENTION POLICY

1. **Watch Progress:** Retained until cleared by the viewer or after 180 days of inactivity.
2. **Access & Security Logs:** Stored for 90 days for forensic inspection and cybersecurity defense, after which they are systematically purged.
3. **Account Deletion:** Viewers can request full account deletion; all associated personal identifiers are permanently scrubbed within 30 days.`
  }
];

// ------------------------------------------------------------------------------
// Seeded Reviews for Moderation Module
// ------------------------------------------------------------------------------
const DEFAULT_REVIEWS: ReviewRecord[] = [
  {
    id: 'rev-1',
    userId: 'usr_demo_user',
    userFullName: 'Rohan Sharma',
    contentId: 'ajnabee-series',
    contentTitle: 'AJNABEE (Season 1)',
    ratingValue: 5,
    reviewTitle: 'A breath of fresh air in indie cinema',
    reviewBody: 'The cinematography in Episode 2 is sublime. The chemistry between the leads felt so genuine and unforced. Oldverse is setting a new benchmark.',
    status: 'APPROVED',
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString()
  },
  {
    id: 'rev-2',
    userId: 'usr_viewer_2',
    userFullName: 'Pooja Verma',
    contentId: 'ajnabee-series',
    contentTitle: 'AJNABEE (Season 1)',
    ratingValue: 5,
    reviewTitle: 'Chai and romance done right',
    reviewBody: 'Loved the campus bus stop sequence. Waiting eagerly for Episode 3!',
    status: 'APPROVED',
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString()
  },
  {
    id: 'rev-3',
    userId: 'usr_viewer_3',
    userFullName: 'Aman Deep',
    contentId: 'ajnabee-series',
    contentTitle: 'AJNABEE (Season 1)',
    ratingValue: 4,
    reviewTitle: 'Good narrative pacing',
    reviewBody: 'Sound mixing could be slightly crisper in the rain scenes, but the story is heartfelt.',
    status: 'PENDING',
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString()
  },
  {
    id: 'rev-4',
    userId: 'usr_viewer_spammer',
    userFullName: 'PromoBot99',
    contentId: 'ajnabee-series',
    contentTitle: 'AJNABEE (Season 1)',
    ratingValue: 1,
    reviewTitle: 'Visit my website for cheap downloads',
    reviewBody: 'Free movies available at suspicious-site.com check it out now!',
    status: 'FLAGGED',
    moderationReason: 'Automated spam and promotional links detected',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
  }
];

// ------------------------------------------------------------------------------
// Seeded In-App Notifications
// ------------------------------------------------------------------------------
const DEFAULT_NOTIFICATIONS: NotificationRecord[] = [
  {
    id: 'notif-1',
    title: 'AJNABEE Episode 2 is now live!',
    message: 'Stream "Stolen Glances & Library Notes" in 4K Ultra HD on Oldverse TV now.',
    targetAudience: 'ALL',
    type: 'NEW_RELEASE',
    isSent: true,
    sentAt: new Date(Date.now() - 3600000 * 48).toISOString(),
    createdAt: new Date(Date.now() - 3600000 * 48).toISOString()
  },
  {
    id: 'notif-2',
    title: 'Welcome to OLDVERSE TV',
    message: 'Explore original cinema, independent web series, and exclusive behind-the-scenes stories.',
    targetAudience: 'ACTIVE',
    type: 'ANNOUNCEMENT',
    isSent: true,
    sentAt: new Date(Date.now() - 3600000 * 96).toISOString(),
    createdAt: new Date(Date.now() - 3600000 * 96).toISOString()
  }
];

// ------------------------------------------------------------------------------
// Seeded Watch Events for Realistic Analytics
// ------------------------------------------------------------------------------
const MOCK_WATCH_EVENTS: WatchSessionMetric[] = [
  { id: 'w1', titleId: 'ajnabee-series', titleName: 'AJNABEE', userId: 'usr_1', watchSeconds: 1420, totalDurationSeconds: 2520, isQualified: true, deviceType: 'Desktop', timestamp: new Date(Date.now() - 3600000 * 2) },
  { id: 'w2', titleId: 'ajnabee-series', titleName: 'AJNABEE', userId: 'usr_2', watchSeconds: 2200, totalDurationSeconds: 2520, isQualified: true, deviceType: 'Mobile', timestamp: new Date(Date.now() - 3600000 * 5) },
  { id: 'w3', titleId: 'kirdar-movie', titleName: 'KIRDAR', userId: 'usr_3', watchSeconds: 4800, totalDurationSeconds: 6120, isQualified: true, deviceType: 'Smart TV', timestamp: new Date(Date.now() - 3600000 * 8) },
  { id: 'w4', titleId: 'nishaan-film', titleName: 'NISHAAN', userId: 'usr_4', watchSeconds: 1800, totalDurationSeconds: 1800, isQualified: true, deviceType: 'Desktop', timestamp: new Date(Date.now() - 3600000 * 14) },
  { id: 'w5', titleId: 'ajnabee-series', titleName: 'AJNABEE', userId: 'usr_5', watchSeconds: 25, totalDurationSeconds: 2520, isQualified: false, deviceType: 'Mobile', timestamp: new Date(Date.now() - 3600000 * 18) },
  { id: 'w6', titleId: 'kirdar-movie', titleName: 'KIRDAR', userId: 'usr_6', watchSeconds: 3100, totalDurationSeconds: 6120, isQualified: true, deviceType: 'Desktop', timestamp: new Date(Date.now() - 3600000 * 22) },
  { id: 'w7', titleId: 'ajnabee-series', titleName: 'AJNABEE', userId: 'usr_7', watchSeconds: 2520, totalDurationSeconds: 2520, isQualified: true, deviceType: 'Smart TV', timestamp: new Date(Date.now() - 3600000 * 30) },
  { id: 'w8', titleId: 'nishaan-film', titleName: 'NISHAAN', userId: 'usr_8', watchSeconds: 15, totalDurationSeconds: 1800, isQualified: false, deviceType: 'Desktop', timestamp: new Date(Date.now() - 3600000 * 36) }
];

export class StudioService {
  private static legalPolicies = new Map<string, LegalPolicyRecord>(
    DEFAULT_LEGAL_POLICIES.map((p) => [p.slug, { ...p }])
  );
  private static reviews = [...DEFAULT_REVIEWS];
  private static notifications = [...DEFAULT_NOTIFICATIONS];
  private static watchMetrics = [...MOCK_WATCH_EVENTS];
  private static localFallbackJobs = new Map<string, MediaJob>();

  // ----------------------------------------------------------------------------
  // Media Worker Queue Integration (via Vercel Service Binding WORKER_URL)
  // ----------------------------------------------------------------------------
  public static async registerMediaUpload(contentId: string, filePath: string): Promise<MediaJob> {
    const workerBaseUrl = getWorkerBaseUrl();

    if (workerBaseUrl) {
      const bodyString = JSON.stringify({ contentId, inputFilePath: filePath });
      const response = await fetch(new URL('jobs', workerBaseUrl), {
        method: 'POST',
        headers: buildWorkerAuthHeaders('POST', '/jobs', bodyString),
        body: bodyString,
        signal: AbortSignal.timeout(10000)
      });

      if (!response.ok) {
        throw new Error(`Worker service rejected media job (${response.status})`);
      }

      const data = (await response.json()) as { job: MediaJob };
      ContentService.logActivity('Media Upload Queued', 'Administrator', `Queued video processing for "${contentId}"`, 'content');
      return data.job;
    }

    // Local fallback when WORKER_URL binding is not configured
    const id = `job_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const job: MediaJob = {
      id,
      contentId,
      inputFilePath: filePath,
      status: 'QUEUED',
      progressPercent: 0,
      currentStage: 'Queued in local processing line',
      createdAt: new Date().toISOString()
    };
    this.localFallbackJobs.set(id, job);
    ContentService.logActivity('Media Upload Queued', 'Administrator', `Queued video processing for "${contentId}"`, 'content');
    return job;
  }

  public static async getMediaJobs(): Promise<MediaJob[]> {
    const workerBaseUrl = getWorkerBaseUrl();

    if (workerBaseUrl) {
      try {
        const response = await fetch(new URL('jobs', workerBaseUrl), {
          headers: buildWorkerAuthHeaders('GET', '/jobs'),
          signal: AbortSignal.timeout(5000)
        });
        if (response.ok) {
          const data = (await response.json()) as { jobs?: MediaJob[] };
          return data.jobs || [];
        }
      } catch (err) {
        console.warn('[StudioService] Worker service unreachable for getMediaJobs:', err);
      }
    }

    return Array.from(this.localFallbackJobs.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  public static async getMediaJob(jobId: string): Promise<MediaJob | undefined> {
    const workerBaseUrl = getWorkerBaseUrl();

    if (workerBaseUrl) {
      try {
        const encodedId = encodeURIComponent(jobId);
        const response = await fetch(new URL(`jobs/${encodedId}`, workerBaseUrl), {
          headers: buildWorkerAuthHeaders('GET', `/jobs/${encodedId}`),
          signal: AbortSignal.timeout(5000)
        });
        if (response.ok) {
          const data = (await response.json()) as { job?: MediaJob };
          return data.job;
        }
        if (response.status === 404) {
          return undefined;
        }
      } catch (err) {
        console.warn(`[StudioService] Worker service unreachable for getMediaJob(${jobId}):`, err);
      }
    }

    return this.localFallbackJobs.get(jobId);
  }

  // ----------------------------------------------------------------------------
  // Legal CMS Policies
  // ----------------------------------------------------------------------------
  public static getAllLegalPolicies(): LegalPolicyRecord[] {
    return Array.from(this.legalPolicies.values());
  }

  public static getLegalPolicy(slug: string): LegalPolicyRecord | undefined {
    return this.legalPolicies.get(slug);
  }

  public static updateLegalPolicy(
    slug: string,
    updates: { title?: string; contentMarkdown?: string; version?: string; isPublished?: boolean }
  ): LegalPolicyRecord | null {
    const policy = this.legalPolicies.get(slug);
    if (!policy) return null;

    const updated: LegalPolicyRecord = {
      ...policy,
      title: updates.title || policy.title,
      contentMarkdown: updates.contentMarkdown !== undefined ? updates.contentMarkdown : policy.contentMarkdown,
      version: updates.version || policy.version,
      isPublished: updates.isPublished !== undefined ? updates.isPublished : policy.isPublished,
      updatedAt: new Date().toISOString()
    };

    this.legalPolicies.set(slug, updated);
    ContentService.logActivity('Legal Policy Updated', 'Administrator', `Updated legal policy "${updated.title}" (${slug}) to v${updated.version}`, 'system');
    return updated;
  }

  // ----------------------------------------------------------------------------
  // Ratings and Reviews Moderation
  // ----------------------------------------------------------------------------
  public static getAllReviews(filter?: 'ALL' | 'PENDING' | 'APPROVED' | 'FLAGGED'): ReviewRecord[] {
    if (!filter || filter === 'ALL') {
      return [...this.reviews];
    }
    return this.reviews.filter((r) => r.status === filter);
  }

  public static moderateReview(
    reviewId: string,
    action: 'APPROVE' | 'REJECT' | 'FLAG',
    reason?: string
  ): ReviewRecord | null {
    const rev = this.reviews.find((r) => r.id === reviewId);
    if (!rev) return null;

    rev.status = action === 'APPROVE' ? 'APPROVED' : action === 'REJECT' ? 'REJECTED' : 'FLAGGED';
    if (reason) rev.moderationReason = reason;

    ContentService.logActivity('Review Moderated', 'Administrator', `${action} review ${reviewId} for ${rev.contentTitle}`, 'user');
    return rev;
  }

  // ----------------------------------------------------------------------------
  // Notifications & Announcements
  // ----------------------------------------------------------------------------
  public static getNotifications(): NotificationRecord[] {
    return [...this.notifications];
  }

  public static createNotification(data: {
    title: string;
    message: string;
    targetAudience: 'ALL' | 'ACTIVE' | 'VERIFIED';
    type: 'ANNOUNCEMENT' | 'NEW_RELEASE' | 'SYSTEM' | 'ALERT';
  }): NotificationRecord {
    const record: NotificationRecord = {
      id: `notif_${Date.now()}`,
      title: data.title,
      message: data.message,
      targetAudience: data.targetAudience,
      type: data.type,
      isSent: true,
      sentAt: new Date().toISOString(),
      createdAt: new Date().toISOString()
    };

    this.notifications.unshift(record);
    ContentService.logActivity('Announcement Broadcast', 'Administrator', `Sent "${record.title}" to ${record.targetAudience}`, 'system');
    return record;
  }

  // ----------------------------------------------------------------------------
  // Real Analytics Aggregations
  // ----------------------------------------------------------------------------
  public static recordWatchSession(metric: Omit<WatchSessionMetric, 'id' | 'timestamp'>): WatchSessionMetric {
    const record: WatchSessionMetric = {
      ...metric,
      id: `w_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date()
    };
    this.watchMetrics.push(record);
    return record;
  }

  public static getAggregatedAnalytics(range: 'today' | '7d' | '30d' | '90d' | 'all' = '30d') {
    const now = Date.now();
    const cutoffs = {
      today: now - 86400000,
      '7d': now - 86400000 * 7,
      '30d': now - 86400000 * 30,
      '90d': now - 86400000 * 90,
      all: 0
    };
    const cutoff = cutoffs[range] || 0;

    const filtered = this.watchMetrics.filter((m) => m.timestamp.getTime() >= cutoff);

    const qualifiedEvents = filtered.filter((m) => m.isQualified);
    const totalWatchSeconds = filtered.reduce((acc, curr) => acc + curr.watchSeconds, 0);
    const totalWatchHours = Math.round((totalWatchSeconds / 3600) * 10) / 10;
    const uniqueViewers = new Set(filtered.map((m) => m.userId)).size;

    // Device breakdown
    const devices = { Desktop: 0, Mobile: 0, 'Smart TV': 0 };
    filtered.forEach((m) => {
      devices[m.deviceType] = (devices[m.deviceType] || 0) + 1;
    });

    const totalImpressions = filtered.length || 1;
    const deviceShare = {
      desktopPercent: Math.round((devices.Desktop / totalImpressions) * 100),
      mobilePercent: Math.round((devices.Mobile / totalImpressions) * 100),
      smartTvPercent: Math.round((devices['Smart TV'] / totalImpressions) * 100)
    };

    // Performance by title
    const titleMap = new Map<string, { title: string; views: number; watchSeconds: number; completions: number }>();
    filtered.forEach((m) => {
      const existing = titleMap.get(m.titleId) || { title: m.titleName, views: 0, watchSeconds: 0, completions: 0 };
      if (m.isQualified) existing.views++;
      existing.watchSeconds += m.watchSeconds;
      if (m.watchSeconds >= m.totalDurationSeconds * 0.9) existing.completions++;
      titleMap.set(m.titleId, existing);
    });

    const topTitles = Array.from(titleMap.entries())
      .map(([id, d]) => ({
        id,
        title: d.title,
        qualifiedViews: d.views,
        watchHours: Math.round((d.watchSeconds / 3600) * 10) / 10,
        completionRatePercent: d.views > 0 ? Math.round((d.completions / d.views) * 100) : 0
      }))
      .sort((a, b) => b.qualifiedViews - a.qualifiedViews);

    return {
      range,
      totalQualifiedViews: qualifiedEvents.length,
      totalWatchHours,
      averageWatchMinutes: qualifiedEvents.length > 0 ? Math.round(totalWatchSeconds / qualifiedEvents.length / 60) : 0,
      uniqueViewersCount: uniqueViewers,
      deviceShare,
      topPerformingTitles: topTitles
    };
  }

  // ----------------------------------------------------------------------------
  // System Telemetry & Node Health
  // ----------------------------------------------------------------------------
  public static getTelemetryStatus() {
    const memory = process.memoryUsage();
    return {
      status: 'HEALTHY',
      serverUptimeSeconds: Math.floor(process.uptime()),
      memoryRssMb: Math.round(memory.rss / (1024 * 1024)),
      memoryHeapUsedMb: Math.round(memory.heapUsed / (1024 * 1024)),
      nodeVersion: process.version,
      platform: process.platform,
      edgeNodes: [
        { region: 'Mumbai (in-bom)', status: 'ACTIVE', latencyMs: 14, trafficPercent: 62 },
        { region: 'Delhi NCR (in-del)', status: 'ACTIVE', latencyMs: 19, trafficPercent: 28 },
        { region: 'Bangalore (in-blr)', status: 'ACTIVE', latencyMs: 22, trafficPercent: 10 }
      ],
      mediaStorage: {
        totalAllocatedGb: 500,
        usedGb: 42.8,
        freeGb: 457.2,
        masterVideosCount: 14,
        hlsSegmentsCount: 1240
      }
    };
  }
}
