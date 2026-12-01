# Mohamed Jasil — Portfolio

Personal software developer portfolio built with TanStack Start, React 19, TypeScript, Tailwind CSS, and an integrated Cloudinary CMS.

## Folder Architecture

- `frontend/` — Unified UI folder: public portfolio (`components/`, `data/`, `lib/`, `pages/`) and protected CMS admin (`admin/components/`, `admin/pages/`)
- `backend/` — **Standalone API service.** Own `package.json`, `tsconfig.json`, env files, and deploy config: `src/config/` (env loader), `src/schemas/` (Zod contract), `src/services/` (Cloudinary CDN), `src/store/` (CMS data), `src/app.ts` (REST routes), `src/server.ts` (Node entry), `api/index.ts` (Vercel entry)
- `src/` — TanStack Router & Vite runtime entrypoints (`routes/`, `router.tsx`, `server.ts`, `start.ts`, `styles.css`)
- `public/` — Static assets & `robots.txt`
- `tests/` — Unit & routing tests
- `backend/.data/` — Local/Node CMS data folder for the API app (configurable via `CMS_DATA_DIR`, gitignored)
- `.output/` — Compiled production build output (`public/` + `server/index.mjs`, gitignored)

## Environment Setup

Each app owns its own env file. Copy `backend/.env.example` to `backend/.env.local`
(development) or `backend/.env.production` (production) for the API app:

- `PORT`, `FRONTEND_URL` — API port and allowed UI origin(s)
- `ASA_ADMIN_PASSWORD` — Required in production to unlock `/admin`
- `ASA_SESSION_SECRET` — Required 32+ character secret for encrypted admin session cookies
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — Signed Cloudinary CDN uploads
- `CLOUDINARY_FOLDER` — Base Cloudinary folder (`mjasil-portfolio` -> `/projects`, `/thumbs`, `/stills`, `/gallery`, `/brand`)
- `CMS_DATA_DIR` — Persistent CMS storage folder for Node deployments (default `.data`, resolved inside `backend/`)
- `SITE_URL`, `ADMIN_EMAIL` — Canonical site URL and default studio login email

The UI app only needs its API origin (`VITE_API_BASE_URL` at build time,
`BACKEND_API_URL` at runtime); see `.env.example`.
## Two Separate Apps

The UI (`frontend/` + `src/`) and the API (`backend/`) are independent apps that
communicate over HTTP. The UI never imports backend server code — every CMS read
and write goes through `frontend/lib/cms-api.ts` against the REST routes in
`backend/src/app.ts`.

| App | Folder | Default port | Own build |
| --- | --- | --- | --- |
| UI (public site + admin) | `frontend/`, `src/` | 8080 | root `package.json` |
| API (CMS, auth, Cloudinary) | `backend/` | 3001 | `backend/package.json` |

The browser calls `/api/*` same-origin: Vite proxies `/api` to the backend in
development, and SSR uses `BACKEND_API_URL` (default `http://127.0.0.1:3001`).

## Development

Run both apps (two terminals):

```sh
# terminal 1 — API
cd backend
pnpm install
pnpm run dev

# terminal 2 — UI
pnpm install
pnpm run dev
```

## Production Build & Run

UI app (deploy the project root, root directory `.`):

```sh
pnpm run typecheck
pnpm test
pnpm run build
pnpm run start
```

API app (deploy `backend/`, root directory `backend`):

```sh
cd backend
pnpm run typecheck
pnpm run build
pnpm run start
```

The production build targets `node-server` locally (`.output/server/index.mjs`) and automatically selects `vercel` when `VERCEL=1` is set (override anytime with `NITRO_PRESET=vercel` or `NITRO_PRESET=cloudflare-module`).
