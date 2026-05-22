# Deployment Validation Checklist

## Frontend

- Set Vercel `VITE_API_URL`, `VITE_SOCKET_URL`, `VITE_GOOGLE_CLIENT_ID`, and `VITE_SENTRY_DSN`.
- Confirm SPA rewrites open `/feed`, `/jobs`, `/messages`, `/admin`, `/verify-email`, and `/reset-password` after refresh.
- Verify browser cookies are sent cross-origin only to the intended API origin and the CSRF header accompanies authenticated mutations.
- Confirm Sentry receives a sampled client test event from the production project.

## Backend

- Set Render or Railway `NODE_ENV=production`, `CLIENT_URL`, `COOKIE_SECURE=true`, cookie domain policy, JWT secrets, Mongo Atlas URI, Redis URL, Cloudinary keys, SMTP credentials, AI provider keys, Google client ID, Sentry DSN, and OTLP endpoint.
- Run `npm run migrate -w server` after deploy so indexes for profiles, jobs, reports, uploads, and audit data are synchronized.
- Run `npm run verify:deployment -w server` inside the production backend runtime. Set `VERIFY_AI_LIVE=true` for a real AI call after cost and rate limits are approved.
- Confirm `/health` returns liveness and `/health/ready` returns readiness through the public load balancer with the expected CSP, Helmet, CORS, and compression behavior.
- Confirm Socket.io upgrades from the deployed frontend origin and chat seen/typing/notification events survive proxy idle timeouts.

## Uploads And Resume

- Keep ClamAV internal to the API network, set `CLAMAV_HOST` and `CLAMAV_REQUIRED=true`, and do not expose port `3310` publicly.
- Upload the EICAR test file in a non-production test workspace and verify it is rejected before Cloudinary storage, recorded as an infected upload scan, and written to restricted quarantine storage.
- Upload readable PDF, scanned PDF, DOCX, and image resumes. Confirm extracted skills, sections, OCR source, ATS checks, and resume score trend are persisted.
- Validate Cloudinary delivery transforms images and the optional CDN base URL only rewrites approved asset paths.

## OAuth And Email

- Register the exact production frontend origin in the Google OAuth authorized JavaScript origins and redirect policy used by the Google Identity credential flow.
- Confirm the API only accepts ID tokens for the configured Google client ID and creates secure cookie sessions without exposing JWTs in browser storage.
- Send verification, welcome, password reset, applicant receipt, and recruiter notification emails through the production SMTP sender; verify DMARC/SPF/DKIM alignment outside code.

## Data And AI

- Verify Atlas IP/network rules, least-privilege database users, backup retention, and query index sync.
- Confirm Redis cache loss degrades to database reads rather than API failure.
- Exercise each AI workflow with provider rate limits and logs enabled; monitor latency and cost through the admin dashboard and provider console.

## Observability And Rollback

- Confirm API request IDs appear in logs and response headers, Sentry groups backend failures, and OTLP traces reach the collector.
- Watch admin observability for traffic, slow requests, upload failures, audit events, and moderation/report changes.
- Keep Vercel and backend rollback releases pinned before rotating JWT, OAuth, SMTP, Cloudinary, or AI credentials.

## Exact Release Commands

1. Backend runtime:

   ```bash
   npm run migrate -w server
   npm run verify:deployment -w server
   VERIFY_AI_LIVE=true npm run verify:deployment -w server
   ```

2. Browser release smoke:

   ```bash
   npm run build
   npm test
   npm run test:e2e -w client
   ```

3. Non-production malware proof:

   Upload EICAR through the authenticated resume upload path, confirm HTTP `422`, confirm no Cloudinary asset was stored, and confirm an infected `UploadScan` row plus a restricted quarantine object.
