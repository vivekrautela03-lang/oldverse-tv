import { EventEmitter } from 'events';
import { HlsTranscoder, TranscodeResult } from './transcoder.js';
import { ThumbnailGenerator, ThumbnailResult } from './thumbnails.js';
import { ManifestValidator, ValidationReport } from './validator.js';
import { WORKER_CONFIG } from './config.js';

export interface MediaJob {
  id: string;
  contentId: string;
  inputFilePath: string;
  status: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  progressPercent: number;
  currentStage: string;
  errorLog?: string;
  transcodeResult?: TranscodeResult;
  thumbnailResult?: ThumbnailResult;
  validationReport?: ValidationReport;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}

export class MediaProcessingQueue extends EventEmitter {
  private static instance: MediaProcessingQueue;
  private jobs = new Map<string, MediaJob>();
  private activeJobsCount = 0;
  private queue: string[] = [];

  private constructor() {
    super();
  }

  public static getInstance(): MediaProcessingQueue {
    if (!MediaProcessingQueue.instance) {
      MediaProcessingQueue.instance = new MediaProcessingQueue();
    }
    return MediaProcessingQueue.instance;
  }

  public addJob(contentId: string, inputFilePath: string): MediaJob {
    const id = `job_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const job: MediaJob = {
      id,
      contentId,
      inputFilePath,
      status: 'QUEUED',
      progressPercent: 0,
      currentStage: 'Queued in processing line',
      createdAt: new Date()
    };

    this.jobs.set(id, job);
    this.queue.push(id);
    this.emit('jobAdded', job);

    this.processNext();
    return job;
  }

  public getJob(jobId: string): MediaJob | undefined {
    return this.jobs.get(jobId);
  }

  public getAllJobs(): MediaJob[] {
    return Array.from(this.jobs.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  private async processNext(): Promise<void> {
    if (this.activeJobsCount >= WORKER_CONFIG.MAX_CONCURRENT_JOBS || this.queue.length === 0) {
      return;
    }

    const jobId = this.queue.shift();
    if (!jobId) return;

    const job = this.jobs.get(jobId);
    if (!job) return;

    this.activeJobsCount++;
    job.status = 'PROCESSING';
    job.startedAt = new Date();
    job.currentStage = 'Starting media ingestion';
    this.emit('jobProgress', job);

    try {
      // 1. Transcode video to ABR HLS
      const transcodeResult = await HlsTranscoder.transcode(
        job.inputFilePath,
        job.contentId,
        (progress, stage) => {
          job.progressPercent = Math.round(progress * 0.7); // Transcoding accounts for 70%
          job.currentStage = stage;
          this.emit('jobProgress', job);
        }
      );
      job.transcodeResult = transcodeResult;

      // 2. Generate Keyframe Thumbnails
      job.currentStage = 'Extracting keyframes and generating preview thumbnails';
      job.progressPercent = 75;
      this.emit('jobProgress', job);

      const thumbnailResult = await ThumbnailGenerator.generateThumbnails(
        job.inputFilePath,
        job.contentId,
        transcodeResult.durationSeconds
      );
      job.thumbnailResult = thumbnailResult;
      job.progressPercent = 88;
      this.emit('jobProgress', job);

      // 3. Validate Manifest Output
      job.currentStage = 'Validating master manifest and segment integrity';
      const validationReport = ManifestValidator.validateHlsPackage(transcodeResult.outputDir);
      job.validationReport = validationReport;

      if (!validationReport.isValid) {
        throw new Error(`Package validation failed: ${validationReport.errors.join(', ')}`);
      }

      job.status = 'COMPLETED';
      job.progressPercent = 100;
      job.currentStage = 'Processing complete. Ready for distribution.';
      job.completedAt = new Date();
      this.emit('jobCompleted', job);
    } catch (err: any) {
      job.status = 'FAILED';
      job.currentStage = 'Processing failed with error';
      job.errorLog = err?.message || String(err);
      job.completedAt = new Date();
      this.emit('jobFailed', job);
    } finally {
      this.activeJobsCount--;
      this.processNext();
    }
  }
}
