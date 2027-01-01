// The browsers that the commands launch. Chrome is the first one: the goldens, the approved frames and the reference benchmarks
// come from it. Firefox is the second one: the same page in the browser that many viewers of the web player use.
//   PVE_BROWSER: `chrome` (default) or `firefox` (the --browser option of a command sets it).
//   PVE_CHROME: the Chrome or Chromium executable. Unset or empty: Google Chrome where Playwright finds it (the `chrome` channel).
//   PVE_FIREFOX: the Firefox executable. Unset or empty: a portable Firefox in out/cache/firefox/, else the installed Firefox.
// Every launch site spreads chromeLaunch() or firefoxLaunch() into its Playwright launch options, so one setting selects the
// binary everywhere. Playwright drives a normal Firefox over WebDriver BiDi (the `moz-firefox` channel), not its own build.
import { accessSync, constants, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { REPO } from 'pve/core/projects';

export type BrowserKind = 'chrome' | 'firefox';

/** The browser of this process (`PVE_BROWSER`). Throws on another name. */
export function browserKind(env: Env = process.env): BrowserKind {
  const b = env.PVE_BROWSER || 'chrome';
  if (b === 'chrome' || b === 'firefox') return b;
  throw new Error(`PVE_BROWSER is "${b}": it takes chrome or firefox`);
}


/** The part of Playwright's launch options that selects the browser binary. */
export type ChromeLaunch = { channel: 'chrome' } | { executablePath: string };

type Env = Record<string, string | undefined>;

/** Playwright's Chromium. It loads at the first launch: it takes longer to load than all of the CLI, and most commands start no browser. */
export const loadChromium = async () => (await import('playwright-core')).chromium;
export const loadFirefox = async () => (await import('playwright-core')).firefox;

/** The portable Firefox of this checkout: unpack one here, and the commands find it. */
export const LOCAL_FIREFOX = path.join(REPO, 'out/cache/firefox', process.platform === 'win32' ? 'firefox.exe' : 'firefox');

/** True when a command can start Firefox: PVE_FIREFOX, the portable one or an installed one. */
export function hasFirefox(env: Env = process.env): boolean {
  if (env.PVE_FIREFOX || existsSync(LOCAL_FIREFOX)) return true;
  const places = process.platform === 'win32'
    ? [env.LOCALAPPDATA, env.PROGRAMFILES, env['PROGRAMFILES(X86)']].filter((d) => d !== undefined).map((d) => path.join(d, 'Mozilla Firefox/firefox.exe'))
    : process.platform === 'darwin' ? ['/Applications/Firefox.app/Contents/MacOS/firefox'] : ['/snap/bin/firefox'];
  return places.some((f) => existsSync(f));
}

/** The launch options that select the Firefox binary (see the head of this file). Throws when `PVE_FIREFOX` names no executable file. */
export function firefoxLaunch(env: Env = process.env, local = LOCAL_FIREFOX): { channel: 'moz-firefox'; executablePath?: string } {
  if (env.PVE_FIREFOX) return { channel: 'moz-firefox', executablePath: executableOf('PVE_FIREFOX', env.PVE_FIREFOX, 'Firefox', 'the installed Firefox') };
  return existsSync(local) ? { channel: 'moz-firefox', executablePath: local } : { channel: 'moz-firefox' };
}

/**
 * The preferences of every Firefox that a command starts: exact clocks, the real name of the GPU and its timer queries, sound that starts
 * without a click and stays silent, no throttle of a covered window. `gpuCanvas`: Canvas2D on the GPU, as a viewer has it. Without it the
 * canvas is the software canvas, as in the headless Chrome renders (browser.ts chromeArgs).
 */
export const firefoxPrefs = (gpuCanvas: boolean): Record<string, string | number | boolean> => ({
  'privacy.reduceTimerPrecision': false,
  'webgl.sanitize-unmasked-renderer': false,
  'webgl.enable-privileged-extensions': true,
  'webgl.disable-fail-if-major-performance-caveat': true,
  'media.volume_scale': '0.0',
  'media.autoplay.default': 0,
  'media.autoplay.blocking_policy': 0,
  'widget.windows.window_occlusion_tracking.enabled': false,
  'gfx.canvas.accelerated': gpuCanvas,
});

/**
 * The launch options that select the Chrome binary. With `PVE_CHROME` set and not empty: `executablePath` (made absolute
 * from the current folder). Else: `channel: 'chrome'`. Throws an error that names the path when `PVE_CHROME` names no
 * executable file, before Playwright tries to start it.
 */
export function chromeLaunch(env: Env = process.env): ChromeLaunch {
  const raw = env.PVE_CHROME;
  return raw ? { executablePath: executableOf('PVE_CHROME', raw, 'Chrome', 'the installed Google Chrome') } : { channel: 'chrome' };
}

/** The absolute path of the executable that the environment variable `name` holds in `raw`. Throws an error that names both when it is none. */
function executableOf(name: string, raw: string, what: string, other: string): string {
  const file = path.resolve(raw);
  let isFile: boolean;
  try {
    isFile = statSync(file).isFile();
  } catch (e) {
    throw new Error(`${name} is "${raw}", but ${file} does not exist (${errorCode(e)}). Set ${name} to the ${what} executable, or unset it to use ${other}`);
  }
  if (!isFile) throw new Error(`${name} is "${raw}", but ${file} is not a file. Set ${name} to the ${what} executable, not to its folder`);
  if (process.platform !== 'win32') {
    try {
      accessSync(file, constants.X_OK);
    } catch (e) {
      throw new Error(`${name} is "${raw}", but ${file} is not executable (${errorCode(e)}). Give it the execute permission, or set ${name} to another file`);
    }
  }
  return file;
}

/** The selected binary as text: `chrome` (the channel) or the path. Part of the identity of the render server. */
export function chromeId(env: Env = process.env): string {
  const o = chromeLaunch(env);
  return 'executablePath' in o ? o.executablePath : o.channel;
}

function errorCode(e: unknown): string {
  return e instanceof Error && 'code' in e && typeof e.code === 'string' ? e.code : String(e);
}

/**
 * A short part of a failed launch's message for a diagnostic: its first line, then the stderr lines of the browser
 * (`[pid=…][err] …` in the browser log that Playwright appends) and its exit line. Leaves out the launch command and the
 * call log. At most `max` lines, each at most 200 characters, joined with ` | `.
 */
export function launchExcerpt(message: string, max = 4): string {
  const text = message.replace(/\u001b\[[0-9;]*m/g, '').split(/\nCall log:/)[0]!;
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const picked: string[] = [lines[0] ?? ''];
  for (const l of lines.slice(1)) {
    const err = /^\[pid=\d+\]\[err\]\s*(.*)$/.exec(l)?.[1];
    const exit = /^\[pid=\d+\]\s*<(process did exit[^>]*)>/.exec(l)?.[1];
    const keep = err ?? exit;
    if (keep && !picked.includes(keep)) picked.push(keep);
  }
  return picked.slice(0, max).map((l) => (l.length > 200 ? `${l.slice(0, 197)}...` : l)).join(' | ');
}
