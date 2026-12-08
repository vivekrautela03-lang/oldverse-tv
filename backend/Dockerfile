# ==============================================================================
# Oldverse TV — Fastify Backend API Gateway (Production Dockerfile)
# Build context: repository root (.) so shared worker queue module is included
# ==============================================================================

FROM node:20-alpine AS builder
WORKDIR /app

# Install OpenSSL required by Prisma engines on Alpine
RUN apk add --no-cache openssl

# Copy manifests & Prisma schema first for layer caching
COPY backend/package*.json ./backend/
COPY backend/prisma ./backend/prisma/

WORKDIR /app/backend
RUN npm ci

# Copy backend source, shared worker queue, and SQL schemas
WORKDIR /app
COPY backend ./backend
COPY worker/src ./worker/src
COPY database ./database

WORKDIR /app/backend
RUN npm run prisma:generate && npm run build

# ------------------------------------------------------------------------------
# Production Runtime Image
# ------------------------------------------------------------------------------
FROM node:20-alpine AS runner
WORKDIR /app

RUN apk add --no-cache openssl
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4000

COPY --from=builder /app/backend/package*.json ./backend/
COPY --from=builder /app/backend/prisma ./backend/prisma/
COPY --from=builder /app/backend/node_modules ./backend/node_modules
COPY --from=builder /app/backend/dist ./backend/dist
COPY --from=builder /app/backend/data ./backend/data
COPY --from=builder /app/database ./database

WORKDIR /app/backend
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/health || exit 1

CMD ["node", "dist/backend/src/server.js"]
