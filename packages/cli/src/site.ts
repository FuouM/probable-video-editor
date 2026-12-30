// After a push: the wait for the workflow runs of a commit (`pve publish --wait`), and the check that a video plays on the web player
// (`pve site check`), live or on a local `site:preview`, in Chrome and in Firefox.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import type { BrowserContext } from 'playwright-core';
import { browserSlot, chromeArgs, deadline, ROOT } from './browser';
import { chromeLaunch, firefoxLaunch, firefoxPrefs, loadChromium, loadFirefox, type BrowserKind } from './chrome';
import { CliError } from './out';

export const SITE_URL = 'https://fuoum.github.io/probable-video-editor/';

interface GhRun { databaseId: number; name: string; status: string; conclusion: string; url: string }

/** Waits until every workflow run of the commit `sha` ends. Throws when one fails, or when none starts within two minutes. */
export async function waitRuns(sha: string, log: (line: string) => void, limitMin = 30): Promise<void> {
  const t0 = Date.now();
  let told = '';
  for (;; await Bun.sleep(5000)) {
    const r = Bun.spawnSync(['gh', 'run', 'list', '--commit', sha, '--json', 'databaseId,name,status,conclusion,url'], { cwd: ROOT, stdout: 'pipe', stderr: 'pipe' });
    if (r.exitCode !== 0) throw new CliError({ rule: 'publish', message: `gh run list failed: ${r.stderr.toString().trim()}` });
    const runs = JSON.parse(r.stdout.toString()) as GhRun[], min = (Date.now() - t0) / 60_000;
    const line = runs.map((x) => `${x.name} ${x.status === 'completed' ? x.conclusion : x.status}`).join(', ');
    if (line !== told) { log(`runs of ${sha.slice(0, 7)}: ${line || 'none yet'}`); told = line; }
    const bad = runs.filter((x) => x.status === 'completed' && !['success', 'skipped', 'neutral'].includes(x.conclusion));
    if (bad.length) throw new CliError({ rule: 'publish', message: `${bad.map((x) => `${x.name} (${x.conclusion}) ${x.url}`).join('; ')}`, fix: `gh run view ${bad[0]!.databaseId} --log-failed` });
    if (runs.length && runs.every((x) => x.status === 'completed')) return;
    if (!runs.length && min > 2) throw new CliError({ rule: 'publish', message: `no workflow run for ${sha.slice(0, 7)} after 2 minutes`, fix: 'gh run list shows the runs' });
    if (min > limitMin) throw new CliError({ rule: 'publish', message: `the runs did not end within ${limitMin} minutes: ${line}` });
  }
}

export interface SiteReport { browser: string; ok: boolean; faults: string[]; clock: [string, string]; shot: string }

/** Opens the player of project `id`, plays from `at` seconds and reads the clock twice. A fault: a page error, a failed request, a clock that stands. */
export async function checkSite(id: string, o: { url: string; at: number; kind: BrowserKind; seconds: number }): Promise<SiteReport> {
  const leave = await browserSlot();
  try {
    const firefox = o.kind === 'firefox', view = { viewport: { width: 1280, height: 800 } };
    const open = async () => {
      if (firefox) return (await loadFirefox()).launch({ ...firefoxLaunch(), headless: true, firefoxUserPrefs: firefoxPrefs(true) });
      const chromium = await loadChromium();
      return chromium.launch({ ...chromeLaunch(), headless: true, args: [...chromeArgs().filter((x) => x !== '--disable-accelerated-2d-canvas'), '--autoplay-policy=no-user-gesture-required'] });
    };
    const browser = await open();
    try {
      const ctx: BrowserContext = await browser.newContext(view), page = await ctx.newPage(), faults: string[] = [];
      page.on('pageerror', (e) => faults.push(`page error: ${e.message.split('\n')[0]}`));
      page.on('console', (m) => { if (m.type() === 'error') faults.push(`console: ${m.text().slice(0, 200)}`); });
      // (a request that the page stops itself, such as a range of the MP3 after a seek, is no fault)
      page.on('requestfailed', (r) => { const why = r.failure()?.errorText ?? ''; if (!/ERR_ABORTED|NS_BINDING_ABORTED|NS_ERROR_ABORT/.test(why)) faults.push(`request: ${why} ${r.url()}`); });
      page.on('response', (r) => { if (r.status() >= 400) faults.push(`HTTP ${r.status()} ${r.url()}`); });
      const url = new URL(o.url);
      url.searchParams.set('project', id);
      if (o.at) url.searchParams.set('t', String(o.at));
      await page.goto(url.href, { timeout: 60_000 });
      const read = () => page.evaluate(() => document.getElementById('time-now')?.textContent?.trim() ?? '');
      // (the Play button of the loading screen is off until the video is ready)
      await page.waitForFunction(() => document.querySelector<HTMLButtonElement>('#splash-play')?.disabled === false, null, { timeout: 180_000 });
      await page.click('#splash-play');
      await page.waitForTimeout(1500);
      const first = await read();
      await page.waitForTimeout(o.seconds * 1000);
      const second = await read();
      if (first === second) faults.push(`the clock stands at ${first || '(no clock)'} after Play`);
      const shot = path.join(ROOT, 'out/site-check', `${id}-${o.kind}.png`);
      mkdirSync(path.dirname(shot), { recursive: true });
      await page.screenshot({ path: shot });
      return { browser: `${o.kind} ${browser.version()}`, ok: !faults.length, faults: [...new Set(faults)], clock: [first, second], shot };
    } finally {
      await deadline(browser.close(), 10_000, 'closing the browser').catch(() => {});
    }
  } finally {
    leave();
  }
}
