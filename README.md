# NetworkHire

NetworkHire is a MERN LinkedIn Clone Lite for developer profiles, professional networking, recruiting, job applications, real-time messaging, dashboards, and career AI workflows.

## Stack

- `client`: React + Vite, Tailwind CSS, Redux Toolkit, React Router, React Query, Axios, React Hook Form, Framer Motion, Socket.io Client, Recharts.
- `server`: Node.js, Express, MongoDB/Mongoose, JWT access and refresh tokens, Socket.io, Cloudinary/Multer uploads, Redis connection support, Nodemailer, Helmet, Winston, rate limiting, Zod validation, input sanitization, ClamAV, Sentry, and OpenTelemetry.
- Delivery: Docker Compose, Vercel SPA config, Render and Railway backend descriptors, GitHub Actions CI.

## Repository layout

```text
client/src/components   shared UI and route guards
client/src/pages        landing, auth, feed, jobs, dashboards, profile, chat
client/src/redux        session and theme state
client/src/services     REST and socket clients
server/src/controllers  REST use cases
server/src/models       MongoDB schemas
server/src/routes       Express route groups
server/src/services     AI, mail, uploads, notifications, sockets
```

## Local run

1. Install Node.js 20+, MongoDB, and Redis or use Docker.
2. Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env`.
3. Run `npm install`.
4. Run `npm run seed` for local sample accounts.
5. Run `npm run dev`.

The Vite app defaults to `http://localhost:5173`; the API health endpoint defaults to `http://localhost:5000/health`.

Sample seed accounts use password `Password123!`: `maya@networkhire.dev`, `ravi@networkhire.dev`, and `admin@networkhire.dev`.

## Feature map

- Authentication: email/password register and login, Google Identity frontend hook, Google ID-token endpoint, enforced email verification for password login, forgot/reset password, protected routes, HTTP-only access/refresh cookies, CSRF tokens, and audit events.
- Profiles: avatar, cover, bio, skills, editable experience, education, certifications, GitHub, portfolio, resume uploads, featured projects, portfolio showcase, PDF/DOCX/OCR resume parsing, ATS analysis, resume section extraction, skill extraction, and resume score history.
- Social: posts for text/image/code, likes, comments, shares, saved-post UI, connection requests, accept/reject states, followers/following, skill-based suggestions, and mutual connection counts.
- Jobs: recruiter CRUD, company ownership, search/filter, saved jobs, application creation, application tracker, applicant filtering, pipeline status updates.
- AI: resume review, ATS checker, job recommendations, cover letters, skill gap analysis, career suggestions through OpenAI or Gemini.
- Real time: authenticated Socket.io one-to-one chat, conversation discovery, typing and presence events, notification toasts/badges, and message seen events.
- Analytics: developer, recruiter funnel, admin moderation, upload audit records, and internal request observability with dashboard views.
- Search: profiles, skills, companies, and jobs.

## API surface

| Area | Routes |
| --- | --- |
| Auth | `POST /api/auth/register`, `/login`, `/google`, `/refresh`, `/logout`, `/verify-email`, `/forgot-password`, `/reset-password` |
| Profiles | `GET /api/profiles/me`, `GET /api/profiles/:userId`, `PATCH /api/profiles/me`, `POST /api/profiles/assets/:field` |
| Jobs | `GET /api/jobs`, `POST /api/jobs`, `PATCH/DELETE /api/jobs/:id`, `POST /api/jobs/:id/save`, `POST /api/jobs/:id/apply` |
| Hiring | `GET /api/jobs/:id/applicants`, `PATCH /api/jobs/applications/:applicationId/status`, `GET /api/jobs/applications/me` |
| Feed | `GET/POST /api/posts`, `POST /api/posts/:id/:action`, `GET/POST /api/posts/:id/comments` |
| Network | `GET /api/network`, `POST /api/network/:userId/connect`, `PATCH /api/network/requests/:id` |
| Workspace | `GET /api/messages/:userId`, `GET/PATCH /api/notifications`, `GET /api/search?q=...` |
| Dashboards | `GET /api/dashboards/developer`, `/recruiter`, `/admin`, `GET /api/admin/observability` |
| AI | `POST /api/ai/:task` |

## Environment

Required production server values are `MONGODB_URI`, `CLIENT_URL`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET`. Configure `REDIS_URL`, SMTP variables, Google client ID, Cloudinary credentials, ClamAV host/required mode, and exactly one AI provider key to enable those integrations. Use `SENTRY_DSN` and `OTEL_EXPORTER_OTLP_ENDPOINT` for monitoring; set `CDN_BASE_URL` only when a CDN fronts Cloudinary asset paths.

Frontend production values are `VITE_API_URL`, `VITE_SOCKET_URL`, and optionally `VITE_GOOGLE_CLIENT_ID` and `VITE_SENTRY_DSN`.

## Docker

Create `server/.env`, set `MONGODB_URI=mongodb://mongo:27017/networkhire`, `REDIS_URL=redis://redis:6379`, `CLAMAV_HOST=clamav`, and `CLAMAV_REQUIRED=true`, then run:

```bash
docker compose up --build
```

The containerized web app listens on port `8080`.

## Deployment notes

- Vercel builds the root workspace with `vercel.json` and serves `client/dist`.
- Render can consume `render.yaml`; Railway can consume `railway.toml` and backend environment secrets.
- Use MongoDB Atlas network access and least-privilege users. Keep JWT, SMTP, Cloudinary, OAuth, and AI keys in provider secret stores.
- Set `CLIENT_URL` to the deployed frontend origin so CORS, refresh cookies, and Socket.io handshakes agree.

## Production controls

- Uploads are scanned before Cloudinary storage. The Docker stack includes `clamd`; production should run `CLAMAV_REQUIRED=true`, keep the daemon on an internal network, persist the quarantine volume with restricted access, and alert on `UploadScan` infected or blocked verdicts.
- Resume analysis parses PDF and DOCX files, renders OCR fallback for low-text PDFs/images when OCR is enabled, extracts sections, and stores ATS snapshots on the profile.
- Monitoring includes request IDs, compression, API latency aggregation, Sentry error capture, OpenTelemetry OTLP export, upload scan records, audit history, and an admin observability panel.
- Email templates cover verification, welcome, password reset, applicant receipt, and recruiter applicant notification flows.
- Admin controls include user restore/suspend/ban actions, report queue state updates, audit history, and moderation persistence.

## Tests

`npm test` runs backend Node/Supertest tests and frontend Vitest tests. If `TEST_MONGODB_URI` is set, the backend workflow integration suite uses that isolated database and covers login/session cookies and CSRF, profile update, company/job/apply/pipeline paths, malware rejection, notification-producing application actions, and admin moderation. `npm run test:e2e -w client` runs the Playwright smoke path.

`npm run verify:deployment -w server` is the backend release gate for production environment and provider wiring. It pings MongoDB, Redis, Cloudinary, SMTP authentication, ClamAV health, secure cookie policy, OAuth config, AI config, Sentry config, and OTLP config without printing secrets. Set `VERIFY_AI_LIVE=true` only when a real AI workflow call is wanted.

## Deployment validation

The launch checklist lives in [`docs/deployment-validation.md`](docs/deployment-validation.md). Provider-backed verification still has to be performed against the real Vercel/Render/Railway origins, OAuth client, SMTP mailbox, Redis, Atlas, Cloudinary, AI provider, ClamAV daemon, Sentry project, and OTLP collector before calling a deployment production-verified.
