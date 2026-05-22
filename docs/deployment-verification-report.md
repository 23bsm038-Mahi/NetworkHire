# Deployment Verification Report

Date: 2026-05-21

## Release Gate

Current status: **FAIL for production deployment**.

Code verification passed, but the environment available during this check is a local development environment. The automated deployment verifier connected to the configured local MongoDB instance and rejected the release gate because production provider credentials, production origins, secure cookie mode, ClamAV runtime configuration, Sentry, and OTLP configuration are not present.

## PASS

| Check | Evidence |
| --- | --- |
| Frontend production build | `npm run build` |
| Backend and frontend unit tests | `npm test` |
| Browser smoke E2E | `npm run test:e2e -w client` |
| Mongo-backed auth/workflow integration | `TEST_MONGODB_URI=... npm run test -w server` |
| Dependency audit | `npm audit --json` reported zero vulnerabilities |
| Compose descriptor | `docker compose config` rendered successfully |
| MongoDB configured environment ping | `npm run verify:deployment -w server` pinged configured MongoDB |
| Cookie and CSRF application behavior | Integration suite logged in with cookies and completed authenticated CSRF mutations |
| Malware rejection code path | Integration suite rejected EICAR upload before storage path |

## FAIL

| Check | Reason |
| --- | --- |
| Mongo Atlas | Current verifier pinged a non-Atlas local MongoDB URI. Atlas URI and network policy were not available. |
| Redis production | `REDIS_URL` missing. |
| Cloudinary upload flow | Cloudinary credentials missing. |
| SMTP delivery | SMTP host and credentials missing. |
| Google OAuth production domains | Google client ID and production frontend origin missing. |
| Production cookie mode | Current runtime is not production, frontend origin is local, and secure cookies are disabled. |
| Railway live deployment | Railway project/deployment URL and live runtime access not available. |
| Render live deployment | Render service URL and live runtime access not available. |
| Vercel live deployment | Vercel deployment URL and project access not available. |
| Sentry ingestion | Backend/client DSNs missing. |
| OTEL collector | OTLP endpoint missing. |
| ClamAV runtime | `CLAMAV_HOST` missing and `CLAMAV_REQUIRED` disabled in current runtime. |
| AI production call | Provider key missing. |

## Code Fixes Applied During Verification

- Added `GET /health/ready` for deployment readiness.
- Added `npm run verify:deployment -w server` provider/config release gate.
- Updated Render and Railway descriptors to use `/health/ready`.
- Expanded Render secret declarations for cookies, SMTP, OAuth, Cloudinary, AI, ClamAV, Sentry, and OTLP.
- Documented exact validation commands in `docs/deployment-validation.md`.

## Exact Manual Steps

1. Configure backend production environment on Railway or Render:

   ```text
   NODE_ENV=production
   CLIENT_URL=https://<vercel-production-domain>
   COOKIE_SECURE=true
   COOKIE_DOMAIN=<cookie-domain-or-empty-by-policy>
   MONGODB_URI=mongodb+srv://<atlas-user>:<password>@<cluster>/<db>
   REDIS_URL=<production-redis-url>
   JWT_ACCESS_SECRET=<64-plus-char-secret>
   JWT_REFRESH_SECRET=<different-64-plus-char-secret>
   CLOUDINARY_CLOUD_NAME=<cloud-name>
   CLOUDINARY_API_KEY=<api-key>
   CLOUDINARY_API_SECRET=<api-secret>
   SMTP_HOST=<smtp-host>
   SMTP_PORT=<smtp-port>
   SMTP_USER=<smtp-user>
   SMTP_PASS=<smtp-password>
   MAIL_FROM=<verified-sender>
   GOOGLE_CLIENT_ID=<web-client-id>
   AI_PROVIDER=openai|gemini
   OPENAI_API_KEY=<key> or GEMINI_API_KEY=<key>
   CLAMAV_HOST=<internal-clamd-host>
   CLAMAV_PORT=3310
   CLAMAV_REQUIRED=true
   SENTRY_DSN=<backend-dsn>
   OTEL_EXPORTER_OTLP_ENDPOINT=<collector-base-url>
   ```

2. Configure Vercel production variables:

   ```text
   VITE_API_URL=https://<backend-domain>/api
   VITE_SOCKET_URL=https://<backend-domain>
   VITE_GOOGLE_CLIENT_ID=<same-web-client-id>
   VITE_SENTRY_DSN=<frontend-dsn>
   ```

3. Atlas:

   - Create least-privilege application credentials.
   - Permit backend egress/network access.
   - Run `npm run migrate -w server` in the deployed backend runtime.
   - Run `npm run verify:deployment -w server` and require MongoDB `PASS` with Atlas-style SRV detail.

4. Redis:

   - Attach managed Redis.
   - Set `REDIS_URL`.
   - Re-run verifier and require Redis `PASS`.

5. Cloudinary:

   - Set all three Cloudinary credentials.
   - Re-run verifier and require Cloudinary `PASS`.
   - Upload a profile image and resume from the deployed frontend and confirm Cloudinary assets use expected folders/transforms.

6. SMTP:

   - Set production SMTP credentials for a verified sender.
   - Re-run verifier and require SMTP `PASS`.
   - Send verification, reset, applicant, and recruiter notification emails to test mailboxes.

7. Google OAuth:

   - Add the exact Vercel production origin to the Google web client Authorized JavaScript origins.
   - If redirect mode is introduced later, add exact redirect URI paths too.
   - Log in from the deployed frontend and confirm the backend returns HTTP-only session cookies without local storage tokens.

8. Cookie auth:

   - Verify `Set-Cookie` headers on production login/refresh use `Secure`, HTTP-only auth cookies, the intended `SameSite` policy, and the intended domain.
   - Verify an authenticated mutation sends the `csrfToken` cookie and matching `x-csrf-token` header.

9. ClamAV:

   - Run `clamd` as an internal service or private sidecar reachable from the backend service.
   - Do not expose TCP port `3310` publicly.
   - Set `CLAMAV_REQUIRED=true`.
   - Use a non-production test workspace to upload EICAR and require HTTP `422`, an infected scan record, restricted quarantine storage, and no Cloudinary asset.

10. Sentry and OTEL:

    - Set frontend and backend Sentry DSNs.
    - Trigger a controlled test error in a staging deployment and confirm Sentry ingestion.
    - Set OTLP collector endpoint and confirm backend traces arrive after a request through `/health`, login, jobs, and AI routes.

11. AI:

    - Set one provider key.
    - Run:

      ```bash
      VERIFY_AI_LIVE=true npm run verify:deployment -w server
      ```

    - Require AI `PASS`, then exercise each frontend AI workflow with rate limiting and cost monitoring enabled.

12. Platform deploy:

    - Deploy backend to either Railway or Render first and wait for `/health/ready`.
    - Deploy frontend to Vercel with production Vite variables.
    - Re-run browser E2E against the deployed frontend by setting `PLAYWRIGHT_BASE_URL=https://<vercel-domain>`.
