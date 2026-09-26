// Reusable browser check using the globally installed Playwright; no project dependency.
// Run against a disposable local demo: npm run start -- --port 3091
const { chromium } = require(require('node:path').join(
  require('node:child_process').execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'playwright'));
const assert = require('node:assert/strict');
const base = process.env.PREVIEW_TEST_URL || 'http://localhost:3091';
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname)) throw new Error('Use a disposable local demo');

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ timezoneId: 'Asia/Taipei' });
    const alice = await context.newPage();
    const bob = await context.newPage();
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + 10);
    deadline.setHours(18, 0, 0, 0);
    const post = async (url, data) => {
      const response = await context.request.post(`${base}${url}`, { data });
      assert.ok(response.ok(), `${url}: ${await response.text()}`);
      return response.json();
    };
    const create = (title) => post('/api/tasks', { actorId: 'alice', title, estimatedHours: 2, assigneeId: 'bob', deadline: deadline.toISOString() });
    const { task: draft } = await create('CP2 M1 preview under review');
    const bookingTitle = `CP2 M1 booking ${Date.now()}`;
    const { task: booking } = await create(bookingTitle);
    const { task: proposed } = await post(`/api/tasks/${booking.id}/propose`, { actorId: 'alice', assigneeId: 'bob', estimatedHours: 2, deadline: deadline.toISOString() });
    let previews = [];
    alice.on('response', async (response) => {
      if (response.url().endsWith('/api/calendar') && response.request().method() === 'POST' && response.ok()) {
        previews.push(await response.json().catch(() => null));
      }
    });
    console.error('Opening Alice draft');
    await alice.goto(`${base}/?task=${draft.id}`);
    await alice.getByRole('button', { name: /^Alice(?: \d+)?$/ }).click();
    await alice.waitForFunction(() => document.body.innerText.includes('Placed: 2.0h of 2.0h'));
    assert.ok(previews.length);
    const first = previews.at(-1);
    const count = previews.length;
    console.error('Opening Bob proposal');
    await bob.goto(`${base}/?task=${booking.id}`);
    await bob.getByRole('button', { name: /^Bob(?: \d+)?$/ }).click();
    console.error('Bob signing');
    await bob.getByRole('button', { name: /Sign & Unlock Calendar/ }).click();
    await bob.waitForFunction(() => document.body.innerText.includes('UNLOCKED'));
    await alice.getByText(`${bookingTitle} (`, { exact: false }).first().waitFor();
    await alice.waitForFunction(() => document.body.innerText.includes('Placed: 2.0h of 2.0h'));
    assert.ok(previews.length > count, 'Second-tab calendar update must refetch preview');
    console.error('Alice refreshed');
    const refreshed = previews.at(-1);
    assert.notEqual(first.blocks[0].start, refreshed.blocks[0].start, 'Preview must move away from new booking');
    const db = await (await context.request.get(`${base}/api/state`)).json();
    for (const block of refreshed.blocks) {
      for (const event of db.calendarEvents.filter(e => e.memberId === 'bob')) {
        assert.ok(!(block.start < event.end && event.start < block.end), 'Refreshed preview overlaps a booking');
      }
    }
    const settledCount = previews.length;
    await alice.waitForTimeout(6500); // Two /api/state polls must not trigger unchanged preview requests.
    assert.equal(previews.length, settledCount);
    assert.equal(await alice.getByRole('button', { name: /^Alice(?: \d+)?$/ }).getAttribute('aria-pressed'), 'true');
    assert.equal(await bob.getByRole('button', { name: /^Bob(?: \d+)?$/ }).getAttribute('aria-pressed'), 'true');
    console.log(JSON.stringify({ result: 'PASS', scenario: 'Two tabs: Bob accepts a booking; Alice refetches and moves preview; identical polls stay quiet; personas remain independent', draftId: draft.id, bookingId: booking.id, proposalVersion: proposed.currentProposal.version, before: first, after: refreshed }, null, 2));
    if (process.env.PREVIEW_SCREENSHOT) await alice.screenshot({ path: process.env.PREVIEW_SCREENSHOT, fullPage: true });
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
