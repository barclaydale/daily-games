# daily-games

Links to daily puzzles, with scores recorded automatically.

- **Site:** Next.js, Prisma and Neon on Vercel. Tabs: Play, Flags and Records. `/setup` connects a browser.
- **Userscript:** `src/userscript/` is served at `/daily-games.user.js`. It reads finished games from each site's browser storage (or the page, for Metazooa and Thrice) and posts them to `/api/results`.
- **iPhone / iPad:** use Safari with the free [Userscripts](https://apps.apple.com/app/userscripts/id1463298887) extension, allowed on all websites; `/setup` shows the steps on iOS. Extensions don't run in the NYT Games app or a Home Screen web app, so scores from those aren't seen.
- **Rules:** one result per game per puzzle date, and the first one counts. An earlier play that arrives late replaces it only if both have a play time.
- **Environment:** `DATABASE_URL`, `DATABASE_URL_UNPOOLED` (Neon integration) and `INGEST_KEY` (needed to save scores; viewing is open).
- **Add a game:** a reader in `readers.js`, a host in `main.js`, an `@match` line in the script route and an entry in `src/lib/games.ts`. Then raise `VERSION` in the route.
- **Games to try:** plain links in `TO_TRY` in `src/lib/games.ts`; nothing is recorded for them.
- **Flags:** a quiz on 197 flags. Rules and spellings are in `src/lib/flags.mjs`, the list in `src/lib/flag-list.mjs`, images in `public/flags` (flagcdn.com, public domain). Every answer is a `FlagAttempt` row. Saving needs a cookie, set by entering the key once on `/setup` or in the quiz.
- **Tests:** `npm test`
