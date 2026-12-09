import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { WORKER_CONFIG } from './config.js';

const CONTENT_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const ALLOWED_MEDIA_EXTENSIONS = new Set([
  '.mp4',
  '.mov',
  '.mkv',
  '.webm',
  '.m4v',
  '.mp3',
  '.wav',
  '.m4a',
  '.aac',
  '.flac'
]);

const MAX_AUTH_SKEW_MS = 5 * 60 * 1000; // 5 minutes replay protection window

export class WorkerSecurityError extends Error {
  constructor(
    message: string,
    public statusCode: number = 400,
    public code: string = 'WORKER_SECURITY_ERROR'
  ) {
    super(message);
    this.name = 'WorkerSecurityError';
  }
}

export function assertSafeContentId(contentId: unknown): string {
  if (typeof contentId !== 'string') {
    throw new WorkerSecurityError('contentId must be a string.', 400, 'INVALID_CONTENT_ID');
  }
  const trimmed = contentId.trim();
  if (!CONTENT_ID_REGEX.test(trimmed)) {
    throw new WorkerSecurityError(
      'Invalid contentId format. Only letters, numbers, hyphens, and underscores (1-64 chars) are allowed.',
      400,
      'INVALID_CONTENT_ID'
    );
  }
  return trimmed;
}

export function resolveSafeOutputDir(baseDir: string, contentId: string): string {
  const safeId = assertSafeContentId(contentId);
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, safeId);

  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new WorkerSecurityError('Output path escapes allowed media directory.', 400, 'PATH_TRAVERSAL_BLOCKED');
  }
  return resolvedTarget;
}

/**
 * SEC-04: Strictly validates an incoming media input path.
 * - Blocks protocol/SSRF prefixes (http:, https:, file:, concat:, pipe:, etc.)
 * - Blocks null bytes and path traversal (`..`)
 * - Enforces containment strictly inside WORKER_CONFIG.INPUT_DIR
 * - Enforces allowed media extensions and maximum file size if present on disk
 */
export function resolveSafeInputPath(rawInputPath: unknown, allowedInputDir: string = WORKER_CONFIG.INPUT_DIR): string {
  if (typeof rawInputPath !== 'string' || !rawInputPath.trim()) {
    throw new WorkerSecurityError('inputFilePath is required.', 400, 'INVALID_INPUT_PATH');
  }

  const trimmed = rawInputPath.trim();

  if (trimmed.includes('\0')) {
    throw new WorkerSecurityError('Illegal null byte in file path.', 400, 'PATH_TRAVERSAL_BLOCKED');
  }

  // Block FFmpeg URL protocols / SSRF schemes (allow Windows drive letter like C:\ only if later verified inside allowedInputDir)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]{1,}:/i.test(trimmed)) {
    throw new WorkerSecurityError('Protocol/URL schemes are not permitted in inputFilePath.', 400, 'SSRF_BLOCKED');
  }

  if (trimmed.includes('..')) {
    throw new WorkerSecurityError('Path traversal sequences ("..") are forbidden.', 400, 'PATH_TRAVERSAL_BLOCKED');
  }

  const resolvedBase = path.resolve(allowedInputDir);

  // Accept either a relative path inside uploads/raw/ or an absolute path already strictly inside resolvedBase
  let candidate: string;
  if (path.isAbsolute(trimmed)) {
    candidate = path.resolve(trimmed);
  } else {
    // Strip optional leading "uploads/raw/" prefix so backend-generated relative keys resolve inside INPUT_DIR
    const normalizedRel = trimmed.replace(/^[/\\]+/, '').replace(/^uploads[/\\]raw[/\\]/i, '');
    candidate = path.resolve(resolvedBase, normalizedRel);
  }

  const baseForCompare = process.platform === 'win32' ? resolvedBase.toLowerCase() : resolvedBase;
  const candidateForCompare = process.platform === 'win32' ? candidate.toLowerCase() : candidate;

  if (!candidateForCompare.startsWith(baseForCompare + path.sep)) {
    throw new WorkerSecurityError(
      'Arbitrary filesystem paths outside the permitted media input directory are forbidden.',
      400,
      'PATH_TRAVERSAL_BLOCKED'
    );
  }

  const ext = path.extname(candidate).toLowerCase();
  if (!ALLOWED_MEDIA_EXTENSIONS.has(ext)) {
    throw new WorkerSecurityError(`Unsupported media file extension: "${ext || 'none'}".`, 400, 'INVALID_MEDIA_TYPE');
  }

  if (fs.existsSync(candidate)) {
    const stat = fs.lstatSync(candidate);
    if (stat.isSymbolicLink() || !stat.isFile()) {
      throw new WorkerSecurityError('Symbolic links and non-regular files are forbidden.', 400, 'INVALID_FILE_TYPE');
    }
    if (stat.size > WORKER_CONFIG.MAX_INPUT_FILE_BYTES) {
      throw new WorkerSecurityError('Media file exceeds maximum allowed processing size.', 413, 'FILE_TOO_LARGE');
    }
  }

  return candidate;
}

export function signWorkerRequest(
  secret: string,
  method: string,
  pathname: string,
  rawBody: string = '',
  timestamp: string = String(Date.now())
): { timestamp: string; signature: string } {
  const payload = `${timestamp}.${method.toUpperCase()}.${pathname}.${rawBody}`;
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return { timestamp, signature };
}

/**
 * SEC-04: Verifies HMAC-SHA256 service-to-service authentication headers on incoming worker requests.
 */
export function verifyWorkerRequest(
  req: http.IncomingMessage,
  pathname: string,
  rawBody: string = '',
  configuredSecret?: string
): void {
  const secret = (configuredSecret ?? process.env.WORKER_AUTH_SECRET ?? WORKER_CONFIG.WORKER_AUTH_SECRET)?.trim();

  if (!secret || secret.length < 32) {
    throw new WorkerSecurityError(
      'Worker service authentication is not configured (WORKER_AUTH_SECRET required).',
      503,
      'WORKER_AUTH_UNCONFIGURED'
    );
  }

  const tsHeader = req.headers['x-worker-timestamp'];
  const sigHeader = req.headers['x-worker-signature'];

  if (typeof tsHeader !== 'string' || typeof sigHeader !== 'string' || !tsHeader.trim() || !sigHeader.trim()) {
    throw new WorkerSecurityError('Missing service-to-service authentication headers.', 401, 'UNAUTHORIZED');
  }

  const tsMs = Number(tsHeader.trim());
  if (!Number.isFinite(tsMs) || Math.abs(Date.now() - tsMs) > MAX_AUTH_SKEW_MS) {
    throw new WorkerSecurityError('Expired or invalid worker authentication timestamp.', 401, 'AUTH_TIMESTAMP_INVALID');
  }

  const expected = signWorkerRequest(secret, req.method || 'GET', pathname, rawBody, tsHeader.trim()).signature;
  const providedBuf = Buffer.from(sigHeader.trim(), 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');

  if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    throw new WorkerSecurityError('Invalid worker authentication signature.', 401, 'INVALID_SIGNATURE');
  }
}
