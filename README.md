# El Super Mama — Admin Portal

React + Vite admin dashboard for managing app users, subscriptions, transactions, and program content.

## Stack

- **Frontend**: React + Vite, Tailwind, shadcn/ui components
- **API client**: TanStack Query hooks in `src/api-client/` (generated from the backend's OpenAPI spec, vendored locally — no external workspace dependency)
- **Backend**: expects a separate Express.js API server (see the `el-super-mama-backend` project) reachable at `/api/*`

## Getting started

```bash
pnpm install
pnpm run dev
```

Runs on `http://localhost:5173` by default. Requests to `/api/*` are proxied to the backend — by default `http://localhost:8083`, override with `API_PROXY_TARGET`.

## Environment variables (all optional, sensible defaults)

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `5173` | Dev/preview server port |
| `BASE_PATH` | `/` | Base path if served from a subpath (e.g. `/admin/`) |
| `API_PROXY_TARGET` | `http://localhost:8083` | Where `/api/*` requests are proxied to in dev |

## Scripts

- `pnpm run dev` — start the dev server
- `pnpm run build` — production build, output to `dist/public`
- `pnpm run serve` — preview a production build
- `pnpm run typecheck` — TypeScript check, no emit

## Updating the API client

`src/api-client/` is generated from the backend's OpenAPI spec. If the backend's API changes, regenerate it there and copy the updated files into `src/api-client/generated/`.
