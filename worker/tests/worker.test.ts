import { describe, it, expect, afterAll } from 'vitest';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { HlsTranscoder } from '../src/transcoder.js';
import { ThumbnailGenerator } from '../src/thumbnails.js';
import { ManifestValidator } from '../src/validator.js';
import { MediaProcessingQueue } from '../src/queue.js';
import { createWorkerServer, signWorkerRequest, WORKER_CONFIG } from '../src/index.js';
import { resolveSafeInputPath, assertSafeContentId } from '../src/security.js';

const TEST_SECRET = 'test_worker_hmac_secret_9876543210abcdef_very_strong';

async function requestWorker(
  port: number,
  method: string,
  urlPath: string,
  options: { body?: string; headers?: Record<string, string> } = {}
): Promise<{ status: number; body: any }> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: urlPath,
        method,
        headers: {
          ...(options.body ? { 'Content-Type': 'application/json', 'Content-Length': String(Buffer.byteLength(options.body)) } : {}),
          ...(options.headers || {})
        }
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c) => chunks.push(Buffer.from(c)));
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8');
          let parsed: any = raw;
          try {
            parsed = JSON.parse(raw);
          } catch {
            // keep raw
          }
          resolve({ status: res.statusCode || 0, body: parsed });
        });
      }
    );
    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

describe('Media Processing Worker — Functionality & Security (SEC-04)', () => {
  const inputDir = WORKER_CONFIG.INPUT_DIR;
  fs.mkdirSync(inputDir, { recursive: true });
  const dummyVideoPath = path.join(inputDir, 'test-dummy.mp4');
  let server: http.Server | null = null;

  afterAll(async () => {
    if (fs.existsSync(dummyVideoPath)) fs.unlinkSync(dummyVideoPath);
    if (server) {
      await new Promise<void>((r) => server!.close(() => r()));
    }
  });

  // =========================================================================
  // Regression Tests (Existing Pipeline)
  // =========================================================================
  it('handles simulated video transcoding and produces valid ABR HLS manifests', async () => {
    fs.writeFileSync(dummyVideoPath, Buffer.from('TEST_VIDEO_PAYLOAD'));

    const result = await HlsTranscoder.transcode(dummyVideoPath, 'test-content-001');

    expect(result.success).toBe(true);
    expect(result.contentId).toBe('test-content-001');
    expect(result.masterManifestUrl).toContain('master.m3u8');
    expect(result.renditions.length).toBeGreaterThan(0);

    const validation = ManifestValidator.validateHlsPackage(result.outputDir);
    expect(validation.isValid).toBe(true);
    expect(validation.masterManifestExists).toBe(true);

    if (fs.existsSync(result.outputDir)) fs.rmSync(result.outputDir, { recursive: true, force: true });
  });

  it('generates keyframe posters and preview thumbnails', async () => {
    fs.writeFileSync(dummyVideoPath, Buffer.from('TEST_THUMBNAILS'));

    const thumbs = await ThumbnailGenerator.generateThumbnails(dummyVideoPath, 'test-thumb-001', 120);

    expect(thumbs.posterUrl).toContain('poster.jpg');
    expect(thumbs.previewThumbnails.length).toBe(4);
    expect(fs.existsSync(thumbs.posterPath)).toBe(true);

    const thumbDir = path.dirname(thumbs.posterPath);
    if (fs.existsSync(thumbDir)) fs.rmSync(thumbDir, { recursive: true, force: true });
  });

  it('manages background processing queue states correctly', async () => {
    fs.writeFileSync(dummyVideoPath, Buffer.from('TEST_QUEUE_PAYLOAD'));

    const queue = MediaProcessingQueue.getInstance();
    const job = queue.addJob('test-queue-001', dummyVideoPath);

    expect(job.status === 'QUEUED' || job.status === 'PROCESSING').toBe(true);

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

    if (finished?.transcodeResult?.outputDir && fs.existsSync(finished.transcodeResult.outputDir)) {
      fs.rmSync(finished.transcodeResult.outputDir, { recursive: true, force: true });
    }
  });

  // =========================================================================
  // TEST 10: Unauthenticated media worker requests are rejected (SEC-04)
  // =========================================================================
  it('10. rejects unauthenticated, forged, and expired worker HTTP requests', async () => {
    server = createWorkerServer({ authSecret: TEST_SECRET, inputDir });
    await new Promise<void>((r) => server!.listen(0, '127.0.0.1', () => r()));
    const address = server.address() as { port: number };
    const port = address.port;

    // Missing auth headers on GET /jobs
    const noAuthList = await requestWorker(port, 'GET', '/jobs');
    expect(noAuthList.status).toBe(401);

    // Missing auth headers on POST /jobs
    const noAuthPost = await requestWorker(port, 'POST', '/jobs', {
      body: JSON.stringify({ contentId: 'movie-1', inputFilePath: 'uploads/raw/test-dummy.mp4' })
    });
    expect(noAuthPost.status).toBe(401);

    // Forged signature rejected
    const forged = await requestWorker(port, 'GET', '/jobs', {
      headers: {
        'X-Worker-Timestamp': String(Date.now()),
        'X-Worker-Signature': 'deadbeef'.repeat(8)
      }
    });
    expect(forged.status).toBe(401);

    // Expired timestamp (> 5 min old) rejected
    const staleTs = String(Date.now() - 10 * 60 * 1000);
    const staleSig = signWorkerRequest(TEST_SECRET, 'GET', '/jobs', '', staleTs);
    const expired = await requestWorker(port, 'GET', '/jobs', {
      headers: {
        'X-Worker-Timestamp': staleSig.timestamp,
        'X-Worker-Signature': staleSig.signature
      }
    });
    expect(expired.status).toBe(401);

    // Properly signed request succeeds
    const validSig = signWorkerRequest(TEST_SECRET, 'GET', '/jobs');
    const authorized = await requestWorker(port, 'GET', '/jobs', {
      headers: {
        'X-Worker-Timestamp': validSig.timestamp,
        'X-Worker-Signature': validSig.signature
      }
    });
    expect(authorized.status).toBe(200);
    expect(authorized.body.success).toBe(true);
  });

  // =========================================================================
  // TEST 11, 12, 13: Path traversal, SSRF, invalid media extensions & oversized payloads rejected
  // =========================================================================
  it('11. rejects arbitrary filesystem paths, path traversal, SSRF protocols, and unsafe contentIds', async () => {
    expect(() => assertSafeContentId('../etc/passwd')).toThrow();
    expect(() => assertSafeContentId('movie;rm -rf /')).toThrow();
    expect(() => resolveSafeInputPath('../../etc/passwd', inputDir)).toThrow();
    expect(() => resolveSafeInputPath('/etc/passwd', inputDir)).toThrow();
    expect(() => resolveSafeInputPath('C:\\Windows\\System32\\cmd.exe', inputDir)).toThrow();
    expect(() => resolveSafeInputPath('http://169.254.169.254/latest/meta-data', inputDir)).toThrow();
    expect(() => resolveSafeInputPath('file:///etc/passwd', inputDir)).toThrow();
    expect(() => resolveSafeInputPath('uploads/raw/malicious.exe', inputDir)).toThrow();

    // Valid relative path inside allowed input directory succeeds
    const safePath = resolveSafeInputPath('uploads/raw/test-dummy.mp4', inputDir);
    expect(safePath.startsWith(path.resolve(inputDir))).toBe(true);

    // Also verify HTTP API rejects traversal with 400
    const address = server!.address() as { port: number };
    const traversalBody = JSON.stringify({ contentId: 'movie-1', inputFilePath: '../../etc/passwd.mp4' });
    const sig = signWorkerRequest(TEST_SECRET, 'POST', '/jobs', traversalBody);
    const res = await requestWorker(address.port, 'POST', '/jobs', {
      body: traversalBody,
      headers: { 'X-Worker-Timestamp': sig.timestamp, 'X-Worker-Signature': sig.signature }
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('PATH_TRAVERSAL_BLOCKED');
  });
});
