# Habit Shaper — Implementation Plan

Ordered tasks. Each task ends in a working state and is one Conventional Commit (sometimes two,
e.g. `test:` then `feat:`). Tick the box in the same commit that completes the task.
Target: everything done in one day.

## Phase 0 — Planning

- [x] **T0** Requirements, design, plan, `CLAUDE.md`, agent log.
  `docs: add requirements, design and implementation plan`

## Phase 1 — Skeleton that boots

- [x] **T1** Scaffold `api/`: TypeScript, Express 5, `GET /api/health`, `app.ts`/`index.ts` split, Vitest configured, `config.ts` env parsing.
  `chore(api): scaffold express typescript service`
- [x] **T2** Prisma schema (users, habits, habit_entries, goals) + initial migration.
  `feat(api): add prisma schema and initial migration`
- [x] **T3** Scaffold `web/`: Vite + React + TS, router with placeholder pages, `styles.css`.
  `chore(web): scaffold vite react app`
- [x] **T4** `compose.yml`, `api/Dockerfile`, `web/Dockerfile` + `nginx.conf`, `db/init/` test DB SQL, `.env.example`. Verify: `docker compose up` → `http://localhost:8080` shows the SPA and `/api/health` is `ok`, migrations applied.
  `build: add docker compose stack with auto migrations`

## Phase 2 — API

- [x] **T5** Domain date helpers + build/break stats + goal progress as pure functions, test-first.
  `test(api): ...` / `feat(api): add streak, weekly rate and goal progress logic`
- [x] **T6** Error handling (`AppError`, error shape), zod validation helper, auth routes (register/login/logout/me), `requireAuth` middleware, integration tests.
  `feat(api): add email/password auth with jwt cookie`
- [x] **T7** Habits routes: CRUD, `today` validation, entries PUT/DELETE with edit-window rules, summary + detail stats; integration tests incl. cross-user `404` and cascade.
  `feat(api): add habits and daily entries endpoints`
- [x] **T8** Goals routes: CRUD, `GOAL_TYPE_NOT_ALLOWED`, live progress; integration tests.
  `feat(api): add goals endpoints with live progress`
- [x] **T9** Idempotent demo seed (`demo@example.com` / `password123`, ~30 days of history: 2 build habits, 2 break habits, 3 goals), `SEED_DEMO` flag; wire into container start.
  `feat(api): seed demo user on first boot`

## Phase 3 — Web

- [x] **T10** API client (fetch wrapper, error type, `today()` helper), TanStack Query setup, auth context, Login/Register pages, route guard, logout.
  `feat(web): add login, register and auth guard`
- [x] **T11** Dashboard: Build/Break sections, toggles, create-habit form.
  `feat(web): add habits dashboard`
- [x] **T12** Habit detail: edit/delete, last-7-days toggles, streak stats, weekly rates (build), goals list.
  `feat(web): add habit detail page`
- [x] **T13** Goals page: list with progress bars, create/edit/delete.
  `feat(web): add goals page`

## Phase 4 — Delivery

- [x] **T14** README: overview, prerequisites, exact commands (`docker compose up`, tests, reset with `docker compose down -v`), env variables, demo credentials, project structure, link to docs.
  `docs: write readme with setup instructions`
- [x] **T15** Fresh-clone verification: `docker compose down -v && docker compose up --build`, walk through acceptance criteria in `requirements.md` §6, fix anything found.
  `fix: ...` as needed
- [x] **T16** Final agent-log entry. Remaining for the developer: push to the private repo and invite the reviewer as a collaborator.
  `docs: update agent log`

## Phase 5 — Schedules and notes (after the coding test)

Added for a real use case: a study plan with practice tests only on weekends and drills on
weekdays, plus a place to write down each test's score. See FR-SCH-* and FR-NOTE-* in
`requirements.md`.

- [x] **T17** Domain: `isoWeekday`, `schedule.ts`, schedule-aware streaks and weekly rates, test-first.
  `feat(api): add weekday schedules to streaks and weekly rates`
- [x] **T18** Migration (`schedule_mask`, `habit_entries.note`), `scheduleDays` on create/update, notes on `PUT …/entries/:date`, `notes` on the detail; integration tests.
  `feat(api): add habit schedules and entry notes`
- [x] **T19** Web: weekday picker (create/edit), rest-day states on cards and strips, today's ring counts habits due today, notes section on the habit detail; EN/ID strings.
  `feat(web): add schedule picker, rest days and day notes`
- [x] **T20** Docs and agent log.
  `docs: document schedules and entry notes`

## Cut list (if time runs short, drop in this order)

1. Integration tests beyond auth + cross-user isolation (keep domain unit tests).
2. Goal editing in the UI (keep create/delete).
3. Habit description field in the UI.
