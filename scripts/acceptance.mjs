// End-to-end check of the acceptance criteria in docs/requirements.md §6 against a running stack.
// Needs Node 18+ only (built-in fetch). Without a local Node, run it inside the compose network:
//   docker compose run --rm -v ./scripts:/scripts api node /scripts/acceptance.mjs http://web
// It logs in as the demo user (and restores the demo data it toggles) and registers throwaway users.
const base = process.argv[2];
const pad = (n) => String(n).padStart(2, '0');
const d = new Date();
const TODAY = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const shift = (iso, n) => { const t = new Date(iso + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
let failures = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name} ${extra}`); if (!cond) failures++; };

function client() {
  let cookie = '';
  return async (method, path, body) => {
    const res = await fetch(base + '/api' + path, {
      method, headers: { ...(body && { 'Content-Type': 'application/json' }), ...(cookie && { Cookie: cookie }) },
      body: body && JSON.stringify(body),
    });
    const set = res.headers.getSetCookie().find((c) => c.startsWith('token='));
    if (set) cookie = set.split(';')[0].endsWith('=') ? '' : set.split(';')[0];
    return { status: res.status, body: res.status === 204 ? null : await res.json() };
  };
}
const q = `?today=${TODAY}`;

// 1. Stack up, demo user seeded
const demo = client();
check('1  demo user can log in', (await demo('POST', '/auth/login', { email: 'demo@example.com', password: 'password123' })).status === 200);
const demoHabits = (await demo('GET', '/habits' + q)).body.habits;
check('1  demo data seeded', demoHabits.length === 4, `(${demoHabits.length} habits)`);

// 2. Register → empty dashboard; logout → login → same data
const a = client();
const email = `alice-${Date.now()}@example.com`;
check('2  register', (await a('POST', '/auth/register', { email, password: 'password123' })).status === 201);
check('2  empty dashboard', (await a('GET', '/habits' + q)).body.habits.length === 0);
await a('POST', '/habits' + q, { name: 'Meditate', type: 'build' });
check('2  logout', (await a('POST', '/auth/logout')).status === 204);
check('2  logged out → 401', (await a('GET', '/habits' + q)).status === 401);
await a('POST', '/auth/login', { email, password: 'password123' });
check('2  login again → same data', (await a('GET', '/habits' + q)).body.habits.length === 1);

// 3. Build streak on demo "Read 20 pages" (streak 2, today pending)
const read = demoHabits.find((h) => h.name === 'Read 20 pages');
check('3  starts at streak 2, today pending', read.stats.currentStreak === 2 && !read.stats.doneToday);
await demo('PUT', `/habits/${read.id}/entries/${TODAY}${q}`);
check('3  done today → streak 3', (await demo('GET', `/habits/${read.id}${q}`)).body.habit.stats.currentStreak === 3);
await demo('DELETE', `/habits/${read.id}/entries/${TODAY}${q}`);
check('3  undo → streak 2 (pending, not broken)', (await demo('GET', `/habits/${read.id}${q}`)).body.habit.stats.currentStreak === 2);
const stretch = (await a('POST', '/habits' + q, { name: 'Stretch', type: 'build', startDate: shift(TODAY, -1) })).body.habit;
await a('PUT', `/habits/${stretch.id}/entries/${shift(TODAY, -1)}${q}`);
await a('PUT', `/habits/${stretch.id}/entries/${TODAY}${q}`);
check('3  habit started yesterday: backfill yesterday + today → streak 2', (await a('GET', `/habits/${stretch.id}${q}`)).body.habit.stats.currentStreak === 2);
check('3  start date 7 days back → 422', (await a('POST', '/habits' + q, { name: 'Old', type: 'build', startDate: shift(TODAY, -7) })).status === 422);

// 4. Weekly rate
const weekly = (await demo('GET', `/habits/${read.id}${q}`)).body.habit.weekly;
check('4  4 weeks of rates, done + missed = eligible', weekly.length === 4 && weekly.every((w) => w.doneDays + w.missedDays === w.eligibleDays));

// 5. Break habit
const smoke = (await a('POST', '/habits' + q, { name: 'Smoking', type: 'break' })).body.habit;
check('5  new break habit → Day 1', smoke.stats.cleanStreak === 1);
await a('PUT', `/habits/${smoke.id}/entries/${TODAY}${q}`);
check('5  relapse today → Day 0', (await a('GET', `/habits/${smoke.id}${q}`)).body.habit.stats.cleanStreak === 0);
await a('DELETE', `/habits/${smoke.id}/entries/${TODAY}${q}`);
check('5  delete relapse → Day 1', (await a('GET', `/habits/${smoke.id}${q}`)).body.habit.stats.cleanStreak === 1);

// 6. Goals
const goal = await a('POST', '/goals' + q, { habitId: smoke.id, title: '30 clean days', targetType: 'streak', targetValue: 30 });
check('6  streak goal 1/30, not achieved', goal.status === 201 && goal.body.goal.progress.current === 1 && !goal.body.goal.progress.achieved);
const weeklyGoal = await a('POST', '/goals' + q, { habitId: smoke.id, title: 'x', targetType: 'weekly', targetValue: 3 });
check('6  weekly goal on break habit rejected', weeklyGoal.status === 400 && weeklyGoal.body.error.code === 'GOAL_TYPE_NOT_ALLOWED');

// 7. Isolation
const b = client();
await b('POST', '/auth/register', { email: `bob-${Date.now()}@example.com`, password: 'password123' });
check("7  other user's habit → 404", (await b('GET', `/habits/${smoke.id}${q}`)).status === 404);
check("7  other user's goal → 404", (await b('DELETE', `/goals/${goal.body.goal.id}`)).status === 404);

// 8. Cascade
await a('DELETE', `/habits/${smoke.id}`);
check('8  deleting habit removes its goals', (await a('GET', '/goals' + q)).body.goals.length === 0);

console.log(failures ? `\n${failures} FAILED` : '\nALL ACCEPTANCE CHECKS PASSED');
process.exit(failures ? 1 : 0);
