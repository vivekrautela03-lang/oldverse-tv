import http from 'node:http';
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

function readJsonBody(req: http.IncomingMessage): Promise<Record<string, any>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: http.ServerResponse, statusCode: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

export function createWorkerServer(): http.Server {
  const queue = MediaProcessingQueue.getInstance();

  return http.createServer(async (req, res) => {
    const method = req.method || 'GET';
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';

    try {
      if (method === 'GET' && (pathname === '/health' || pathname === '/')) {
        return sendJson(res, 200, {
          status: 'ok',
          service: 'oldverse-media-worker',
          totalJobs: queue.getAllJobs().length,
          timestamp: new Date().toISOString()
        });
      }

      if (method === 'GET' && pathname === '/jobs') {
        return sendJson(res, 200, {
          success: true,
          jobs: queue.getAllJobs()
        });
      }

      if (method === 'GET' && pathname.startsWith('/jobs/')) {
        const jobId = decodeURIComponent(pathname.slice('/jobs/'.length));
        const job = queue.getJob(jobId);
        if (!job) {
          return sendJson(res, 404, { error: 'NOT_FOUND', message: 'Media job not found' });
        }
        return sendJson(res, 200, { success: true, job });
      }

      if (method === 'POST' && pathname === '/jobs') {
        const body = await readJsonBody(req);
        const contentId = typeof body.contentId === 'string' ? body.contentId.trim() : '';
        const inputFilePath = typeof body.inputFilePath === 'string' ? body.inputFilePath.trim() : '';

        if (!contentId || !inputFilePath) {
          return sendJson(res, 400, {
            error: 'INVALID_REQUEST',
            message: 'Both contentId and inputFilePath are required'
          });
        }

        const job = queue.addJob(contentId, inputFilePath);
        return sendJson(res, 201, { success: true, job });
      }

      return sendJson(res, 404, { error: 'NOT_FOUND', message: `Route ${method} ${pathname} not found` });
    } catch (err: any) {
      return sendJson(res, 500, {
        error: 'WORKER_ERROR',
        message: err?.message || 'Unexpected media worker error'
      });
    }
  });
}

// Standalone daemon + internal HTTP server entry point
if (process.argv[1]?.endsWith('index.js') || process.argv[1]?.endsWith('index.ts')) {
  const port = Number(process.env.PORT || (process.env.VERCEL ? 80 : 4001));
  const host = process.env.HOST || '0.0.0.0';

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

  const server = createWorkerServer();
  server.listen(port, host, () => {
    console.log(`[Worker] Internal HTTP API listening at http://${host}:${port}`);
  });
}
