# octopus-media

Watchlist tracker for anime, film, TV and music — episode progress, ratings and
active/finished status.

Next.js frontend, Node API, PostgreSQL.

## Run it

```sh
cd backend && node --test test/*.test.js     # backend tests
cd frontend && npm install && npm run dev    # frontend (Next.js)
```

The backend (`node src/index.js`, port 3001) needs PostgreSQL and the environment in `.env.example`; `docker-compose.yml` runs all three parts (frontend, backend, db).

## Map

- `backend/src/index.js`: the whole Fastify API (about 550 lines): auth hooks, then routes. Order in the file: database pool and config, `/health` and `/api/build`, `/api/auth/*`, `/api/internal/*` (machine-to-machine, shared-secret and acting-user header), `/api/entries` (list, create, `PATCH :id`, `:id/finish`, `:id/rate`, `DELETE`).
- `backend/src/appAccess.js`: the per-user app gate. `build.js`: the `/api/build` stamp. `safeguards.js`: headers, timeouts, error handling.
- `backend/test/`: `node --test`; `boots.test.js` loads the real entrypoint in a subprocess.
- `db/init.sql`: the schema (`media_entries`, `episode_progress`, `music_details`, `ratings`). It runs only when the database volume is first created.
- `frontend/app/`: Next.js app router. `page.tsx` (tabs and list; exports `EntryType` and `MediaEntry`), `login/page.tsx`, `api/[...path]/route.ts` (proxies `/api/*` to the backend).
- `frontend/components/`: `AddEntryModal`, `EntryCard`, `FinishedTab`.
- `frontend/middleware.ts`: redirects signed-out visitors to sign-in and back.
- `docker-compose.yml`: frontend, backend and database; the database is on an internal-only network.

## Adding things

- **An API route.** Add it in `backend/src/index.js` below the hooks, so it is authenticated and gated by default (only `/health`, `/api/build` and `/api/auth/*` skip them). Scope every query by `req.user.username` against `media_entries.user_id`. Add a test in `backend/test/`; `boots.test.js` proves the file still loads.
- **A column or table.** Edit `db/init.sql`, but note it does not run against an existing volume and this service has no startup migration: apply an additive, rerun-safe `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` to the live database as well. Never drop or recreate tables.
- **A media type.** Update the `CHECK` on `media_entries.type` in `db/init.sql` (and the live database), the type checks in `backend/src/index.js` (search for `'anime'`), and `EntryType`, the tab list in `frontend/app/page.tsx` and the labels in `frontend/components/AddEntryModal.tsx`.
- **A page or component.** A file under `frontend/app/` or `frontend/components/`; calls go through `/api/...`, which the catch-all route proxies.
- **An environment variable.** Pass it in `docker-compose.yml` under the service that reads it (the container does not see anything else) and add it to `.env.example`. The frontend middleware runs in the edge runtime, where `process.env` is inlined at build time, so a runtime-only variable there does nothing.
