# Agent Log

How this project was built with a coding agent (Claude Code). One entry per working session:
goal, key prompts, decisions and corrections. Newest last.

---

## Session 1 — 2026-11-22 — Requirements grilling and planning

**Agent**: Claude Code (Claude Opus 5.5), using the `grilling` skill.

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
