# THEOLDVERSE PRODUCTIONS — DEPLOYMENT & SECURITY MANUAL
**Scope:** Production Deployment, Zero-Trust Hardening, Secrets Management & Monitoring

---

## 1. Multi-Service Production Deployment

```
                    +---------------------------+
                    | Cloudflare WAF / CDN Edge |
                    +---------------------------+
                                  |
              +-------------------+-------------------+
              |                                       |
              v                                       v
+---------------------------+           +---------------------------+
|      theoldverse.tv       |           |   studio.theoldverse.tv   |
| Public Viewer OTT Website |           | Admin Management Platform |
| (Vercel / Docker Edge)    |           | (Restricted IP / VPN WAF) |
| Port 3000                 |           | Port 3001                 |
+---------------------------+           +---------------------------+
              |                                       |
              +-------------------+-------------------+
                                  |
                                  v
                    +---------------------------+
                    |     api.theoldverse.tv    |
                    | Fastify 5 Application API |
                    | Port 4000                 |
                    +---------------------------+
                                  |
              +-------------------+-------------------+
              |                                       |
              v                                       v
+---------------------------+           +---------------------------+
|    Managed PostgreSQL     |           |   Dedicated Worker Node   |
| Supabase / AWS Aurora     |           | FFmpeg Transcoder Daemon  |
| 24 Schema Entities        |           | Compute-Optimized (c6i)   |
+---------------------------+           +---------------------------+
```

---

## 2. Environment Variables & Secrets Reference

### Backend API (`backend/.env`)
```env
NODE_ENV=production
PORT=4000
HOST=0.0.0.0
API_ORIGIN=https://api.theoldverse.tv
WEB_ORIGIN=https://theoldverse.tv
DATABASE_URL="postgresql://user:password@db.theoldverse.tv:5432/oldverse_ott?sslmode=require"
SESSION_SECRET="REPLACE_WITH_AT_LEAST_32_CHAR_RANDOM_SECRET_KEY"
TRUST_PROXY=true
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASSWORD="YOUR_SMTP_API_KEY"
SMTP_FROM="TheOldverse OTT <no-reply@theoldverse.tv>"
REQUIRE_EMAIL_VERIFICATION=true
```

### Media Processing Worker (`worker/.env`)
```env
MEDIA_INPUT_DIR=/mnt/storage/raw
MEDIA_OUTPUT_DIR=/mnt/storage/hls
MEDIA_THUMBNAILS_DIR=/mnt/storage/thumbnails
WORKER_CONCURRENCY=4
FFMPEG_PATH=/usr/bin/ffmpeg
FFPROBE_PATH=/usr/bin/ffprobe
```

---

## 3. Security Hardening Checklist

1. **HttpOnly Cookie Protection:** Session cookies (`otv_session`) must always carry `HttpOnly`, `SameSite=Lax`, and `Secure` (in production).
2. **Password Cryptography:** Argon2id with memory cost $m=19456$, iterations $t=2$, parallelism $p=1$.
3. **Session Token Hashing:** Raw tokens are never stored in plain text; only SHA-256 digests reside in the database.
4. **Credential Isolation:** Service-role database keys, master cloud storage credentials, and FFmpeg raw paths must NEVER be exposed to frontend browser bundles.
5. **CORS & CSRF:** Strict origin checks validate mutations against allowed web origins.
6. **Rate Limiting:** Protect `/api/v1/auth/login` and `/api/v1/studio/login` against brute-force attacks via `@fastify/rate-limit`.
