# ==============================================================================
# Oldverse TV — Dedicated FFmpeg Media Processing Worker (Production Dockerfile)
# ==============================================================================

FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# ------------------------------------------------------------------------------
# Production Runtime Image with FFmpeg
# ------------------------------------------------------------------------------
FROM node:20-alpine AS runner
WORKDIR /app

RUN apk add --no-cache ffmpeg

ENV NODE_ENV=production
ENV PORT=80
ENV HOST=0.0.0.0
ENV FFMPEG_PATH=/usr/bin/ffmpeg
ENV FFPROBE_PATH=/usr/bin/ffprobe
ENV MEDIA_INPUT_DIR=/data/uploads/raw
ENV MEDIA_OUTPUT_DIR=/data/uploads/hls
ENV MEDIA_THUMBNAILS_DIR=/data/uploads/thumbnails

RUN mkdir -p /data/uploads/raw /data/uploads/hls /data/uploads/thumbnails

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist

EXPOSE 80

CMD ["node", "dist/index.js"]
