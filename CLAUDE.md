# CLAUDE.md

Guidance for coding agents working in this repository.

## Project

Habit Shaper — a web app for building and breaking daily habits with streak tracking and goals.
Datasaur engineering coding test. Read before changing behaviour:

- `docs/requirements.md` — what to build (requirement IDs like `FR-BLD-2`)
- `docs/design.md` — architecture, ERD, API contract
- `docs/plan.md` — ordered tasks; work through them in order and tick them off

If code and docs disagree, fix one of them in the same change — never leave them diverged.

## Stack

- `api/` — Node 22, TypeScript, Express 5, Prisma 6 (MySQL 8.4), Zod, Vitest + supertest
- `web/` — Vite, React 19, TypeScript, React Router 7, TanStack Query 5, plain CSS
- `compose.yml` — `db`, `api`, `web` (nginx proxies `/api` to the api). No shared package between api and web.

## Commands (from the repo root)

```bash
docker compose up --build                              # whole stack → http://localhost:8080
docker compose down -v                                 # stop and wipe the database
docker compose run --rm api npm test                   # domain unit tests
docker compose run --rm api npm run test:integration   # API tests against habit_shaper_test
```

Inside `api/` or `web/` with a local Node, `npm run dev`, `npm run build`, `npm test` also work,
but the Docker commands are the source of truth.

## Rules

- **Language**: everything committed — code, comments, docs, commit messages — is in English.
- **Commits**: Conventional Commits (`feat(api):`, `fix(web):`, `test:`, `docs:`, `build:`, `chore:`). Small, one task per commit, matching `docs/plan.md`.
- **Dates**: calendar dates are `YYYY-MM-DD` strings (`IsoDate`) end to end. The client sends its local `today`; the server never derives "today" from its own local time. Server-side date math goes through `api/src/domain/dates.ts` only. Store as MySQL `DATE`.
- **Domain logic** (streaks, weekly rates, clean streaks, goal progress, edit window) lives in `api/src/domain/` as pure functions with no I/O. Write their tests first.
- **Ownership**: every query for habits, entries or goals is scoped to `req.userId`. Other users' resources return `404`.
- **Errors**: throw `AppError(status, code, message)`; respond with `{ error: { code, message, details? } }`. Use the codes listed in `docs/design.md` §4.
- **Validation**: every request body/param/query goes through a Zod schema.
- **Secrets**: never commit `.env`, keys or certs. New env variables go in `.env.example`, `compose.yml` defaults, `docs/design.md` §6 and the README.
- **Agent log**: at the end of each working session, append a short entry to `docs/agent-log.md` (goal, key prompts, decisions, corrections).
- Keep the UI simple and clean; no UI component libraries.
