# Mohamed Jasil — Portfolio

Personal software developer portfolio built with TanStack Start, React 19, TypeScript, Tailwind CSS, and an integrated Cloudinary CMS.

## Folder Architecture

- `frontend/` — Unified UI folder: public portfolio (`components/`, `data/`, `lib/`, `pages/`) and protected CMS admin (`admin/components/`, `admin/pages/`)
- `backend/` — Server env loader & error handlers (`config/`), Zod schemas (`schemas/`), Cloudinary CDN service (`services/`), CMS store (`store/`), and server API functions (`api/`)
- `src/` — TanStack Router & Vite runtime entrypoints (`routes/`, `router.tsx`, `server.ts`, `start.ts`, `styles.css`)
- `public/` — Static assets & `robots.txt`
- `tests/` — Unit & routing tests
- `.data/` — Local/Node CMS data folder (configurable via `CMS_DATA_DIR`, gitignored)
- `.output/` — Compiled production build output (`public/` + `server/index.mjs`, gitignored)

## Environment Setup

Copy `.env.example` to `.env.local` (development) or `.env.production` (production), or configure the same keys in your hosting provider (Vercel / Cloudflare / VPS):

- `ASA_ADMIN_PASSWORD` — Required in production to unlock `/admin`
- `ASA_SESSION_SECRET` — Required 32+ character secret for encrypted admin session cookies
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — Signed Cloudinary CDN uploads
- `CLOUDINARY_FOLDER` — Base Cloudinary folder (`mjasil-portfolio` -> `/projects`, `/thumbs`, `/stills`, `/gallery`, `/brand`)
- `CMS_DATA_DIR` — Persistent CMS storage folder for Node deployments (default `.data`)
- `SITE_URL`, `ADMIN_EMAIL` — Canonical site URL and default studio login email

## Development

```sh
pnpm install
pnpm run dev
```

## Production Build & Run

```sh
pnpm run typecheck
pnpm test
pnpm run build
pnpm run start
```

The production build targets `node-server` locally (`.output/server/index.mjs`) and automatically selects `vercel` when `VERCEL=1` is set (override anytime with `NITRO_PRESET=vercel` or `NITRO_PRESET=cloudflare-module`).
