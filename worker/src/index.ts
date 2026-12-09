import http from 'node:http';
import { MediaProcessingQueue, MediaJob } from './queue.js';
import { HlsTranscoder } from './transcoder.js';
import { ThumbnailGenerator } from './thumbnails.js';
import { ManifestValidator } from './validator.js';
import { probeVideo } from './ffprobe.js';
import { WORKER_CONFIG } from './config.js';
import {
  WorkerSecurityError,
  assertSafeContentId,
  resolveSafeInputPath,
  verifyWorkerRequest,
  signWorkerRequest
} from './security.js';

export {
  MediaProcessingQueue,
  HlsTranscoder,
  ThumbnailGenerator,
  ManifestValidator,
  probeVideo,
  WORKER_CONFIG,
  WorkerSecurityError,
  assertSafeContentId,
  resolveSafeInputPath,
  verifyWorkerRequest,
  signWorkerRequest
};
export type { MediaJob };

function readRawBody(req: http.IncomingMessage, maxBytes: number = WORKER_CONFIG.MAX_JSON_BODY_BYTES): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk) => {
      const buf = Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > maxBytes) {
        req.destroy();
        reject(new WorkerSecurityError('Request body exceeds maximum allowed size.', 413, 'PAYLOAD_TOO_LARGE'));
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      resolve(Buffer.concat(chunks).toString('utf8'));
    });
    req.on('error', reject);
  });
}

function sendJson(res: http.ServerResponse, statusCode: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(body);
}

export interface WorkerServerOptions {
  authSecret?: string;
  inputDir?: string;
}

export function createWorkerServer(options: WorkerServerOptions = {}): http.Server {
  const queue = MediaProcessingQueue.getInstance();

  return http.createServer(async (req, res) => {
    const method = req.method || 'GET';
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';

    try {
      // Minimal health check (no job enumeration or internal state leak)
      if (method === 'GET' && (pathname === '/health' || pathname === '/')) {
        return sendJson(res, 200, {
          status: 'ok',
          service: 'oldverse-media-worker',
          timestamp: new Date().toISOString()
        });
      }

      const rawBody = method === 'POST' || method === 'PUT' || method === 'PATCH' ? await readRawBody(req) : '';

      // SEC-04: Require HMAC-SHA256 service-to-service authentication on ALL job endpoints
      verifyWorkerRequest(req, pathname, rawBody, options.authSecret);

      if (method === 'GET' && pathname === '/jobs') {
        return sendJson(res, 200, {
          success: true,
          jobs: queue.getAllJobs()
        });
      }

      if (method === 'GET' && pathname.startsWith('/jobs/')) {
        const jobId = decodeURIComponent(pathname.slice('/jobs/'.length));
        if (!/^[a-zA-Z0-9_-]{1,100}$/.test(jobId)) {
          return sendJson(res, 400, { error: 'INVALID_JOB_ID', message: 'Invalid job identifier.' });
        }
        const job = queue.getJob(jobId);
        if (!job) {
          return sendJson(res, 404, { error: 'NOT_FOUND', message: 'Media job not found' });
        }
        return sendJson(res, 200, { success: true, job });
      }

      if (method === 'POST' && pathname === '/jobs') {
        let body: Record<string, any> = {};
        if (rawBody.trim()) {
          try {
            body = JSON.parse(rawBody);
          } catch {
            return sendJson(res, 400, { error: 'INVALID_JSON', message: 'Malformed JSON body.' });
          }
        }

        const safeContentId = assertSafeContentId(body.contentId);
        const safeInputPath = resolveSafeInputPath(body.inputFilePath, options.inputDir || WORKER_CONFIG.INPUT_DIR);

        const job = queue.addJob(safeContentId, safeInputPath);
        return sendJson(res, 201, { success: true, job });
      }

      return sendJson(res, 404, { error: 'NOT_FOUND', message: 'Endpoint not found.' });
    } catch (err: any) {
      if (err instanceof WorkerSecurityError) {
        return sendJson(res, err.statusCode, {
          error: err.code,
          message: err.message
        });
      }
      console.error('[Worker] Unhandled request error:', err?.message || err);
      return sendJson(res, 500, {
        error: 'WORKER_ERROR',
        message: 'Unexpected media worker error.'
      });
    }
  });
}

// Standalone daemon + internal HTTP server entry point
if (process.argv[1]?.endsWith('index.js') || process.argv[1]?.endsWith('index.ts')) {
  const port = Number(process.env.PORT || (process.env.VERCEL ? 80 : 4001));
  const host = process.env.HOST || (process.env.VERCEL ? '0.0.0.0' : '127.0.0.1');

  if (process.env.NODE_ENV === 'production' && (!process.env.WORKER_AUTH_SECRET || process.env.WORKER_AUTH_SECRET.trim().length < 32)) {
    console.error('[Worker] FATAL: WORKER_AUTH_SECRET (min 32 chars) must be configured in production.');
    process.exit(1);
  }

  console.log('----------------------------------------------------');
  console.log('   THEOLDVERSE TV — DEDICATED MEDIA PROCESSING WORKER');
  console.log('----------------------------------------------------');
  console.log(`[Worker] Concurrency: ${WORKER_CONFIG.MAX_CONCURRENT_JOBS}`);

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
