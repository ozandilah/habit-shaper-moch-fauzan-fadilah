# Habit Shaper — Requirements

Source brief: *Engineering Coding Test: Habit Shaper* (Datasaur). This document resolves the
ambiguities in that brief. Decisions were made in a grilling session recorded in
[`agent-log.md`](./agent-log.md). Where this document and the brief disagree, the brief wins.

## 1. Glossary

| Term | Meaning |
| --- | --- |
| **Habit** | Something a user tracks daily. Has a `type`: `build` or `break`. |
| **Build habit** | A habit the user wants to do every day (e.g. meditate). |
| **Break habit** | A habit the user wants to stop (e.g. smoking). |
| **Entry** | A record that a habit "happened" on a calendar date. For a build habit it means *completed*; for a break habit it means *relapsed*. At most one entry per habit per date. |
| **Start date** | The first tracked day of a habit, chosen at creation: today or up to 6 days back. No entries before it. |
| **Today** | The user's local calendar date, sent by the client as `YYYY-MM-DD`. |
| **Edit window** | Today and the 6 days before it (7 dates in total). Entries can only be added or removed inside it. |
| **Schedule** | The weekdays a build habit is planned for (default: every day). |
| **Rest day** | A day outside a build habit's schedule. It is never "missed". |
| **Note** | Optional free text attached to an entry (one per habit per date), e.g. a practice-test score. |
| **Streak** | For a build habit: consecutive completed days, skipping rest days. |
| **Clean streak** | For a break habit: consecutive days without a relapse. |
| **Goal** | A measurable target attached to exactly one habit. |

## 2. Functional requirements

### 2.1 Authentication

- **FR-AUTH-1** A visitor can register with email and password. No email verification.
- **FR-AUTH-2** Emails are trimmed and lowercased; must be a valid email; unique (duplicate → `409`).
- **FR-AUTH-3** Passwords must be at least 8 characters; stored as a bcrypt hash only.
- **FR-AUTH-4** A registered user can log in with email and password. Wrong credentials return a generic `401` (does not reveal whether the email exists).
- **FR-AUTH-5** A successful register or login starts a session: a JWT in an `httpOnly`, `SameSite=Lax` cookie, valid for 7 days. No refresh tokens.
- **FR-AUTH-6** A user can log out; the cookie is cleared.
- **FR-AUTH-7** Every habit, entry and goal belongs to exactly one user. Accessing another user's resource returns `404` (not `403`), so existence is not leaked.

### 2.2 Habits (common)

- **FR-HAB-1** A user can create a habit with `name` (1–100 chars), optional `description` (≤ 500 chars) and `type` (`build` | `break`). Its `startDate` defaults to the client's today and may be set up to 6 days back (the edit window), so a user can start tracking and fill in the last few days; otherwise `422 DATE_OUT_OF_WINDOW`. For a break habit the start date is the first clean day.
- **FR-HAB-2** A user can edit a habit's `name`, `description` and (build habits) schedule. `type` and `startDate` are immutable.
- **FR-HAB-3** A user can delete a habit after a confirmation dialog. Deletion is permanent and cascades to its entries and goals. There is no archive.
- **FR-HAB-4** A user can list their habits, grouped by type, each with its summary stats (§2.3 / §2.4).
- **FR-HAB-5** Tracking is per calendar day. A build habit may be limited to certain weekdays (§2.5a); there are no "N times per week" cadences.

### 2.3 Habit building

- **FR-BLD-1** A user can mark a build habit as completed for any date in the edit window that is on or after its start date, and can unmark it (undo). Marking is idempotent.
- **FR-BLD-2** **Current streak**: the number of consecutive completed days ending at today if today is completed, otherwise ending at yesterday. An uncompleted today does *not* break the streak (it is "pending"). If neither today nor yesterday is completed, the streak is 0.
- **FR-BLD-3** **Longest streak**: the longest run of consecutive completed days ever.
- **FR-BLD-4** **Weekly completion rate**, per ISO week (Monday–Sunday):
  - *Eligible days* = dates in `[max(startDate, Monday), min(today, Sunday)]`, except that today is eligible only if it is completed (today is not "missed" until it is over).
  - *Done days* = completed eligible dates. *Missed days* = eligible − done.
  - *Rate* = done ÷ eligible, rounded to a whole percent; undefined (shown as "—") when eligible is 0.
  - Displayed as e.g. `5/7 done · 2 missed (71%)`.
  - Shown for the **4 most recent weeks, including the current week**.

### 2.4 Habit breaking

- **FR-BRK-1** A user can log a relapse for a break habit on any date in the edit window that is on or after its start date, and can delete a relapse logged by mistake. At most one relapse per date.
- **FR-BRK-2** **Clean streak** (shown as "Day N"):
  - Let `cleanFrom` = the day after the latest relapse on or before today, or `startDate` if there is none.
  - Clean streak = number of days in `[cleanFrom, today]`. The start date itself is day 1.
  - A relapse on today makes the clean streak 0; tomorrow is day 1. This is the "reset on relapse".
- **FR-BRK-3** **Longest clean streak**: the longest run of relapse-free days between `startDate` and today.
- **FR-BRK-4** **Relapse count**: total number of logged relapses.

### 2.5 Goals

- **FR-GOAL-1** A user can create a goal linked to one of their existing habits, with `title` (1–100 chars), `targetType`, `targetValue` and optional `notes` (≤ 500 chars). No deadline.
- **FR-GOAL-2** Target types:
  - `streak` — reach a streak of `targetValue` days (1–365). For a build habit this is the current streak; for a break habit the current clean streak. Allowed for both habit types.
  - `weekly` — complete the habit on at least `targetValue` days (1–7) in the current ISO week. **Build habits only** (rejected with `400` for break habits).
- **FR-GOAL-3** A user can edit a goal's `title`, `targetValue` and `notes`. `habitId` and `targetType` are immutable.
- **FR-GOAL-4** A user can delete a goal.
- **FR-GOAL-5** Progress is computed live, never stored:
  - `current` = current streak / clean streak (for `streak`), or done days in the current week (for `weekly`).
  - `achieved` = `current ≥ targetValue`. It can become false again (e.g. after a relapse or at the start of a new week).
  - Displayed as e.g. `12/30 days` with a progress bar capped at 100%.
- **FR-GOAL-6** A habit can have zero or many goals. A user can list all goals (with their habit name and progress) and the goals of one habit.

### 2.5a Schedules (added after the coding test)

- **FR-SCH-1** A build habit has a schedule: a non-empty set of ISO weekdays (1 = Monday … 7 = Sunday), chosen at creation and editable later. It defaults to every day, which behaves exactly like the original daily tracking. Break habits are always tracked every day; a schedule other than every day on a break habit is rejected with `400 VALIDATION_ERROR`.
- **FR-SCH-2** **Streaks skip rest days.** Walking back from today, a completed day adds 1, a missed *scheduled* day ends the streak, and a rest day is skipped. A completion on a rest day still adds 1 (a bonus). Today pending never breaks it (FR-BLD-2). The longest streak follows the same rule.
- **FR-SCH-3** **Weekly rate**: eligible days are the scheduled days of FR-BLD-4's range, plus any rest day that was completed (counted as both eligible and done, so the rate never exceeds 100%).
- **FR-SCH-4** The UI shows rest days as such: on the 7-day strips, as "Rest day" for today on the dashboard card, and the dashboard's "today" ring only counts habits scheduled today (or done anyway). Changing a schedule recomputes all stats with the new schedule (history is not versioned).

### 2.5b Entry notes (added after the coding test)

- **FR-NOTE-1** When marking a day (completed or relapsed), the user can attach a note (≤ 500 chars; trimmed; empty → none). Re-marking without a note keeps the existing note; sending `null` or an empty note clears it. Unmarking deletes the note with the entry. The edit window (DR-4) applies.
- **FR-NOTE-2** The habit detail page lists every note, newest first, and has a small form to write or change the note of a day in the edit window. For a build habit, saving a note also marks that day done; for a break habit only days with a logged relapse can carry a note.
- **FR-NOTE-3** Notes are plain text; there is no structured score field.

### 2.6 User interface

- **FR-UI-1** Pages: **Login**, **Register**, **Dashboard**, **Habit detail**, **Goals**. Unauthenticated users are redirected to Login.
- **FR-UI-2** **Dashboard**: habits split into *Build* and *Break* sections.
  - Build card: name, current streak, a "Done today" toggle.
  - Break card: name, "Day N" clean streak, an "I relapsed today" toggle (with undo).
  - Buttons to create a habit.
- **FR-UI-3** **Habit detail**: editable name/description (and schedule for build habits), delete button, a row of the last 7 days (the edit window) where each day toggles completed/relapsed, current and longest (clean) streak, relapse count (break), weekly rates for 4 weeks (build), notes (FR-NOTE-2), and the habit's goals.
- **FR-UI-4** **Goals**: all goals with habit name, progress bar and achieved badge; create, edit and delete.
- **FR-UI-5** Clean, modern design that stays lightweight: plain CSS design tokens (no UI framework), one brand colour (teal) with orange for build habits, teal for break habits and rose only for relapses and destructive actions; forms in modal dialogs; usable on mobile widths; respects reduced-motion.
- **FR-UI-6** **Language**: the whole UI is available in English and Indonesian, switched with an EN / ID control in the top bar (and on the login/register pages). The default follows the browser language; the choice is remembered on the device. Dates use the chosen locale; server error codes and validation messages are shown translated.
- **FR-UI-7** **Dark mode**: a light/dark toggle next to the language switch. The default follows the operating system; the choice is remembered on the device and applied before first paint (no flash).
- **FR-UI-8** **Start date picker**: when creating a habit, the start date ("Started" / "Stopped since") is picked on a month calendar. Only today and the 6 previous days are selectable, and the span from the chosen day to today is highlighted as one bar, like a project timeline.

## 3. Date handling rules

- **DR-1** The server has no notion of user timezone. The client sends its local date as `YYYY-MM-DD` — as `startDate` on habit creation, as the entry `date`, and as `today` on any request whose result depends on today.
- **DR-2** Dates are stored as MySQL `DATE`. Server-side date arithmetic works on calendar dates only (UTC-based helpers), never on local-time `Date` objects.
- **DR-3** A client-supplied `today` must be within ±1 day of the server's UTC date (covers UTC−12 … UTC+14); otherwise `422 INVALID_TODAY`.
- **DR-4** An entry `date` must be in `[today − 6, today]` and `≥ startDate`; otherwise `422 DATE_OUT_OF_WINDOW`. Future dates are therefore always rejected.

## 4. Non-functional requirements

- **NFR-1** Stack: React (frontend), Node.js + TypeScript (backend), MySQL (database).
- **NFR-2** The whole stack starts with a single `docker compose up` from the repo root, with only Docker + Docker Compose installed. It works without a `.env` file (safe development defaults); `.env` overrides them.
- **NFR-3** Schema migrations run automatically on boot. A demo user with ~30 days of history is seeded automatically and idempotently (skipped if it exists; disabled with `SEED_DEMO=false`). Demo credentials are in the README.
- **NFR-4** No `node_modules`, build output or real secrets in Git. A `.env.example` documents every variable; the README lists the exact commands.
- **NFR-5** Domain rules (streaks, weekly rates, goal progress, date windows) live in pure functions with thorough unit tests. Auth and per-user isolation are covered by API integration tests.
- **NFR-6** All repo artifacts (docs, README, code comments, commit messages) are in English. Commits follow Conventional Commits and tell the story of the build.

## 5. Out of scope

Password reset, email verification, rate limiting, OAuth, refresh tokens, per-user timezone,
reminders/notifications, habit archiving, "N times per week" cadences, goal deadlines, persisted
"achieved at" history, a multi-month habit history calendar, languages other than English and
Indonesian, CI pipeline.

## 6. Acceptance criteria (end-to-end)

1. `docker compose up` on a clean machine → app reachable at `http://localhost:8080`, migrations applied, demo user present.
2. Register → land on an empty dashboard. Log out → log back in → same data.
3. On the demo habit "Read 20 pages" (streak 2, today pending), mark today done → streak 3; unmark today → streak 2 again (pending today does not break it). A new build habit "Meditate" started yesterday: mark yesterday and today → streak 2. A start date 7 days back is rejected (`422`).
4. Weekly rate for the current week shows done/missed counts per FR-BLD-4.
5. Create break habit "Smoking" → Day 1. Log relapse today → Day 0. Delete the relapse → Day 1.
6. Create goal "30 clean days" (streak, 30) on "Smoking" → `1/30 days`, not achieved. Creating a `weekly` goal on it is rejected.
7. A second user cannot see or modify the first user's habits or goals (`404`).
8. Deleting a habit removes its goals.
