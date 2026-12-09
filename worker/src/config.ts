import path from 'path';
import { fileURLToPath } from 'url';

// Use Node's built-in env loader if present
try {
  (process as any).loadEnvFile?.();
} catch {
  // Ignore if no .env
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export interface RenditionProfile {
  name: string;
  resolution: string;
  width: number;
  height: number;
  videoBitrateKbps: number;
  audioBitrateKbps: number;
  profile: string;
}

export const WORKER_CONFIG = {
  // Directories
  INPUT_DIR: process.env.MEDIA_INPUT_DIR || path.resolve(__dirname, '../../uploads/raw'),
  OUTPUT_DIR: process.env.MEDIA_OUTPUT_DIR || path.resolve(__dirname, '../../uploads/hls'),
  THUMBNAILS_DIR: process.env.MEDIA_THUMBNAILS_DIR || path.resolve(__dirname, '../../uploads/thumbnails'),

  // Service-to-service auth secret (shared strictly between backend & internal worker)
  WORKER_AUTH_SECRET: process.env.WORKER_AUTH_SECRET || '',

  // Safety limits & timeouts (SEC-04)
  MAX_JSON_BODY_BYTES: 64 * 1024, // 64 KB
  MAX_INPUT_FILE_BYTES: 5 * 1024 * 1024 * 1024, // 5 GB
  FFPROBE_TIMEOUT_MS: 30_000,
  FFMPEG_TIMEOUT_MS: 10 * 60 * 1000,
  THUMBNAIL_TIMEOUT_MS: 60_000,

  // Binaries
  FFMPEG_PATH: process.env.FFMPEG_PATH || 'ffmpeg',
  FFPROBE_PATH: process.env.FFPROBE_PATH || 'ffprobe',

  // HLS Settings
  SEGMENT_DURATION_SECONDS: 4,
  MAX_CONCURRENT_JOBS: parseInt(process.env.WORKER_CONCURRENCY || '2', 10),

  // Standard OTT ABR Rendition ladder (Full HD down to Mobile)
  RENDITIONS: [
    {
      name: '1080p',
      resolution: '1920x1080',
      width: 1920,
      height: 1080,
      videoBitrateKbps: 4500,
      audioBitrateKbps: 192,
      profile: 'high'
    },
    {
      name: '720p',
      resolution: '1280x720',
      width: 1280,
      height: 720,
      videoBitrateKbps: 2500,
      audioBitrateKbps: 128,
      profile: 'main'
    },
    {
      name: '480p',
      resolution: '854x480',
      width: 854,
      height: 480,
      videoBitrateKbps: 1200,
      audioBitrateKbps: 96,
      profile: 'main'
    },
    {
      name: '360p',
      resolution: '640x360',
      width: 640,
      height: 360,
      videoBitrateKbps: 650,
      audioBitrateKbps: 64,
      profile: 'baseline'
    }
  ] as RenditionProfile[]
};
