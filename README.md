# Mohamed Jasil — Portfolio

Personal software developer portfolio built with TanStack Start, React 19, TypeScript, Tailwind CSS, and an integrated CMS workspace.

## Architecture (`src/`)

- `src/frontend/` — Public portfolio UI (`components/`, `data/`, `hooks/`, `pages/`)
- `src/admin/` — Protected CMS workspace (`components/`, `pages/`)
- `src/backend/` — Validation schemas (`schemas/`), data store (`store/`), server API endpoints (`api/`), and SSR error config (`config/`)
- `src/routes/` — Thin URL route table connecting TanStack Router paths to `frontend/`, `admin/`, and `backend/`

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
