# octopus-media

Watchlist tracker for anime, film, TV and music — episode progress, ratings and
active/finished status.

Next.js frontend, Node API, PostgreSQL.

## Using it

1. **Add an anime or TV show.**
   1. Open the app from the hub.
   2. Tap the **Anime** tab or the **TV** tab.
   3. Tap **+ Add**.
   4. Type the name into **Title**.
   5. Set **Starting Season** to the season you are on.
   6. Set **Starting Episode** to the episode you are on.
   7. Type anything you want to remember into **Notes**, or leave it empty.
   8. Tap **Add**. It worked when the window closes and the show has its own card.
2. **Add a movie.**
   1. Tap the **Movies** tab.
   2. Tap **+ Add**.
   3. Type the name into **Title**.
   4. Type anything you want to remember into **Notes**, or leave it empty.
   5. Tap **Add**. It worked when the movie has its own card.
3. **Add music.**
   1. Tap the **Music** tab.
   2. Tap **+ Add**.
   3. Fill in at least one of **Artist**, **Album** or **Song**.
   4. Tap **Add**. It worked when a card with those names appears.
4. **Keep your place in a show.**
   1. Tap the **Anime** tab or the **TV** tab.
   2. Find the card for the show.
   3. Tap **+** beside **E** after you watch an episode.
   4. Check that the number beside **E** went up and **saving…** has gone.
   5. Tap **−** beside **E** if you went one too far.
5. **Move to another season.**
   1. Find the card on the **Anime** tab or the **TV** tab.
   2. Tap **+** beside **S**. **Warning: this puts the episode back to 1.**
   3. Check that the number beside **S** went up and the number beside **E** says 1.
6. **Mark something as finished.**
   1. Find its card on the **Anime**, **Movies**, **TV** or **Music** tab.
   2. Tap **✓ Finished**, or **✓ Listened** for music. **Warning: there is no button to move it back.**
   3. Tap the **Finished** tab.
   4. Check that it is listed there with today's date.
7. **Say whether you liked it.**
   1. Tap the **Finished** tab.
   2. Tap **👍** or **👎** on the card. It worked when the button lights up.
   3. Tap the same button again to clear your rating.
8. **Look back through what you finished.**
   1. Tap the **Finished** tab.
   2. Next to **Sort:**, tap **Date**, **👍 First** or **👎 First**.
   3. Next to **Type:**, tap the kind you want, or **All**.
   4. Next to **Rating:**, tap **👍**, **👎** or **All**.
9. **Remove something.**
   1. Find its card.
   2. Tap **✕** on the card. **Warning: it is deleted at once, with no question asked, and cannot be brought back.**
   3. Check that the card is gone.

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
- The suite look: `frontend/app/layout.tsx` imports the kit (tokens, `data-app="media"` accent, base, components, layout) before `globals.css` and puts the kit's theme boot in `<head>` (read at build by `next.config.mjs`). `frontend/tailwind.config.ts` maps every colour name onto a kit token, so use those names (`bg-surface`, `text-muted`, `bg-accent/15`, `text-danger`), never a stock Tailwind hue or a hex; `npm test` in `frontend/` checks it.
- `frontend/middleware.ts`: redirects signed-out visitors to sign-in and back.
- `docker-compose.yml`: frontend, backend and database; the database is on an internal-only network.

## Adding things

- **An API route.** Add it in `backend/src/index.js` below the hooks, so it is authenticated and gated by default (only `/health`, `/api/build` and `/api/auth/*` skip them). Scope every query by `req.user.username` against `media_entries.user_id`. Add a test in `backend/test/`; `boots.test.js` proves the file still loads.
- **A column or table.** Edit `db/init.sql`, but note it does not run against an existing volume and this service has no startup migration: apply an additive, rerun-safe `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` to the live database as well. Never drop or recreate tables.
- **A media type.** Update the `CHECK` on `media_entries.type` in `db/init.sql` (and the live database), the type checks in `backend/src/index.js` (search for `'anime'`), and `EntryType`, the tab list in `frontend/app/page.tsx` and the labels in `frontend/components/AddEntryModal.tsx`.
- **A page or component.** A file under `frontend/app/` or `frontend/components/`; calls go through `/api/...`, which the catch-all route proxies.
- **An environment variable.** Pass it in `docker-compose.yml` under the service that reads it (the container does not see anything else) and add it to `.env.example`. The frontend middleware runs in the edge runtime, where `process.env` is inlined at build time, so a runtime-only variable there does nothing.

## Routes

The backend (`backend/src/index.js`, Fastify). The Next.js frontend serves the pages.

| Path | Method | Auth | Purpose |
|---|---|---|---|
| `/health` | GET | none | `{ ok, service }` liveness |
| `/api/build` | GET | none | build stamp, so a deploy can be checked |
| `/api/user-data` | POST | one-time ticket from auth | export or delete one person's data |
| `/api/auth/access` | GET | none | 200 allowed, 401 signed out, 403 signed in but not given the app; used by the page middleware |
| `/api/auth/login` | POST | none | answers that sign-in is central, with the sign-in page's address |
| `/api/auth/logout` | GET, POST | none | redirects to auth's sign-out and back |
| `/api/auth/me` | GET | none (401 when signed out) | who is signed in |
| `/api/entries` | GET | signed in, app access | list your entries |
| `/api/entries` | POST | signed in, app access | add an entry |
| `/api/entries/:id` | PATCH | signed in, app access | change an entry; notes change only when sent |
| `/api/entries/:id/finish` | PATCH | signed in, app access | mark an entry finished |
| `/api/entries/:id/rate` | PATCH | signed in, app access | rate an entry |
| `/api/entries/:id` | DELETE | signed in, app access | delete an entry |
| `/api/internal/entries` | GET | `x-internal-secret` (cortex) | list an account's entries, filtered by status and type |
| `/api/internal/entries` | POST | `x-internal-secret` (cortex) | add an entry by title |
| `/api/internal/progress` | POST | `x-internal-secret` (cortex) | set or advance season and episode, found by title |

Gates run in this order (all `preHandler` hooks): the internal secret for `/api/internal/*` (fails closed if `INTERNAL_SECRET` is unset), the SSO cookie, the sign-in gate, then the app access gate. `/health`, `/api/build`, `/api/user-data` and `/api/auth/*` skip the last two. Keep this table in the same commit as a route change.
