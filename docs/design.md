# Habit Shaper — Design

Implements [`requirements.md`](./requirements.md). Requirement IDs (e.g. `FR-BLD-2`) are referenced
where relevant.

## 1. Architecture

```
            browser
               │  http://localhost:8080
               ▼
┌──────────────────────────────┐
│ web  (nginx)                 │  serves the built React SPA
│  /        → static files     │
│  /api/*   → proxy to api:3000│  same origin → no CORS, cookie just works
└──────────────┬───────────────┘
               ▼
┌──────────────────────────────┐
│ api  (Node 22, Express 5, TS)│  on start: prisma migrate deploy → seed → listen
└──────────────┬───────────────┘
               ▼
┌──────────────────────────────┐
│ db   (MySQL 8.4)             │  named volume, healthcheck; not exposed to host
└──────────────────────────────┘
```

### Repository layout

```
compose.yml
.env.example
README.md
CLAUDE.md
docs/                     requirements, design, plan, agent log
db/init/                  MySQL first-boot script (creates the test database + grants)
api/
  Dockerfile
  prisma/schema.prisma
  prisma/migrations/
  src/
    index.ts              bootstrap (listen)
    app.ts                express app factory (used by tests)
    config.ts             env parsing (zod)
    db.ts                 Prisma client
    domain/               PURE functions — no I/O
      dates.ts            YYYY-MM-DD arithmetic, ISO weeks, window checks
      buildStats.ts       streak, longest streak, weekly rates
      breakStats.ts       clean streak, longest clean streak
      goalProgress.ts
    http/
      auth.ts             cookie + JWT middleware
      errors.ts           AppError + error handler
      validate.ts         zod request validation helper
      params.ts           `today` / id / date parameter parsing
    routes/
      auth.routes.ts
      habits.routes.ts
      goals.routes.ts
    services/             DB access + composing domain functions
      habitStats.ts       habit row → summary, last7, weekly, goal stats
    demoData.ts           deterministic demo user + 30 days of history (idempotent)
    seed.ts               container entry: runs the demo seed unless SEED_DEMO=false
  test/
    unit/*.test.ts        unit tests for app wiring and config (no DB)
    domain/*.test.ts      unit tests for domain functions (no DB)
    api/*.test.ts         integration tests (supertest + test DB)
web/
  Dockerfile              multi-stage: vite build → nginx
  nginx.conf
  src/
    main.tsx, App.tsx     router + auth guard
    api/                  fetch wrapper + typed endpoint functions
    lib/date.ts           local dates (YYYY-MM-DD) and locale-aware formatting
    i18n/                 en.ts / id.ts dictionaries + I18nProvider (t, plural forms, server-message map)
    theme/                ThemeProvider (light/dark, persisted; index.html applies it before paint)
    pages/                Login, Register, Dashboard, HabitDetail, Goals
    components/
    styles.css
```

### Technology choices

| Concern | Choice | Why |
| --- | --- | --- |
| API framework | Express 5 | Familiar, minimal; v5 forwards async errors to the error handler. |
| ORM / migrations | Prisma 6 | Type-safe client; `prisma migrate deploy` runs cleanly at container start. |
| Validation | Zod | Request schemas + inferred types in one place. |
| Auth | `jsonwebtoken` + `bcryptjs` + `cookie-parser` | Requirements FR-AUTH-1…7. `bcryptjs` is pure JS, so no native build in the image. |
| Tests | Vitest + supertest | Fast unit tests; HTTP-level integration tests. |
| Frontend | Vite + React 19 + TS, React Router 7, TanStack Query 5 | Router for 5 pages; Query handles caching/invalidation after toggles. |
| Styling | Plain CSS with semantic design tokens redefined per theme (`data-theme` on `<html>`), Inter font bundled via `@fontsource-variable/inter`, inline SVG icons | Polished but lightweight: no UI framework or icon library, no external font request. |
| i18n | Small in-house provider with typed keys (`en.ts` is the source of truth; `id.ts` must cover every key) | Two languages only; a library like i18next would add weight for no benefit. |

Types are not shared between `api/` and `web/` (no shared package, by decision); the web app
keeps its own small `api/types.ts` mirroring the contract below.

## 2. Data model (ERD)

```
users 1───* habits 1───* habit_entries
                 1───* goals
```

```
users
  id             INT PK AUTO_INCREMENT
  email          VARCHAR(255) UNIQUE NOT NULL      -- lowercased
  password_hash  VARCHAR(255) NOT NULL
  created_at     DATETIME NOT NULL DEFAULT now

habits
  id             INT PK AUTO_INCREMENT
  user_id        INT FK → users.id ON DELETE CASCADE, INDEX
  name           VARCHAR(100) NOT NULL
  description    VARCHAR(500) NULL
  type           ENUM('build','break') NOT NULL     -- immutable
  start_date     DATE NOT NULL                      -- client's today at creation; immutable
  schedule_mask  TINYINT UNSIGNED NOT NULL DEFAULT 127  -- weekdays, bit 0 = Mon … bit 6 = Sun (FR-SCH-1)
  created_at     DATETIME NOT NULL DEFAULT now
  updated_at     DATETIME NOT NULL

habit_entries                                       -- build: completed; break: relapsed
  id             INT PK AUTO_INCREMENT
  habit_id       INT FK → habits.id ON DELETE CASCADE
  date           DATE NOT NULL
  note           VARCHAR(500) NULL                  -- FR-NOTE-1
  created_at     DATETIME NOT NULL DEFAULT now
  UNIQUE (habit_id, date)

goals
  id             INT PK AUTO_INCREMENT
  habit_id       INT FK → habits.id ON DELETE CASCADE, INDEX
  title          VARCHAR(100) NOT NULL
  target_type    ENUM('streak','weekly') NOT NULL   -- immutable
  target_value   INT NOT NULL                       -- streak 1–365, weekly 1–7
  notes          VARCHAR(500) NULL
  created_at     DATETIME NOT NULL DEFAULT now
  updated_at     DATETIME NOT NULL
```

A single `habit_entries` table serves both habit types; its meaning comes from `habits.type`.
Goal ownership is checked through `goals.habit_id → habits.user_id`.

## 3. Domain logic

All functions take and return `YYYY-MM-DD` strings (type `IsoDate`) and are pure.

```ts
// dates.ts
isIsoDate(value: string): boolean                  // real calendar date in YYYY-MM-DD
addDays(d: IsoDate, n: number): IsoDate
diffDays(a: IsoDate, b: IsoDate): number          // a − b
isoWeekStart(d: IsoDate): IsoDate                  // Monday
serverUtcToday(now?: Date): IsoDate
isValidToday(today: string, serverToday: IsoDate): boolean        // DR-3, ±1 day
editWindow(today): IsoDate[]                       // today−6 … today, oldest first
isWithinEditWindow(date, today): boolean           // today−6 … today (also bounds a new habit's startDate)
isInEditWindow(date, today, startDate): boolean                    // DR-4
toDbDate(d: IsoDate): Date / fromDbDate(d: Date): IsoDate          // Prisma DATE ⇄ IsoDate

isoWeekday(d: IsoDate): number                     // 1 = Monday … 7 = Sunday

// schedule.ts — schedule = set of ISO weekdays (default EVERY_DAY)
isScheduled(d, schedule), isEveryDay(schedule), isValidScheduleDays(days)
scheduleToMask(days) / maskToScheduleDays(mask)    // ⇄ habits.schedule_mask

// buildStats.ts — completed = set of completed dates; rest days are skipped (FR-SCH-2/3)
currentStreak(completed, today, schedule?): number            // FR-BLD-2
longestStreak(completed, today, schedule?): number            // FR-BLD-3
weeklyRates(completed, startDate, today, weeks = 4, schedule?): WeekRate[]    // FR-BLD-4, newest first
  // WeekRate = { weekStart, eligibleDays, doneDays, missedDays, rate: number | null }

// breakStats.ts — relapses = set of relapse dates
cleanStreak(relapses, startDate, today): number    // FR-BRK-2
longestCleanStreak(relapses, startDate, today): number             // FR-BRK-3

// goalProgress.ts
isGoalTypeAllowed(targetType, habitType): boolean  // FR-GOAL-2
isValidTargetValue(targetType, value): boolean     // streak 1–365, weekly 1–7
goalProgress({ targetType, targetValue }, { streak, doneThisWeek }): { current, target, achieved }   // FR-GOAL-5
```

Entries dated after `today` (possible only if a client's clock moved backwards) are ignored by
all stats functions.

## 4. API contract

Base path `/api`. JSON bodies. Auth via the `token` cookie. All endpoints except
`register`, `login` and `health` return `401 UNAUTHENTICATED` without a valid session.

**Error shape** (all errors):

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Human readable", "details": [ ... ] } }
```

| Status | Codes |
| --- | --- |
| 400 | `VALIDATION_ERROR`, `GOAL_TYPE_NOT_ALLOWED` |
| 401 | `UNAUTHENTICATED`, `INVALID_CREDENTIALS` |
| 404 | `NOT_FOUND` (also for other users' resources) |
| 409 | `EMAIL_TAKEN` |
| 422 | `INVALID_TODAY`, `DATE_OUT_OF_WINDOW` |

`today` query parameter: required (`YYYY-MM-DD`, validated per DR-3) on every endpoint marked **(today)**.

### Health

| Method & path | Response |
| --- | --- |
| `GET /api/health` | `200 { "status": "ok" }` |

### Auth

| Method & path | Body | Response |
| --- | --- | --- |
| `POST /api/auth/register` | `{ email, password }` | `201 { user }` + sets cookie · `409 EMAIL_TAKEN` |
| `POST /api/auth/login` | `{ email, password }` | `200 { user }` + sets cookie · `401 INVALID_CREDENTIALS` |
| `POST /api/auth/logout` | — | `204`, clears cookie |
| `GET /api/auth/me` | — | `200 { user }` · `401` |

`user` = `{ id, email }`.

### Habits

| Method & path | Body | Response |
| --- | --- | --- |
| `GET /api/habits` **(today)** | — | `200 { habits: HabitSummary[] }` ordered by `createdAt` |
| `POST /api/habits` **(today)** | `{ name, description?, type, startDate?, scheduleDays? }` (startDate defaults to today, `today − 6 … today`; scheduleDays defaults to every day, build only) | `201 { habit: HabitSummary }` · `422 DATE_OUT_OF_WINDOW` (startDate) |
| `GET /api/habits/:id` **(today)** | — | `200 { habit: HabitDetail }` |
| `PATCH /api/habits/:id` **(today)** | `{ name?, description?, scheduleDays? }` (strict: `type`/`startDate` → `400`; empty description → `null`) | `200 { habit: HabitSummary }` |
| `DELETE /api/habits/:id` | — | `204` (cascades entries + goals) |
| `PUT /api/habits/:id/entries/:date` **(today)** | optional `{ note?: string \| null }` (strict; omitted keeps the note, `null`/empty clears it) | `204` idempotent · `422 DATE_OUT_OF_WINDOW` |
| `DELETE /api/habits/:id/entries/:date` **(today)** | — | `204` idempotent (removes the note too) · `422 DATE_OUT_OF_WINDOW` |

`scheduleDays` is a non-empty array of distinct ISO weekdays (1 = Monday … 7 = Sunday); anything
else, or a schedule other than every day on a break habit, is `400 VALIDATION_ERROR`.

```ts
type HabitSummary = {
  id: number; name: string; description: string | null;
  type: 'build' | 'break'; startDate: IsoDate; createdAt: string;
  scheduleDays: number[];                                           // all seven for break habits
  stats: BuildSummary | BreakSummary;
  last7: { date: IsoDate; marked: boolean; editable: boolean; scheduled: boolean; note: string | null }[];
  // edit window; marked = completed / relapsed; scheduled = false on a rest day
};
type BuildSummary = { currentStreak: number; longestStreak: number; doneToday: boolean; scheduledToday: boolean };
type BreakSummary = { cleanStreak: number; longestCleanStreak: number; relapseCount: number; relapsedToday: boolean };

type HabitDetail = HabitSummary & {
  weekly: WeekRate[] | null;                                        // build only, 4 weeks, newest first
  notes: { date: IsoDate; note: string }[];                         // every note, newest first
  goals: GoalWithProgress[];
};
```

### Goals

| Method & path | Body | Response |
| --- | --- | --- |
| `GET /api/goals` **(today)** | — | `200 { goals: GoalWithProgress[] }` (optional `?habitId=`) |
| `POST /api/goals` **(today)** | `{ habitId, title, targetType, targetValue, notes? }` | `201 { goal }` · `400 GOAL_TYPE_NOT_ALLOWED` · `404` (habit) |
| `PATCH /api/goals/:id` **(today)** | `{ title?, targetValue?, notes? }` | `200 { goal }` |
| `DELETE /api/goals/:id` | — | `204` |

```ts
type GoalWithProgress = {
  id: number; habitId: number; habitName: string; habitType: 'build' | 'break';
  title: string; targetType: 'streak' | 'weekly'; targetValue: number; notes: string | null;
  progress: { current: number; target: number; achieved: boolean };
};
```

## 5. Auth flow

- Register/login: validate → bcrypt via `bcryptjs` (cost 10; unknown emails are compared against a dummy hash so both failure paths take similar time) → sign JWT `{ sub: userId }` with `JWT_SECRET`, 7-day expiry → set cookie `token` (`httpOnly`, `SameSite=Lax`, `Secure` when `COOKIE_SECURE=true`, `path=/`, `maxAge` 7 days).
- `requireAuth` middleware verifies the cookie and sets `req.userId`; every service query filters by it.
- The SPA calls `GET /api/auth/me` on load to decide between the app and the login page.

## 6. Containers & configuration

| Service | Image | Notes |
| --- | --- | --- |
| `db` | `mysql:8.4` | Volume `db-data`; `db/init/01-create-test-database.sh` creates `${MYSQL_DATABASE}_test` on first boot; healthcheck `mysqladmin ping` over TCP. Port not published. |
| `api` | built from `api/` (single stage, Node 22 slim + openssl; keeps dev deps so tests run in the container) | `depends_on: db (service_healthy)`; command `npm run start:container` = `prisma migrate deploy && node dist/seed.js && node dist/index.js`. Gets `DATABASE_URL` and `TEST_DATABASE_URL`. |
| `web` | built from `web/` (node build stage → `nginx:alpine`) | Publishes `${WEB_PORT:-8080}:80`; proxies `/api/` to `api:3000`; SPA fallback to `index.html`. |

Environment variables (all have development defaults in `compose.yml`, so `.env` is optional):

| Variable | Default | Used by |
| --- | --- | --- |
| `MYSQL_ROOT_PASSWORD` | `rootpassword` | db |
| `MYSQL_DATABASE` | `habit_shaper` | db, api |
| `MYSQL_USER` / `MYSQL_PASSWORD` | `habit` / `habitpassword` | db, api |
| `JWT_SECRET` | `change-me-in-production` | api |
| `COOKIE_SECURE` | `false` | api |
| `SEED_DEMO` | `true` | api |
| `WEB_PORT` | `8080` | web |

`DATABASE_URL` is assembled in `compose.yml` from the MySQL variables.

## 7. Testing

- `api/test/domain`: unit tests for every function in §3, including edge cases (empty history, today pending, relapse today, start date mid-week, gaps, week boundaries, month/year boundaries).
- `api/test/api`: integration tests (`vitest.integration.config.ts`) against `habit_shaper_test`; a global setup applies migrations and refuses any database not ending in `_test`; each test starts from an empty database: auth flow, `401` without a cookie, cross-user `404`, edit-window `422`, `weekly` goal on a break habit `400`, cascade delete.
- Commands (from the repo root):
  - `docker compose run --rm api npm test` — unit tests (`test/unit` + `test/domain`)
  - `docker compose run --rm api npm run test:integration` — integration tests (needs `db`)
