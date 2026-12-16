// Reusable browser check using the globally installed Playwright; no project dependency.
// Run against a disposable local demo: npm run start -- --port 3091
const { chromium } = require(process.env.PREVIEW_PLAYWRIGHT_MODULE || require('node:path').join(
  require('node:child_process').execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'playwright'));
const assert = require('node:assert/strict');
const base = process.env.PREVIEW_TEST_URL || 'http://localhost:3091';
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname)) throw new Error('Use a disposable local demo');

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PREVIEW_CHROMIUM_EXECUTABLE });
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
    let previews = [];
    alice.on('response', async (response) => {
      if (response.url().endsWith('/api/calendar') && response.request().method() === 'POST' && response.ok()) {
        previews.push(await response.json().catch(() => null));
      }
    });
    const waitForPreviews = async count => {
      for (let attempt = 0; attempt < 100 && previews.length < count; attempt++) await alice.waitForTimeout(25);
      assert.ok(previews.length >= count, 'Expected preview response observer to finish');
    };
    console.error('Opening Alice draft');
    await alice.goto(`${base}/?task=${draft.id}`);
    await alice.getByRole('button', { name: /^Alice(?: \d+)?$/ }).click();
    await alice.waitForFunction(() => document.body.innerText.includes('Placed: 2.0h of 2.0h'));
    await waitForPreviews(1);
    const first = previews.at(-1);
    // The preview moves as soon as the other task is proposed, and stays clear of it once booked.
    const { task: proposed } = await post(`/api/tasks/${booking.id}/propose`, { actorId: 'alice', assigneeId: 'bob', estimatedHours: 2, deadline: deadline.toISOString() });
    await waitForPreviews(2);
    const moved = previews.at(-1);
    assert.notEqual(first.blocks[0].start, moved.blocks[0].start, 'Preview must move away from the proposed slots');
    await alice.waitForFunction(() => document.body.innerText.includes('Placed: 2.0h of 2.0h'));
    const count = previews.length;
    console.error('Opening Bob proposal');
    await bob.goto(`${base}/?task=${booking.id}`);
    await bob.getByRole('button', { name: /^Bob(?: \d+)?$/ }).click();
    console.error('Bob signing');
    await bob.getByRole('button', { name: /Sign & Unlock Calendar/ }).click();
    await bob.waitForFunction(() => document.body.innerText.includes('UNLOCKED'));
    await alice.getByText(`${bookingTitle} (`, { exact: false }).first().waitFor();
    await alice.waitForFunction(() => document.body.innerText.includes('Placed: 2.0h of 2.0h'));
    await waitForPreviews(count + 1);
    console.error('Alice refreshed');
    const refreshed = previews.at(-1);
    assert.notEqual(first.blocks[0].start, refreshed.blocks[0].start, 'Preview must stay away from new booking');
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
    // Real component regression: hold both replacement responses in A -> B -> A.
    const held = [];
    await alice.route('**/api/calendar', async route => {
      if (route.request().method() !== 'POST') return route.continue();
      await new Promise(done => held.push({ route, done }));
    });
    const waitForHeld = async count => {
      for (let attempt = 0; attempt < 100 && held.length < count; attempt++) await alice.waitForTimeout(25);
      assert.equal(held.length, count, 'Expected a new preview request');
    };
    const estimate = alice.getByLabel('Estimated Hours', { exact: true });
    await estimate.fill('3');
    await waitForHeld(1);
    await estimate.fill('2');
    await waitForHeld(2);
    assert.ok((await alice.locator('article').innerText()).includes('Recalculating placement'));
    assert.equal(await alice.getByText(/^Placed:/).count(), 0, 'Old A must not return while new A is pending');
    assert.equal(await alice.locator('[title^="Proposed slot:"]').count(), 0);
    const current = await context.request.post(`${base}/api/calendar`, { data: {
      memberId: 'bob', estimatedHours: 2, deadline: deadline.toISOString(), excludeTaskId: draft.id,
    }});
    assert.ok(current.ok());
    const currentBody = await current.text();
    await held[1].route.fulfill({ status: 200, contentType: 'application/json', body: currentBody });
    held[1].done();
    await alice.getByText('Placed: 2.0h of 2.0h', { exact: false }).waitFor();
    await held[0].route.fulfill({ status: 200, contentType: 'application/json', body: currentBody }).catch(() => {});
    held[0].done();
    await alice.unroute('**/api/calendar');
    console.error('PASS: A -> B -> A stays pending until the latest response');
    if (process.env.PREVIEW_RECOVERY === '1') {
      let failure = null;
      await alice.route('**/api/calendar', async route => {
        if (route.request().method() !== 'POST' || !failure) return route.continue();
        if (failure === 'network') return route.abort('failed');
        if (failure === 'object') return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: { message: 'outage' } }) });
        if (failure === 'empty') return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: '' }) });
        if (failure === 'mismatch') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ blocks: [], scheduledHours: 2, unscheduledHours: 0 }) });
        if (failure === 'invalid') return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
        if (failure === 'html') return route.fulfill({ status: 502, contentType: 'text/html', body: '<h1>Unavailable</h1>' });
        return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Temporary calendar outage' }) });
      });
      let hours = 3;
      for (const mode of ['http', 'html', 'invalid', 'network', 'object', 'empty', 'mismatch']) {
        failure = mode;
        await alice.getByLabel('Estimated Hours', { exact: true }).fill(String(hours));
        await alice.getByText('Calendar preview unavailable', { exact: true }).waitFor();
        assert.equal(await alice.getByText(/^Placed:/).count(), 0, `${mode}: stale success must be hidden`);
        assert.equal(await alice.locator('[title^="Proposed slot:"]').count(), 0, `${mode}: stale blocks must be hidden`);
        failure = null;
        await alice.getByRole('button', { name: 'Retry calendar preview', exact: true }).click();
        await alice.getByText(`Placed: ${hours.toFixed(1)}h of ${hours.toFixed(1)}h`, { exact: false }).waitFor();
        assert.equal(await alice.getByText('Calendar preview unavailable', { exact: true }).count(), 0);
        hours++;
      }
      assert.equal(await alice.getByText(/Free slots do not mean available work capacity/).count(), 1);
      assert.equal(await alice.getByText(/fits cleanly/).count(), 0);
      await alice.getByLabel('Estimated Hours', { exact: true }).fill('');
      await alice.getByText('Enter a valid deadline and positive estimated hours to preview placement.').waitFor();
      assert.equal(await alice.getByRole('button', { name: 'Retry calendar preview', exact: true }).count(), 0);
      assert.equal(await alice.locator('[title^="Proposed slot:"]').count(), 0);
      console.error('PASS: HTTP JSON / non-JSON / malformed success / network failure; retry recovery; invalid input; capacity wording');
    }
    console.log(JSON.stringify({ result: 'PASS', requestIdentity: 'PASS: held A -> B -> A', recoveryCases: process.env.PREVIEW_RECOVERY === '1' ? ['http', 'html', 'invalid', 'network', 'object', 'empty', 'mismatch'] : [], scenario: 'Two tabs: Bob accepts a booking; Alice refetches and moves preview; identical polls stay quiet; personas remain independent', draftId: draft.id, bookingId: booking.id, proposalVersion: proposed.currentProposal.version, before: first, after: refreshed }, null, 2));
    if (process.env.PREVIEW_SCREENSHOT) await alice.screenshot({ path: process.env.PREVIEW_SCREENSHOT, fullPage: true });
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
