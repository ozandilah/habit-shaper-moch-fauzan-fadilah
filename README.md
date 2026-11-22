# Habit Shaper

A lightweight web app for building good habits and breaking bad ones, with daily tracking,
streaks and goals. Built for the Datasaur engineering coding test.

**Live demo**: <https://habit.edupiere.id> — sign in with `demo@example.com` / `password123`,
or register your own account. Deployment notes: [docs/deployment.md](docs/deployment.md).

- **Build habits** (meditate, exercise, read…): mark each day done, track your current and
  longest streak, and see a weekly completion rate with missed days for the last 4 weeks.
- **Break habits** (smoking, junk food, doomscrolling…): track your clean streak (day 1,
  day 2, …); logging a relapse resets it.
- **Goals**: add, edit and remove targets linked to a habit: reach an N-day streak, or
  complete a build habit on N days a week. Progress is computed live.
- **Accounts**: register and log in with email and password. Every user only sees their own data.
- **English / Bahasa Indonesia** and **light / dark mode**, switched from the top bar and remembered
  on the device.

Stack: React 19 + Vite (frontend), Node.js 22 + TypeScript + Express 5 + Prisma (backend),
MySQL 8.4, all wired together with Docker Compose.

## Quick start

Requirements: **Docker** and **Docker Compose** (v2). Nothing else needs to be installed.

```bash
git clone <this-repo-url> habit-shaper-moch-fauzan-fadilah
cd habit-shaper-moch-fauzan-fadilah
docker compose up --build
```

Open **http://localhost:8080** once the `api` container logs `habit-shaper-api listening on port 3000`
(first build takes a few minutes).

On first boot the database schema is migrated automatically and a demo account is seeded:

| Email | Password |
| --- | --- |
| `demo@example.com` | `password123` |

The demo account has two build habits, two break habits, about 30 days of history and one goal
per habit. You can also register a fresh account.

## Commands

All commands run from the repository root.

| Task | Command |
| --- | --- |
| Start everything (foreground) | `docker compose up --build` |
| Start in the background | `docker compose up --build -d` |
| Follow API logs | `docker compose logs -f api` |
| Stop | `docker compose down` |
| Stop and **delete all data** (fresh start, re-seeds demo) | `docker compose down -v` |
| Unit tests (domain logic, no database) | `docker compose run --rm api npm test` |
| API integration tests (uses the `habit_shaper_test` database) | `docker compose run --rm api npm run test:integration` |
| End-to-end acceptance check (stack must be running) | `docker compose run --rm -v ./scripts:/scripts api node /scripts/acceptance.mjs http://web` |

The integration tests need the `db` service; `docker compose run` starts it automatically. They
run against a separate `<MYSQL_DATABASE>_test` database created on the database's first boot, so
they never touch your app data.

## Configuration

Every variable has a development default in `compose.yml`, so **no `.env` file is required**.
To override any of them, copy the example file and edit it:

```bash
cp .env.example .env
```

| Variable | Default | Description |
| --- | --- | --- |
| `MYSQL_ROOT_PASSWORD` | `rootpassword` | MySQL root password. |
| `MYSQL_DATABASE` | `habit_shaper` | App database name. The test database is `<name>_test`. |
| `MYSQL_USER` | `habit` | App database user. Use URL-safe characters. |
| `MYSQL_PASSWORD` | `habitpassword` | App database password. Use URL-safe characters. |
| `JWT_SECRET` | `change-me-in-production` | Secret used to sign session tokens. Set a long random value outside local development. |
| `COOKIE_SECURE` | `false` | Set to `true` when serving over HTTPS. |
| `SEED_DEMO` | `true` | Seed the demo account on boot (skipped if it already exists). |
| `WEB_PORT` | `8080` | Host port for the app. |

MySQL credentials are applied only when the data volume is first created. After changing them,
run `docker compose down -v` to recreate the database.

## Architecture

```
browser ──► web (nginx :8080) ──/api/*──► api (Express :3000) ──► db (MySQL 8.4)
             serves the React SPA          migrate → seed → serve
```

nginx serves the built SPA and proxies `/api` to the API, so the app runs on a single origin
and the httpOnly session cookie needs no CORS setup. The database port is not published.

```
api/          Express + TypeScript API, Prisma schema and migrations, tests
  src/domain/ pure streak / weekly-rate / goal-progress logic (unit tested)
web/          React + Vite SPA, served by nginx
db/init/      MySQL first-boot script (creates the test database)
docs/         requirements, design, plan and agent log
scripts/      end-to-end acceptance check
compose.yml   the whole stack
```

### Key rules

- **Dates** are the user's local calendar dates (`YYYY-MM-DD`), sent by the browser. The server
  stores them as MySQL `DATE` and never uses its own timezone.
- Entries can be added or removed for **today and the previous 6 days**, never before the habit's
  start date and never in the future. A new habit can start up to 6 days back, so recent days can
  be filled in.
- A **break habit** counts its start date as day 1.
- A **build streak** is not broken by a today that isn't done yet; it counts back from yesterday.
- **Weekly completion** uses Monday–Sunday weeks; today only counts once it's done.
- A relapse on day D makes D unclean and the next day is day 1 again.

See [`docs/requirements.md`](docs/requirements.md) for the full rules and
[`docs/design.md`](docs/design.md) for the data model and API contract.

## How it was built

This project was built with a coding agent (Claude Code). The process is part of the repository:

- [`docs/requirements.md`](docs/requirements.md): ambiguities in the brief, resolved through
  a question-and-answer "grilling" session before any code was written.
- [`docs/design.md`](docs/design.md): architecture, ERD and API contract.
- [`docs/plan.md`](docs/plan.md): the ordered task list; each task is one or two commits.
- [`docs/agent-log.md`](docs/agent-log.md): what was asked of the agent, the decisions made,
  and the corrections along the way.
- [`CLAUDE.md`](CLAUDE.md): conventions given to the agent.

The Git history follows the plan task by task (Conventional Commits). The domain logic was
written test-first.

### Tooling

- **Agent**: Claude Code with Claude Opus 5.5.
- **Skills**: the [`mattpocock-skills`](https://github.com/mattpocock/skills) plugin (v1.3.1,
  MIT) from the official Claude Code plugin marketplace. Its `grilling` skill drove the
  requirements session in `docs/agent-log.md` Session 1. The plugin is installed per machine,
  not vendored here; [`.claude/settings.json`](.claude/settings.json) enables it, so Claude Code
  offers to install it when the repository is opened.
- **Checks beyond the test suites**: [`scripts/acceptance.mjs`](scripts/acceptance.mjs) walks the
  acceptance criteria through the API; [`scripts/ui-interactions.mjs`](scripts/ui-interactions.mjs)
  drives every UI interaction in headless Chrome (Puppeteer). Usage is in each file's header.
