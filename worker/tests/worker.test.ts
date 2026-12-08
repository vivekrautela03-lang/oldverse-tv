import { describe, it, expect } from 'vitest';
import path from 'path';
import fs from 'fs';
import { HlsTranscoder } from '../src/transcoder.js';
import { ThumbnailGenerator } from '../src/thumbnails.js';
import { ManifestValidator } from '../src/validator.js';
import { MediaProcessingQueue } from '../src/queue.js';

describe('Media Processing Worker', () => {
  const testOutputDir = path.resolve(__dirname, '../test-output');
  const dummyVideoPath = path.resolve(__dirname, '../test-dummy.mp4');

  it('handles simulated video transcoding and produces valid ABR HLS manifests', async () => {
    // Create a dummy file
    fs.writeFileSync(dummyVideoPath, Buffer.from('TEST_VIDEO_PAYLOAD'));

    const result = await HlsTranscoder.transcode(dummyVideoPath, 'test-content-001');

    expect(result.success).toBe(true);
    expect(result.contentId).toBe('test-content-001');
    expect(result.masterManifestUrl).toContain('master.m3u8');
    expect(result.renditions.length).toBeGreaterThan(0);

    // Validate generated manifest files
    const validation = ManifestValidator.validateHlsPackage(result.outputDir);
    expect(validation.isValid).toBe(true);
    expect(validation.masterManifestExists).toBe(true);

    // Cleanup
    if (fs.existsSync(dummyVideoPath)) fs.unlinkSync(dummyVideoPath);
    if (fs.existsSync(result.outputDir)) fs.rmSync(result.outputDir, { recursive: true, force: true });
  });

  it('generates keyframe posters and preview thumbnails', async () => {
    fs.writeFileSync(dummyVideoPath, Buffer.from('TEST_THUMBNAILS'));

    const thumbs = await ThumbnailGenerator.generateThumbnails(dummyVideoPath, 'test-thumb-001', 120);

    expect(thumbs.posterUrl).toContain('poster.jpg');
    expect(thumbs.previewThumbnails.length).toBe(4);
    expect(fs.existsSync(thumbs.posterPath)).toBe(true);

    // Cleanup
    if (fs.existsSync(dummyVideoPath)) fs.unlinkSync(dummyVideoPath);
    const thumbDir = path.dirname(thumbs.posterPath);
    if (fs.existsSync(thumbDir)) fs.rmSync(thumbDir, { recursive: true, force: true });
  });

  it('manages background processing queue states correctly', async () => {
    fs.writeFileSync(dummyVideoPath, Buffer.from('TEST_QUEUE_PAYLOAD'));

    const queue = MediaProcessingQueue.getInstance();
    const job = queue.addJob('test-queue-001', dummyVideoPath);

    expect(job.status === 'QUEUED' || job.status === 'PROCESSING').toBe(true);

    // Wait for completion
    await new Promise((resolve) => {
      queue.on('jobCompleted', (completedJob) => {
        if (completedJob.id === job.id) resolve(true);
      });
      queue.on('jobFailed', (failedJob) => {
        if (failedJob.id === job.id) resolve(false);
      });
    });

    const finished = queue.getJob(job.id);
    expect(finished?.status).toBe('COMPLETED');
    expect(finished?.progressPercent).toBe(100);

    // Cleanup
    if (fs.existsSync(dummyVideoPath)) fs.unlinkSync(dummyVideoPath);
    if (finished?.transcodeResult?.outputDir && fs.existsSync(finished.transcodeResult.outputDir)) {
      fs.rmSync(finished.transcodeResult.outputDir, { recursive: true, force: true });
    }
  });
});
