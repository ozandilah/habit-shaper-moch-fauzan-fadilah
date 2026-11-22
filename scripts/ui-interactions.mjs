// End-to-end UI check: registers a fresh user and exercises every interaction in a real browser.
// Used during development alongside scripts/acceptance.mjs (API level). Needs the stack running,
// Chrome installed and puppeteer-core available (e.g. `npm i --no-save puppeteer-core`):
//
//   node scripts/ui-interactions.mjs [baseUrl] [screenshotDir]
//
// CHROME_PATH overrides the browser binary (default /usr/bin/google-chrome).
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const base = process.argv[2] ?? 'http://localhost:8080';
const out = process.argv[3] ?? 'ui-screenshots';
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 820 });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('dialog', (d) => d.accept());
const results = [];
const check = (name, ok) => results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
const click = async (text, root = page) => {
  const [el] = await root.$$(`xpath/.//button[contains(., "${text}")]`);
  if (!el) throw new Error(`button not found: ${text}`);
  await el.click();
};
const text = () => page.evaluate(() => document.body.textContent);
const waitText = (t) => page.waitForFunction((t) => document.body.textContent.includes(t), {}, t);
const setNumber = async (value) => {
  await page.$eval('dialog input[type=number]', (el) => (el.value = ''));
  await page.type('dialog input[type=number]', value);
};

// Register → welcome state
await page.goto(`${base}/register`, { waitUntil: 'networkidle0' });
await page.type('input[type=email]', `ui-${Date.now()}@example.com`);
await page.type('input[type=password]', 'password123');
await Promise.all([page.click('button[type=submit]'), page.waitForSelector('.welcome')]);
check('new user sees the welcome state', (await text()).includes("Let's shape your first habit"));

// Create a build habit started 2 days ago (via modal)
await click('Build a habit');
await page.waitForSelector('dialog[open]');
await page.type('dialog input[placeholder^="e.g."]', 'Stretch');
const selectable = await page.$$('dialog .calendar__day.is-selectable');
await selectable[selectable.length - 3].click(); // two days ago
await click('Create habit');
await page.waitForSelector('.habit-card');
check('modal closes and card appears', !(await page.$('dialog[open]')));

// Toggle done today on the card
await page.click('.check-button');
await page.waitForSelector('.check-button.is-done');
check('done today → summary 1/1', (await text()).includes('All done'));

// Break habit with a slip + undo
await click('Add', (await page.$$('.section'))[1]);
await page.waitForSelector('dialog[open]');
await page.type('dialog input[placeholder^="e.g."]', 'Junk food');
await click('Create habit');
await waitText('Junk food');
await click('Log slip');
await waitText('Slipped today');
await click('Undo');
await waitText('Clean today');
check('slip and undo on break card', true);

// Detail page: backfill both earlier days → streak 3
const [link] = await page.$$('xpath/.//a[contains(., "Stretch")]');
await Promise.all([link.click(), page.waitForSelector('.day-tile')]);
let tiles = await page.$$('.day-tile');
await tiles[4].click();
await page.waitForFunction(() => document.querySelectorAll('.day-tile--done').length === 2);
tiles = await page.$$('.day-tile');
await tiles[5].click();
await page.waitForFunction(() => document.querySelectorAll('.day-tile--done').length === 3);
check('backfilled tiles → current streak 3 days', (await page.$eval('.overview__stat dd', (e) => e.textContent)) === '3 days');
check('tiles before start date are disabled', await page.$eval('.day-tile', (e) => e.disabled));

// Add a goal from the detail page, with a validation error first
await click('Add goal');
await page.waitForSelector('dialog[open]');
await page.type('dialog input:not([type=number])', 'Week streak');
await setNumber('400');
await click('Create goal');
await page.waitForSelector('dialog .field__error');
check('server validation shown in modal', (await page.$eval('dialog .field__error', (e) => e.textContent)).includes('365'));
await setNumber('7');
await click('Create goal');
await page.waitForFunction(() => !document.querySelector('dialog[open]'));
await waitText('3/7');
check('goal created with live progress 3/7', true);

// Edit goal target to 3 → achieved
await page.click('.goal-card .icon-button');
await page.waitForSelector('dialog[open]');
await setNumber('3');
await click('Save goal');
await page.waitForSelector('.goal-card.is-achieved');
check('editing target to 3 marks goal achieved', true);
await page.screenshot({ path: `${out}/i-detail-after-interactions.png`, fullPage: true });

// Edit habit name
await click('Edit');
await page.waitForSelector('dialog[open]');
await page.$eval('dialog input', (el) => (el.value = ''));
await page.type('dialog input', 'Morning stretch');
await click('Save changes');
await waitText('Morning stretch');
check('habit renamed', true);

// Goals page shows achieved section
await page.goto(`${base}/goals`, { waitUntil: 'networkidle0' });
check('goals page lists achieved goal', (await text()).includes('Achieved') && (await text()).includes('Week streak'));
await page.screenshot({ path: `${out}/j-goals-achieved.png`, fullPage: true });

// Delete habit → back to dashboard, goal gone
await page.goto(`${base}/`, { waitUntil: 'networkidle0' });
const [link2] = await page.$$('xpath/.//a[contains(., "Morning stretch")]');
await Promise.all([link2.click(), page.waitForSelector('.overview')]);
await page.click('.overview .button--danger');
await page.waitForFunction(() => location.pathname === '/');
await page.waitForFunction(() => !document.body.textContent.includes('Morning stretch'));
check('habit deleted and redirected', true);

// Language and theme switches
await page.click('.lang-switch__option[lang=id]');
await waitText('Kebiasaan yang dibangun');
check('switching to ID translates the dashboard', (await text()).includes('Kebiasaan yang dibangun'));
await page.click('.preferences .icon-button');
check('theme toggle sets dark mode', (await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark');
await page.reload({ waitUntil: 'networkidle0' });
check('language and theme persist after reload', (await text()).includes('Kebiasaan yang dibangun') && (await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark');
await page.click('.lang-switch__option[lang=en]');
await page.click('.preferences .icon-button');

// Logout
await page.click('.topbar__end > .icon-button');
await page.waitForSelector('.auth');
check('logout returns to login', true);

console.log(results.join('\n'));
console.log('page errors:', errors.length ? errors : 'none');
await browser.close();
if (errors.length || results.some((line) => line.startsWith('FAIL'))) process.exit(1);
