import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { WORKER_CONFIG } from './config.js';
import { assertSafeContentId, resolveSafeOutputDir } from './security.js';

export interface ThumbnailResult {
  posterPath: string;
  posterUrl: string;
  previewThumbnails: Array<{
    timestampSeconds: number;
    filePath: string;
    url: string;
  }>;
}

export class ThumbnailGenerator {
  /**
   * Generates keyframe poster and hover preview thumbnails
   */
  public static async generateThumbnails(
    inputFilePath: string,
    contentId: string,
    durationSeconds: number
  ): Promise<ThumbnailResult> {
    const safeContentId = assertSafeContentId(contentId);
    const outputDir = resolveSafeOutputDir(WORKER_CONFIG.THUMBNAILS_DIR, safeContentId);
    fs.mkdirSync(outputDir, { recursive: true });

    const posterPath = path.join(outputDir, 'poster.jpg');
    const posterUrl = `/uploads/thumbnails/${contentId}/poster.jpg`;

    // Calculate sample timestamps: 10%, 30%, 50%, 75%
    const timestamps = [
      Math.max(1, Math.round(durationSeconds * 0.1)),
      Math.max(2, Math.round(durationSeconds * 0.3)),
      Math.max(3, Math.round(durationSeconds * 0.5)),
      Math.max(4, Math.round(durationSeconds * 0.75))
    ];

    const previews: ThumbnailResult['previewThumbnails'] = [];

    const hasFfmpeg = await this.checkFfmpeg();

    if (hasFfmpeg) {
      // Capture 1st frame for poster
      await this.captureFrame(inputFilePath, timestamps[0], posterPath, '1280x720');

      for (let i = 0; i < timestamps.length; i++) {
        const ts = timestamps[i];
        const thumbFile = path.join(outputDir, `thumb_${i + 1}.jpg`);
        await this.captureFrame(inputFilePath, ts, thumbFile, '480x270');
        previews.push({
          timestampSeconds: ts,
          filePath: thumbFile,
          url: `/uploads/thumbnails/${contentId}/thumb_${i + 1}.jpg`
        });
      }
    } else {
      // Placeholder generator if FFmpeg is not installed
      const svgPlaceholder = (label: string) => `
        <svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
          <rect width="1280" height="720" fill="#0A0A0B"/>
          <circle cx="640" cy="360" r="80" fill="#E50914" opacity="0.8"/>
          <polygon points="620,320 620,400 680,360" fill="#FFFFFF"/>
          <text x="640" y="490" font-family="Arial, sans-serif" font-size="28" font-weight="bold" fill="#FFFFFF" text-anchor="middle">THEOLDVERSE PRODUCTIONS</text>
          <text x="640" y="530" font-family="Arial, sans-serif" font-size="20" fill="#A1A1AA" text-anchor="middle">${label}</text>
        </svg>
      `;

      fs.writeFileSync(posterPath, svgPlaceholder('Poster Keyframe'), 'utf8');

      for (let i = 0; i < timestamps.length; i++) {
        const ts = timestamps[i];
        const thumbFile = path.join(outputDir, `thumb_${i + 1}.jpg`);
        fs.writeFileSync(thumbFile, svgPlaceholder(`Preview @ ${ts}s`), 'utf8');
        previews.push({
          timestampSeconds: ts,
          filePath: thumbFile,
          url: `/uploads/thumbnails/${contentId}/thumb_${i + 1}.jpg`
        });
      }
    }

    return {
      posterPath,
      posterUrl,
      previewThumbnails: previews
    };
  }

  private static async checkFfmpeg(): Promise<boolean> {
    return new Promise((resolve) => {
      try {
        const proc = spawn(WORKER_CONFIG.FFMPEG_PATH, ['-version']);
        proc.on('error', () => resolve(false));
        proc.on('close', (code: number | null) => resolve(code === 0));
      } catch {
        resolve(false);
      }
    });
  }

  private static captureFrame(
    inputPath: string,
    timestampSeconds: number,
    outputPath: string,
    scale: string
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const args = [
        '-y',
        '-protocol_whitelist', 'file',
        '-ss', String(timestampSeconds),
        '-i', inputPath,
        '-vframes', '1',
        '-vf', `scale=${scale}`,
        outputPath
      ];

      const proc = spawn(WORKER_CONFIG.FFMPEG_PATH, args, { shell: false });
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        proc.kill('SIGKILL');
      }, WORKER_CONFIG.THUMBNAIL_TIMEOUT_MS);

      proc.on('close', (code: number | null) => {
        clearTimeout(timer);
        if (timedOut) reject(new Error('Thumbnail frame capture timed out.'));
        else if (code === 0) resolve();
        else reject(new Error(`Failed to extract frame at ${timestampSeconds}s, code: ${code}`));
      });
      proc.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
    });
  }
}
