# Mohamed Jasil — Portfolio

Personal software developer portfolio & CMS separated into two independent deployable folders:

- **`backend/`** — Standalone Node / Vercel REST API server (`PORT=3001`) with HMAC cookie auth, Cloudinary CDN uploads, and **Prisma + PostgreSQL** (`portfolio` schema, optional `DATABASE_URL`) with built-in JSON file store fallback (`.data/asa-cms.json`)
- **`frontend/`** — Unified TanStack Start SSR + React 19 UI containing **both** the public portfolio and `/admin` CMS (`PORT=8080`), communicating with `backend/` over HTTP REST (`/api/*`)

## Architecture

```text
├── backend/                     # Standalone API (push/deploy independently)
│   ├── api/index.ts             # Vercel serverless handler
│   ├── src/
│   │   ├── app.ts               # REST API router + CORS
│   │   ├── auth.ts              # Signed HMAC cookie sessions
│   │   ├── server.ts            # Node HTTP server (:3001)
│   │   ├── config/env.server.ts # Runtime & .env loader
│   │   ├── data/seed-data.ts    # Default portfolio seed
│   │   ├── schemas/cms-types.ts
│   │   ├── services/cloudinary.server.ts
│   │   └── store/cms-store.server.ts
│   ├── .env.example
│   ├── package.json
│   └── vercel.json
│
├── frontend/                    # Unified Public + Admin UI (push/deploy independently)
│   ├── public/                  # Static SVG/PNG assets & robots.txt
│   ├── src/
│   │   ├── admin/               # Protected /admin CMS UI
│   │   ├── components/          # Public UI & Motion primitives
│   │   ├── data/                # Static portfolio constants
│   │   ├── lib/                 # REST API client (cms-api.ts), CDN & SEO helpers
│   │   ├── pages/               # Public pages
│   │   ├── routes/              # TanStack Router routes (public + /admin)
│   │   └── types/cms-types.ts
│   ├── router.tsx
│   ├── server.ts
│   ├── start.ts
│   ├── styles.css
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
│
├── tests/                       # Workspace unit & routing tests
├── package.json                 # Root workspace helper scripts
└── pnpm-workspace.yaml
```

## Local Development (Both Together)

```sh
pnpm install
pnpm dev
```

- Frontend (Public + `/admin`): `http://localhost:8080`
- Backend REST API: `http://localhost:3001`

## Separate Production Deployment

### Push Only One Folder (Git Subtree)
```sh
git subtree split --prefix=backend -b backend-only
git push <BACKEND_REPO_URL> backend-only:main

git subtree split --prefix=frontend -b frontend-only
git push <FRONTEND_REPO_URL> frontend-only:main
```

### Environment Variables
- **`backend/`** (`backend/.env.example`):
  - `PORT=3001`
  - `FRONTEND_URL=https://mjasilof.vercel.app`
  - `SITE_URL=https://mjasilof.vercel.app`
  - `ASA_ADMIN_PASSWORD`, `ASA_SESSION_SECRET` (32+ chars)
  - `DATABASE_URL` (optional PostgreSQL; omit for built-in `.data/asa-cms.json`)
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER`
- **`frontend/`** (`frontend/.env.example`):
  - `BACKEND_API_URL=https://backend-psi-azure-lbawggq0ke.vercel.app`
  - `VITE_API_BASE_URL=https://backend-psi-azure-lbawggq0ke.vercel.app`
