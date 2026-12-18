# Agent Log

How this project was built with a coding agent (Claude Code). One entry per working session:
goal, key prompts, decisions and corrections. Newest last.

---

## Session 1 — 2026-11-22 — Requirements grilling and planning

**Agent**: Claude Code (Claude Opus 5.5), using the `grilling` skill from the `mattpocock-skills`
plugin (v1.3.1).

**Goal**: Resolve the ambiguities in the coding-test brief before writing any code, then produce
the planning documents.

**Key prompt**

> I'm working on the "Habit Shaper" coding test from `coding-test_habit-shaper.pdf`
> (React + Node TS + MySQL, docker compose up). Grill me on the ambiguous requirements before we
> write docs/requirements.md.

(Conversation was in Indonesian; prompts are translated here.)

**Process**

1. The agent extracted the PDF text and separated what the brief already fixes (stack, auth
   method, compose, submission rules) from what it leaves open.
2. **Round 1** — nine questions, each with a recommended answer. All accepted:
   - Goal is a separate entity linked to one habit (not a synonym for habit).
   - Backfill/undo limited to a recent window; no future dates.
   - Build streak is not broken by an unchecked today ("pending").
   - Weekly completion rate uses ISO weeks (Mon–Sun); today is not "missed" until it ends.
   - Break habit: creation day is day 1; a relapse on day D makes D unclean, D+1 is day 1;
     relapses can be deleted if logged by mistake.
   - Habit type is immutable; delete is a hard delete with cascade.
   - Auth: JWT in an httpOnly cookie, 7 days, bcrypt, `404` for other users' data.
   - Repo documents in English.
3. **Round 2** — eight questions: goal target types, goal achievement semantics, goal/habit
   relation rules, UI scope, demo seed, stack/architecture, testing strategy, agentic artifacts.
   All accepted, with the revisions below.

**Corrections by the developer** (to finish in one day)

| Agent proposal | Revision | Reason |
| --- | --- | --- |
| Goal stores `achievedAt`, stays achieved, manual reset | Progress fully live: `achieved = current ≥ target`; no `achievedAt`, no reset | Less state, less code |
| Monorepo with `packages/shared` for Zod schemas | Just `api/` and `web/` folders | Less tooling setup |
| Habit detail with a 5-week calendar | Toggles for the last 7 days + 4-week weekly rates | Smaller UI |
| Per-user IANA timezone; server computes today | Client sends local `YYYY-MM-DD`; server stores `DATE` | Simpler; no timezone library |

Consequences worked into the design: the edit window became *today + 6 previous days*; the server
validates client-supplied `today` to be within ±1 day of its UTC date; a habit's `startDate` is
the client's today at creation.

**Output**: `docs/requirements.md`, `docs/design.md`, `docs/plan.md`, `CLAUDE.md`, this log.
Also saved an agent memory: converse in Indonesian, write all repo artifacts in English.

**Next**: Plan task T1 — scaffold the API.

---

## Session 2 — 2026-11-22 — Implementation (plan tasks T1–T15)

**Agent**: Claude Code (Claude Opus 5.5).

**Goal**: Build the whole app in one day by working through `docs/plan.md` in order, one
commit per task.

**Key prompts** (translated from Indonesian)

> Before we go further — what is this project, according to the brief?

> OK, clear. Let's continue.

After the plain-language summary of the brief, the developer asked the agent to carry on, and it
worked through T1–T15 on its own, committing after each task.

**How the agent worked**

- **Verify, then commit.** Each task ended with a check before its commit: typecheck + tests,
  `docker compose up` and `curl` for the stack, a migration run against a throwaway MySQL 8.4
  container, and headless-Chrome screenshots (desktop and mobile) for each UI page, also
  clicking through toggles, goal create/edit/delete and server-side validation messages.
- **Test-first domain logic.** The streak / weekly-rate / clean-streak / goal-progress rules
  were committed as failing tests (`test(api): …`) before the implementation (`feat(api): …`).
  All 59 domain tests passed on the first implementation run.
- **Docs kept in sync.** When the code diverged from `design.md` (library choices, file layout,
  function signatures), the same commit updated the docs.
- **Fresh-clone verification.** T15 cloned the repo into a scratch directory, started it with
  `docker compose up --build` on another port, ran the unit (67) and integration (42) suites and
  an HTTP walk-through of every acceptance criterion. That script is kept as
  `scripts/acceptance.mjs`.

**Decisions made during implementation**

| Decision | Reason |
| --- | --- |
| `bcryptjs` instead of `bcrypt` | Pure JS: no native build in the Docker image. |
| Prisma 6, not 7 | Prisma 7 changes configuration (`prisma.config.ts`, driver adapters); 6 keeps `migrate deploy` on boot simple. |
| Initial migration generated with `prisma migrate diff` | No database needed to author it; then verified against real MySQL. |
| Single-stage API image with dev dependencies | So `docker compose run --rm api npm test` works with Docker only. |
| Integration tests use a separate `<db>_test` database created by a MySQL init script; global setup refuses any database not ending in `_test` | Tests can never wipe app data. |
| Login compares against a dummy hash for unknown emails | Both failure paths take similar time, so login timing doesn't reveal which emails exist. |
| Strict PATCH schemas | Sending `type` / `startDate` / `targetType` / `habitId` returns `400` instead of being silently ignored, so the immutability rules are visible. |
| React 19 / React Router 7 / Vite 8 | Versions the Vite template installed; docs updated from "React 18". |

**Corrections and issues found**

- `erasableSyntaxOnly` in the Vite TS config rejected constructor parameter properties in
  `ApiError`; rewritten with explicit fields.
- A label built with chained `.replace()` calls in the weekly-rate row was simplified before commit.
- **Requirements bug found during verification:** acceptance criterion 3 asked to mark *yesterday*
  on a habit created *today*, which DR-4 forbids (no entries before the start date). The criterion
  was rewritten (`docs: fix acceptance criterion…`); the behaviour was kept. Consequence worth
  knowing: a brand-new habit cannot be backfilled.

**Output**: working app (`docker compose up --build` → http://localhost:8080, demo user
seeded), 67 unit tests, 42 API integration tests, end-to-end acceptance script, README.

**Next**: push to the private GitHub repository `habit-shaper-moch-fauzan-fadilah` and invite the
reviewer (done by the developer).

---

## Session 3 — 2026-11-22 — Backdated start dates

**Prompt** (translated): after the agent pointed out that a brand-new habit could not be
backfilled, the developer replied "go ahead".

**Change**: a habit's start date can now be chosen at creation, from today back to 6 days ago
(the same edit window as entries), so a user who starts tracking can fill in the last few days.
For a break habit the start date is the first clean day ("stopped since"). Requirements FR-HAB-1,
DR-1/DR-3 and acceptance criterion 3 were updated; the API now takes `?today=` on
`POST /api/habits` and rejects older start dates with `422 DATE_OUT_OF_WINDOW`.

**Verification**: new unit test for `isWithinEditWindow`, five new API integration tests
(default, backfill to streak 2, backdated break habit, too old / future rejected, missing today),
the acceptance script, and a headless-Chrome run of the new "Started / Stopped since" picker.

**Not done by the agent**: pushing to GitHub and inviting the reviewer — outward-facing steps
left to the developer.

---

## Session 4 — 2026-11-22 — Visual redesign

**Prompt** (translated): "Please make the layout more attractive, professional, commercial and
modern, so users enjoy staying on the site."

**Constraint noted by the agent**: the brief asks for a "lightweight, simple and clean" design,
so the redesign stays framework-free (plain CSS, inline SVG icons, bundled Inter font) and
avoids heavy effects.

**Changes**
- Design tokens (colour scales, radii, layered shadows, focus ring) and a full stylesheet rewrite.
- Split-screen login/register with a brand panel and a product preview card.
- Dashboard: greeting with date, a summary banner (today's progress ring, best streak,
  longest clean run, goals achieved), habit cards in a grid with an icon tile, a 7-day dot strip,
  and a round animated "done today" button; welcome state for new users; loading skeletons.
- Habit detail: hero header, accent stat tiles, a 7-day tile strip and a weekly bar chart.
- Goals: cards with a progress ring, "In progress" / "Achieved" sections and a summary banner.
- Create/edit forms moved into accessible `<dialog>` modals.
- API: habit summaries now include `last7`, so the dashboard dots need no extra requests.

**Correction during review of screenshots**: break-habit goals and chips were rose, which reads
as "bad" for positive progress. Colours were remapped: orange = build, teal = break, rose only for
relapses and delete.

**Verification**: 47 API integration tests, the acceptance script, and a headless-Chrome script
covering 13 interactions (welcome state, modal create, done-today, slip/undo, backfill tiles,
server validation in a modal, goal edit to achieved, rename, delete, logout), plus desktop and
mobile screenshots of every page.

**Follow-up — button cleanup.** The developer said the buttons looked ugly and untidy (translated).
On review the agent agreed: five different button heights, mixed radii, a gradient primary, soft
pills, red outlines, and different layouts for build and break cards. Fixes: one button system with
fixed 32/40/48px heights (solid primary, white secondary, text-only tertiary, 32px icon buttons);
build and break cards share one layout (action top-right, 7-day strip and a status dot
bottom-right, separated by a divider); a solid check ring instead of a dashed one; delete in the
detail header became a trash icon that only turns red on hover; section actions centred on their
headings; modal actions moved into a footer bar. The 13-step UI interaction run was repeated
after the change.

---

## Session 5 — 2026-11-22 — Logo, EN/ID, dark mode, calendar picker, detail header

**Prompts** (translated): "The logo isn't pretty either; add English and Indonesian translation
with a button at the top; add dark mode; why isn't the start date a calendar board, like a project
plan?" — and, mid-task: "the buttons on the detail page still aren't right, and the coloured line
at the top of the card isn't pretty; is there another option for that card?"

**Scope change recorded**: dark mode and i18n were "out of scope" in `requirements.md`; they are now
FR-UI-6 and FR-UI-7, and the calendar picker is FR-UI-8.

**Changes**
- **Logo**: new mark — a three-quarter progress ring with a check and a gold "spark" at the ring's
  leading edge ("one more day done"), wordmark *Habit*Shaper; favicon updated.
- **i18n**: in-house provider with typed keys, `_one`/`_other` plurals, `Intl` dates per locale,
  translated error codes and API validation messages, `<html lang>` kept in sync. EN / ID switch
  in the top bar and on the auth pages; default from the browser language; saved in localStorage.
- **Dark mode**: the stylesheet was rewritten around semantic tokens (surface, accent-soft,
  flame-text, danger-soft…) redefined under `[data-theme='dark']`; an inline script in
  `index.html` applies the saved or system theme before first paint.
- **Calendar picker**: Monday-first month grid; only today and the 6 previous days are
  selectable; the span from the chosen start to today is drawn as one bar per row, like a
  timeline; footer summarises "date → today · N days".
- **Detail header**: the 4px coloured strip and three separate stat cards were replaced by one
  overview card — identity and actions on top, the three key numbers below separated by thin
  dividers. Edit and Delete are now equal secondary buttons (Delete in danger text).

**Corrections during screenshot review**: Indonesian narrow weekday headers were ambiguous
(S S R K J S M) → short names; "Hapus kebiasaan" was much longer than "Ubah" → "Hapus"; "Hari ini"
wrapped in the narrow mobile day tile → the tile shows the weekday on small screens.

**Verification**: typecheck + build; screenshots in light/dark × EN/ID on desktop and mobile;
the UI interaction script grew to 16 checks (language switch, theme toggle, persistence after
reload); Indonesian translation of server validation messages checked separately.

## Session 6 — Public demo deployment

**Goal**: let reviewers try the app live at `habit.edupiere.id` on the developer's existing VPS
without affecting the other sites it hosts.

**Decisions**
- `compose.prod.yml` override: `web` published on `127.0.0.1:8081` only (the host nginx is the
  only way in), secrets required (`${VAR:?}`), `COOKIE_SECURE=true`. Own compose project,
  network and volume.
- `deploy/nginx-habit.conf`: one new vhost following the host's existing pattern; TLS via
  `certbot --nginx`. The domain already has a wildcard `A` record, but no wildcard certificate,
  so the subdomain needs its own certificate.
- Code shipped with `git archive` over SSH (no GitHub credentials on the server); secrets were
  generated on the server with `openssl rand` and never left it.
- No nightly reset of the demo data: the developer may use the instance personally.

**Verification**: `/api/health` ok; HTTPS verifies without `-k`; HTTP redirects to HTTPS; login
sets an `HttpOnly; Secure; SameSite=Lax` cookie; headless Chrome logs in as the demo user with no
page errors; the other sites on the host still respond as before.

## Session 7 — "Ink" visual refresh

**Goal**: a more professional, editorial look, using the developer's other product
(asisten.edupiere.id) as the reference.

**Decision**: borrow that product's skeleton but not its marketing layout, so the app still reads
as a daily tool. Warm graph-paper background, the page column framed by two hairline rails, and
full-width section rules with "+" marks where they cross the rails. Monospace uppercase labels,
numbered sections (`01`, `02`), one italic serif word per headline (`AccentLast`), ink-black
primary buttons, flat hairline cards. The gradient summary banner became a ruled stat table with
corner brackets. The habit colours keep their meaning: orange = build, teal = break, rose =
relapse. The login page shows the demo credentials for reviewers.

**Fonts**: JetBrains Mono and Instrument Serif (italic only), bundled via Fontsource like Inter.

**Verification**: build + lint; screenshots in light/EN and dark/ID on desktop and mobile; no
horizontal scroll at 390px; all 16 UI interaction checks pass. The checks now match
`textContent`, because status labels are uppercased with CSS.

**Corrections**: Indonesian break-habit stats ("Hari ke-9 · Terbaik 12") wrapped mid-phrase in
the wider mono font, so each part now stays on one line and wraps as a whole. The goals page
numbered sections by group rather than by rendered section ("02" with no "01"), so it now
numbers only the sections it renders.

## Session 8 — Documenting the tooling

**Goal**: make the agent setup reproducible for reviewers.

**Decisions**
- The skills plugin is referenced, not copied. It is third-party code installed per machine, and
  vendoring it would mix someone else's files into the submission. `.claude/settings.json`
  enables `mattpocock-skills@claude-plugins-official`, and the README names it with its version.
- The browser script used throughout the UI sessions moved from the agent's scratch space into
  `scripts/ui-interactions.mjs`, with a configurable base URL and Chrome path. It exits non-zero on
  any failed check or page error.

**Verification**: the committed script passes all 16 checks against a local stack.

## Session 9 — Skill vendored into the repository

**Prompt** (developer): why is there no skills folder, and how do I make it a Matt Pocock skill?

**Decision**: replaced the plugin reference with a project skill. `.claude/skills/grilling/` holds
the upstream `SKILL.md` unchanged plus its MIT `LICENSE`, and `.claude/skills/README.md` records
the source and version. Only the skill actually used is copied; the plugin's other skills and its
OpenAI agent config are left out. `.claude/settings.json` was removed: with both in place the same
skill would load twice.

## Session 10 — Weekday schedules and day notes

**Goal**: use the app for a real 7-week study plan (practice tests on Saturday and Sunday,
topic drills Monday to Thursday) and keep each practice test's score.

**Prompt** (developer, after trying it): the app tracks every day, so a weekend-only habit shows
five "missed" days a week and its streak never grows; and there is nowhere to write a score.

**Decisions**
- A schedule is a set of ISO weekdays on build habits only, stored as a 7-bit mask
  (`habits.schedule_mask`, default 127 = every day). With the default, every stat is identical to
  before, so existing habits and the demo data are unaffected.
- Rest days are skipped, not counted: a missed scheduled day ends the streak, a rest day does
  not, and a completion on a rest day is a bonus that counts. The weekly rate adds a completed rest
  day to both eligible and done, so it never exceeds 100%.
- Break habits stay daily; a non-daily schedule on one is a `400`.
- Notes are free text on the existing entry row (`habit_entries.note`), sent as an optional body on
  `PUT …/entries/:date`. Omitting the body keeps the note, so the dashboard's check button never
  wipes a score. A structured score field was rejected: notes serve every habit, scores only one.
- Changing a schedule recomputes history with the new schedule; versioning schedules was not worth
  it for a personal tracker.

**Verification**: domain unit tests for schedules, streaks and weekly rates (written first),
integration tests for schedule validation, rest-day streaks and the note lifecycle, then the full
flow in a browser against a local stack.

**Correction (after deploy)**: browsers kept the previous bundle because `index.html` was served
without `Cache-Control`, so they cached it heuristically. The web container now sends
`Cache-Control: no-cache` for the entry page; hashed assets stay cached for a year.
