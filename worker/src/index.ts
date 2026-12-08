import { MediaProcessingQueue, MediaJob } from './queue.js';
import { HlsTranscoder } from './transcoder.js';
import { ThumbnailGenerator } from './thumbnails.js';
import { ManifestValidator } from './validator.js';
import { probeVideo } from './ffprobe.js';
import { WORKER_CONFIG } from './config.js';

export {
  MediaProcessingQueue,
  HlsTranscoder,
  ThumbnailGenerator,
  ManifestValidator,
  probeVideo,
  WORKER_CONFIG
};
export type { MediaJob };

// Standalone daemon entry point
if (process.argv[1]?.endsWith('index.js') || process.argv[1]?.endsWith('index.ts')) {
  console.log('----------------------------------------------------');
  console.log('   THEOLDVERSE TV — DEDICATED MEDIA PROCESSING WORKER');
  console.log('----------------------------------------------------');
  console.log(`[Worker] Concurrency: ${WORKER_CONFIG.MAX_CONCURRENT_JOBS}`);
  console.log(`[Worker] HLS Output: ${WORKER_CONFIG.OUTPUT_DIR}`);
  console.log(`[Worker] Thumbnails Output: ${WORKER_CONFIG.THUMBNAILS_DIR}`);

  const queue = MediaProcessingQueue.getInstance();

  queue.on('jobAdded', (job: MediaJob) => {
    console.log(`[Worker Queue] Job added: ${job.id} for content: ${job.contentId}`);
  });

  queue.on('jobProgress', (job: MediaJob) => {
    console.log(`[Worker Job ${job.id}] ${job.progressPercent}% - ${job.currentStage}`);
  });

  queue.on('jobCompleted', (job: MediaJob) => {
    console.log(`[Worker Job ${job.id}] COMPLETED. Master manifest: ${job.transcodeResult?.masterManifestUrl}`);
  });

  queue.on('jobFailed', (job: MediaJob) => {
    console.error(`[Worker Job ${job.id}] FAILED. Error: ${job.errorLog}`);
  });

  console.log('[Worker] Worker daemon active and listening for transcoding jobs.');
}
