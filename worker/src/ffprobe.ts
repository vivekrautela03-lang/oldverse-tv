import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import { WORKER_CONFIG } from './config.js';

const execFileAsync = promisify(execFile);

export interface VideoMetadata {
  formatName: string;
  durationSeconds: number;
  fileSizeBytes: number;
  bitrateKbps: number;
  width: number;
  height: number;
  videoCodec: string;
  audioCodec: string;
  fps: number;
  hasAudio: boolean;
  isValid: boolean;
  error?: string;
}

export async function probeVideo(filePath: string): Promise<VideoMetadata> {
  if (!fs.existsSync(filePath)) {
    return {
      formatName: 'unknown',
      durationSeconds: 0,
      fileSizeBytes: 0,
      bitrateKbps: 0,
      width: 0,
      height: 0,
      videoCodec: 'none',
      audioCodec: 'none',
      fps: 0,
      hasAudio: false,
      isValid: false,
      error: 'Input media file not found on disk.'
    };
  }

  const stats = fs.statSync(filePath);
  const fileSizeBytes = stats.size;
  if (fileSizeBytes <= 0 || fileSizeBytes > WORKER_CONFIG.MAX_INPUT_FILE_BYTES) {
    return {
      formatName: 'unknown',
      durationSeconds: 0,
      fileSizeBytes,
      bitrateKbps: 0,
      width: 0,
      height: 0,
      videoCodec: 'none',
      audioCodec: 'none',
      fps: 0,
      hasAudio: false,
      isValid: false,
      error: 'Media file size is invalid or exceeds permitted limits.'
    };
  }

  try {
    // SEC-04: Restrict FFprobe protocol whitelist to local files only & enforce hard timeout
    const { stdout } = await execFileAsync(
      WORKER_CONFIG.FFPROBE_PATH,
      [
        '-v', 'quiet',
        '-protocol_whitelist', 'file',
        '-print_format', 'json',
        '-show_format',
        '-show_streams',
        filePath
      ],
      {
        timeout: WORKER_CONFIG.FFPROBE_TIMEOUT_MS,
        maxBuffer: 2 * 1024 * 1024
      }
    );

    const parsed = JSON.parse(stdout);
    const videoStream = parsed.streams?.find((s: any) => s.codec_type === 'video');
    const audioStream = parsed.streams?.find((s: any) => s.codec_type === 'audio');

    if (!videoStream && !audioStream) {
      return {
        formatName: 'unknown',
        durationSeconds: 0,
        fileSizeBytes,
        bitrateKbps: 0,
        width: 0,
        height: 0,
        videoCodec: 'none',
        audioCodec: 'none',
        fps: 0,
        hasAudio: false,
        isValid: false,
        error: 'File does not contain any valid video or audio streams.'
      };
    }

    const duration = parseFloat(parsed.format?.duration || videoStream?.duration || '0');
    const width = parseInt(videoStream?.width || '1920', 10);
    const height = parseInt(videoStream?.height || '1080', 10);
    const videoCodec = videoStream?.codec_name || 'h264';
    const audioCodec = audioStream?.codec_name || 'aac';
    const bitrate = Math.round(parseInt(parsed.format?.bit_rate || '2500000', 10) / 1000);

    let fps = 24;
    if (videoStream?.r_frame_rate) {
      const parts = videoStream.r_frame_rate.split('/');
      if (parts.length === 2 && parseInt(parts[1], 10) > 0) {
        fps = Math.round(parseInt(parts[0], 10) / parseInt(parts[1], 10));
      }
    }

    return {
      formatName: parsed.format?.format_name || 'mp4',
      durationSeconds: duration,
      fileSizeBytes,
      bitrateKbps: bitrate,
      width,
      height,
      videoCodec,
      audioCodec,
      fps,
      hasAudio: Boolean(audioStream),
      isValid: true
    };
  } catch (err: any) {
    // Only allow simulated metadata fallback in non-production environments when ffprobe binary itself is missing (ENOENT)
    if (err?.code === 'ENOENT' && process.env.NODE_ENV !== 'production') {
      const simulatedDuration = Math.max(30, Math.min(7200, Math.round(fileSizeBytes / (300 * 1024))));
      return {
        formatName: 'mp4,mov',
        durationSeconds: simulatedDuration,
        fileSizeBytes,
        bitrateKbps: 3500,
        width: 1920,
        height: 1080,
        videoCodec: 'h264',
        audioCodec: 'aac',
        fps: 30,
        hasAudio: true,
        isValid: true
      };
    }

    // Fail closed on corrupted files, timeouts, or invalid media
    return {
      formatName: 'unknown',
      durationSeconds: 0,
      fileSizeBytes,
      bitrateKbps: 0,
      width: 0,
      height: 0,
      videoCodec: 'none',
      audioCodec: 'none',
      fps: 0,
      hasAudio: false,
      isValid: false,
      error: err?.killed ? 'Media probe timed out.' : 'Media probe failed: file is invalid or unsupported.'
    };
  }
}
