# THEOLDVERSE PRODUCTIONS — MEDIA PROCESSING RUNBOOK
**System:** Dedicated Media Processing Worker (`worker/`)
**Engine:** FFmpeg 6.0+ / FFprobe / Adaptive Bitrate (ABR) HLS Architecture

---

## 1. Overview & Pipeline Lifecycle

The Oldverse media processing system is decoupled from short-lived web requests into an asynchronous background worker daemon (`worker/src/index.ts`).

```
UPLOAD MASTER VIDEO
        |
        v
PRIVATE STORAGE INGESTION (/uploads/raw/{id})
        |
        v
FFPROBE VALIDATION (Resolution, duration, codecs, stream channels)
        |
        v
MEDIA PROCESSING QUEUE (FIFO / Priority, retry limit: 3)
        |
        +-----------------------+-----------------------+
        |                                               |
        v                                               v
FFMPEG ABR TRANSCODING                  KEYFRAME EXTRACTION
• 1080p (4500 kbps, 1920x1080)          • Poster keyframe (10%)
• 720p  (2500 kbps, 1280x720)           • Preview thumbnails (30%, 50%, 75%)
• 480p  (1200 kbps, 854x480)
• 360p  (650 kbps,  640x360)
        |                                               |
        +-----------------------+-----------------------+
                                |
                                v
                MULTI-VARIANT MASTER PLAYLIST (master.m3u8)
                                |
                                v
                OUTPUT VALIDATION (Manifest & Chunk verification)
                                |
                                v
                CDN DISTRIBUTION READY (/uploads/hls/{id}/)
```

---

## 2. Supported Ingestion Specifications

| Attribute | Recommended / Supported |
| :--- | :--- |
| **Container Formats** | `.mp4`, `.mov`, `.mkv`, `.m4v`, Apple ProRes |
| **Video Codecs** | H.264 (AVC), H.265 (HEVC), ProRes 422 HQ, VP9 |
| **Audio Codecs** | AAC-LC, Linear PCM, Dolby Digital (AC-3), E-AC-3 |
| **Max Upload Size** | 25 GB per feature film master |
| **Frame Rates** | 23.976, 24, 25, 29.97, 30, 60 fps |

---

## 3. ABR Transcoding Profiles

```
#EXTM3U
#EXT-X-VERSION:3
#EXT-X-STREAM-INF:BANDWIDTH=4692000,RESOLUTION=1920x1080,NAME="1080p",CODECS="avc1.4d401f,mp4a.40.2"
1080p/index.m3u8

#EXT-X-STREAM-INF:BANDWIDTH=2628000,RESOLUTION=1280x720,NAME="720p",CODECS="avc1.4d401f,mp4a.40.2"
720p/index.m3u8

#EXT-X-STREAM-INF:BANDWIDTH=1296000,RESOLUTION=854x480,NAME="480p",CODECS="avc1.4d401f,mp4a.40.2"
480p/index.m3u8

#EXT-X-STREAM-INF:BANDWIDTH=714000,RESOLUTION=640x360,NAME="360p",CODECS="avc1.4d401f,mp4a.40.2"
360p/index.m3u8
```

* **Target Segment Duration:** 4 seconds (`-hls_time 4`).
* **Playlist Type:** VOD (`-hls_playlist_type vod`).
* **Segment Naming:** `seg_%04d.ts` inside rendition subfolders.

---

## 4. Operational Commands & Maintenance

### Running the Worker Daemon Standalone
```bash
cd worker
npm run dev
```

### Running the Automated Media Worker Test Suite
```bash
cd worker
npx vitest run
```

### Failure Recovery & Job Retries
If an encoding job reports status `FAILED`:
1. Check `errorLog` in `MediaProcessingJob`.
2. Inspect whether input video was corrupted or missing audio tracks.
3. Re-queue via Studio UI or call `studioApi.initUpload()`.
