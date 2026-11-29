# daily-games

Links to daily puzzles, with scores recorded automatically.

- **Site:** Next.js, Prisma and Neon on Vercel. Tabs: Play and Records. `/setup` connects a browser.
- **Userscript:** `src/userscript/` is served at `/daily-games.user.js`. It reads finished games from each site's browser storage (or the page, for Metazooa) and posts them to `/api/results`.
- **Rules:** one result per game per puzzle date, and the first one counts. An earlier play that arrives late replaces it only if both have a play time.
- **Environment:** `DATABASE_URL`, `DATABASE_URL_UNPOOLED` (Neon integration) and `INGEST_KEY` (needed to save scores; viewing is open).
- **Add a game:** a reader in `readers.js`, a host in `main.js`, an `@match` line in the script route and an entry in `src/lib/games.ts`. Then raise `VERSION` in the route.
- **Games to try:** plain links in `TO_TRY` in `src/lib/games.ts`; nothing is recorded for them.
- **Tests:** `npm test`
