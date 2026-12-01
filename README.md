# Mohamed Jasil — Portfolio

Personal software developer portfolio built with TanStack Start, React 19, TypeScript, Tailwind CSS, and an integrated Cloudinary CMS.

## Architecture

- `frontend/` — Public portfolio UI (`components/`, `data/`, `lib/`, `pages/`)
- `admin/` — Protected CMS workspace (`components/`, `pages/`)
- `backend/` — Validation schemas (`schemas/`), Cloudinary CDN service (`services/`), data store (`store/`), server API endpoints (`api/`), and SSR error config (`config/`)
- `src/` — TanStack Router & Vite runtime entrypoints (`routes/`, `router.tsx`, `server.ts`, `start.ts`, `styles.css`)
- `public/` — Static assets & `robots.txt`
- `tests/` — Unit & routing tests

## Development

```sh
pnpm install
pnpm run dev
```

## Build & Verify

```sh
npx tsc --noEmit
npx vitest run
pnpm run build
```
