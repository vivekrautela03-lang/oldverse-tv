import { z } from 'zod';
import { SECURITY_CONFIG } from '../config/security.js';

const SafeIdSchema = z
  .string()
  .trim()
  .min(1, 'ID is required')
  .max(100, 'ID is too long')
  .regex(/^[a-zA-Z0-9._-]+$/, 'ID may only contain alphanumeric characters, dots, hyphens, and underscores');

const SafeUrlOrPathSchema = z
  .string()
  .trim()
  .max(2048)
  .refine((val) => {
    if (!val) return true;
    if (val.startsWith('/')) return !val.startsWith('//') && !val.includes('..');
    try {
      const u = new URL(val);
      return u.protocol === 'https:' || u.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'Must be a valid http(s) URL or safe relative path');

export const AdminLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Valid email is required'),
  password: z.string().min(1, 'Password is required').max(128)
});

export const UpsertContentSchema = z.object({
  id: SafeIdSchema,
  title: z.string().trim().min(1, 'Title is required').max(200),
  kicker: z.string().trim().max(120).optional(),
  backdrop: SafeUrlOrPathSchema.optional(),
  matchScore: z.coerce.number().int().min(0).max(100).optional(),
  maturity: z.string().trim().max(32).optional(),
  durationOrSeasons: z.string().trim().max(64).optional(),
  genres: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
  description: z.string().trim().max(4000).optional(),
  tagline: z.string().trim().max(300).optional(),
  narrativeParagraphs: z.array(z.string().trim().max(2000)).max(10).optional(),
  badges: z.array(z.object({ text: z.string().trim().max(40), isAccent: z.boolean().optional() })).max(10).optional(),
  isOriginal: z.boolean().optional(),
  videoUrl: SafeUrlOrPathSchema.optional(),
  streamType: z.enum(['video/mp4', 'application/x-mpegURL']).optional(),
  episodes: z.array(z.any()).optional()
});

export const UpsertEpisodeSchema = z.object({
  id: SafeIdSchema.optional(),
  episodeNumber: z.coerce.number().int().min(1).max(1000).optional(),
  title: z.string().trim().min(1, 'Episode title is required').max(200),
  duration: z.string().trim().max(32).optional(),
  description: z.string().trim().max(3000).optional(),
  thumbnail: SafeUrlOrPathSchema.optional(),
  videoUrl: SafeUrlOrPathSchema.optional(),
  streamType: z.enum(['video/mp4', 'application/x-mpegURL']).optional()
});

export const ReorderEpisodesSchema = z.object({
  episodeIds: z.array(SafeIdSchema).min(1).max(500)
});

const ALLOWED_MEDIA_EXTENSIONS = /\.(mp4|mov|mkv|webm|m4v|mp3|wav|m4a|aac|flac)$/i;
const ALLOWED_MEDIA_MIME_PREFIXES = ['video/', 'audio/'];
const MAX_MEDIA_UPLOAD_BYTES = 5 * 1024 * 1024 * 1024; // 5 GB

export const MediaUploadInitSchema = z.object({
  contentId: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-zA-Z0-9_-]+$/, 'contentId may only contain letters, numbers, hyphens, and underscores'),
  fileName: z
    .string()
    .trim()
    .min(1)
    .max(180)
    .refine(
      (name) => !name.includes('..') && !name.includes('/') && !name.includes('\\') && !name.includes('\0'),
      'fileName contains illegal path characters'
    )
    .refine((name) => ALLOWED_MEDIA_EXTENSIONS.test(name), 'Unsupported media file extension'),
  fileSizeBytes: z.coerce
    .number()
    .int()
    .min(1, 'fileSizeBytes must be positive')
    .max(MAX_MEDIA_UPLOAD_BYTES, 'File exceeds maximum 5 GB upload limit')
    .optional(),
  mimeType: z
    .string()
    .trim()
    .max(100)
    .refine(
      (m) => ALLOWED_MEDIA_MIME_PREFIXES.some((prefix) => m.toLowerCase().startsWith(prefix)),
      'Invalid media MIME type; only video/* and audio/* are permitted'
    )
    .optional()
});

export const AdminCreateUserSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(255),
  password: z
    .string()
    .min(SECURITY_CONFIG.PASSWORD_POLICY.MIN_LENGTH)
    .max(SECURITY_CONFIG.PASSWORD_POLICY.MAX_LENGTH)
    .regex(SECURITY_CONFIG.PASSWORD_POLICY.REGEX, SECURITY_CONFIG.PASSWORD_POLICY.DESCRIPTION),
  role: z.enum(['USER', 'ADMIN', 'EDITOR', 'MODERATOR', 'OWNER']).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION']).optional()
});

export const AdminUpdateUserRoleSchema = z.object({
  role: z.enum(['USER', 'ADMIN', 'EDITOR', 'MODERATOR', 'OWNER'])
});

export const AdminUpdateUserStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION'])
});

export const ModerateReviewSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT', 'FLAG']),
  reason: z.string().trim().max(500).optional()
});

export const CreateNotificationSchema = z.object({
  title: z.string().trim().min(1).max(160),
  message: z.string().trim().min(1).max(2000),
  targetAudience: z.enum(['ALL', 'ACTIVE', 'VERIFIED']).default('ALL'),
  type: z.enum(['ANNOUNCEMENT', 'NEW_RELEASE', 'SYSTEM', 'ALERT']).default('ANNOUNCEMENT')
});

export const UpdateLegalPolicySchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  contentMarkdown: z.string().max(100000).optional(),
  version: z.string().trim().max(32).optional(),
  isPublished: z.boolean().optional()
});

export const UpdateSettingsSchema = z.object({
  platformName: z.string().trim().min(1).max(120).optional(),
  maintenanceMode: z.boolean().optional(),
  enableHlsStreaming: z.boolean().optional(),
  requireEmailVerification: z.boolean().optional(),
  maxStreamResolution: z.enum(['1080p FHD', '4K UHD', '8K HDR']).optional(),
  cdnRegion: z.string().trim().max(80).optional(),
  supportEmail: z.string().trim().email().max(255).optional()
});

export const CloudinarySignatureSchema = z.object({
  folder: z
    .string()
    .trim()
    .default('oldverse-tv/media')
    .refine(
      (f) => /^oldverse-tv(\/[a-zA-Z0-9_-]+)*$/.test(f),
      'Cloudinary folder must stay within the oldverse-tv/ namespace'
    ),
  resourceType: z.enum(['image', 'video', 'auto']).default('auto'),
  publicId: z
    .string()
    .trim()
    .max(120)
    .regex(/^[a-zA-Z0-9/_-]+$/, 'Invalid publicId format')
    .refine((p) => !p.includes('..'), 'Path traversal is not allowed in publicId')
    .optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(15).optional()
});

export const MusicEntitySchema = z.object({
  id: SafeIdSchema.optional(),
  title: z.string().trim().min(1).max(200).optional(),
  name: z.string().trim().min(1).max(200).optional(),
  slug: z.string().trim().max(120).optional(),
  artistId: SafeIdSchema.optional(),
  albumId: SafeIdSchema.optional(),
  description: z.string().trim().max(3000).optional(),
  bio: z.string().trim().max(3000).optional(),
  duration: z.string().trim().max(32).optional(),
  durationSeconds: z.coerce.number().int().min(0).max(86400).optional(),
  audioUrl: SafeUrlOrPathSchema.optional(),
  videoUrl: SafeUrlOrPathSchema.optional(),
  coverArtwork: SafeUrlOrPathSchema.optional(),
  artworkUrl: SafeUrlOrPathSchema.optional(),
  profileImage: SafeUrlOrPathSchema.optional(),
  coverBanner: SafeUrlOrPathSchema.optional(),
  thumbnailUrl: SafeUrlOrPathSchema.optional(),
  genre: z.string().trim().max(64).optional(),
  language: z.string().trim().max(64).optional(),
  category: z.string().trim().max(64).optional(),
  albumType: z.enum(['SINGLE', 'EP', 'ALBUM']).optional(),
  videoType: z.enum(['OFFICIAL', 'LYRIC', 'ACOUSTIC', 'LIVE', 'BTS']).optional(),
  trackNumber: z.coerce.number().int().min(0).max(500).optional(),
  lyrics: z.string().max(25000).optional(),
  isExplicit: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isPublic: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  songIds: z.array(SafeIdSchema).max(200).optional()
});
