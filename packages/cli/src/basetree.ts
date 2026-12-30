// The code of an earlier commit, ready to run (`pve still --base`, `pve perf --base`). The files come from `git archive` into
// out/cache/base/<commit>-<project>/, so the work tree, the index and the list of worktrees of git stay as they are. The local inputs that
// git ignores (the song, the assets) are hard links to the files of this checkout. The folder stays for the next run: its Chrome
// profiles keep the compiled shaders. The newest KEEP folders stay.
import { copyFileSync, existsSync, linkSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, statSync, unlinkSync, utimesSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { browserSlot, ROOT, tryLock, waitLock } from './browser';
import { browserKind } from './chrome';
import { CliError } from './out';

const BASES = path.join(ROOT, 'out/cache/base');
const KEEP = 2;
const READY = '.pve-ready';

function run(cmd: string[], cwd: string, what: string): Buffer {
  const r = Bun.spawnSync(cmd, { cwd, stdout: 'pipe', stderr: 'pipe' });
  if (r.exitCode !== 0) throw new CliError({ rule: 'base', message: `${what} failed (exit ${r.exitCode}): ${(r.stderr.toString() || r.stdout.toString()).trim().slice(0, 600)}` });
  return r.stdout;
}

/** Deletes a folder that can hold links to folders outside it (node_modules): the links go first, so nothing behind a link is touched. */
export function removeTree(root: string): void {
  const unlink = (dir: string) => {
    for (const n of readdirSync(dir)) {
      const p = path.join(dir, n), s = lstatSync(p);
      if (s.isSymbolicLink()) { try { rmdirSync(p); } catch { unlinkSync(p); } }
      else if (s.isDirectory()) unlink(p);
    }
  };
  unlink(root);
  rmSync(root, { recursive: true, force: true });
}

/** The folder with the code of `ref` and the project `id`, made when it is not there (`fresh`: its browser profile has no compiled shaders yet). */
export async function baseTree(ref: string, id: string): Promise<{ dir: string; commit: string; fresh: boolean }> {
  const r = Bun.spawnSync(['git', 'rev-parse', '--verify', '--quiet', `${ref}^{commit}`], { cwd: ROOT, stdout: 'pipe', stderr: 'ignore' });
  const commit = r.stdout.toString().trim();
  if (r.exitCode !== 0 || !commit) throw new CliError({ rule: 'base', message: `no commit '${ref}'`, fix: 'give a commit, a branch or a tag (HEAD: the last commit, without the changes of the work tree)' });
  const dir = path.join(BASES, `${commit.slice(0, 12)}-${id}`);
  mkdirSync(BASES, { recursive: true });
  const release = await waitLock(dir);
  const fresh = !existsSync(path.join(dir, READY));
  try {
    if (fresh) {
      if (existsSync(dir)) removeTree(dir); // (a run that was killed half way)
      mkdirSync(dir);
      const top = run(['git', 'ls-tree', '--name-only', '--full-tree', commit], ROOT, 'git ls-tree').toString().split('\n');
      const files = top.filter((f) => /^(package\.json|bun\.lock|bunfig\.toml|\.npmrc|tsconfig.*\.json|packages|app|patches)$/.test(f));
      run(['git', 'archive', '--output', path.join(dir, 'code.tar'), commit, '--', ...files, `projects/${id}`, ':(exclude,glob)**/*.test.ts'], ROOT, 'git archive'); // (`bun test` finds test files in out/ too)
      run(['tar', '-xf', 'code.tar'], dir, 'tar');
      rmSync(path.join(dir, 'code.tar'));
      const local = run(['git', 'ls-files', '-z', '--others', '--ignored', '--exclude-standard', '--', `projects/${id}`], ROOT, 'git ls-files').toString().split('\0');
      for (const f of local) {
        if (!f || f.startsWith(`projects/${id}/out/`) || f.startsWith(`projects/${id}/site/`)) continue;
        const to = path.join(dir, f);
        if (existsSync(to)) continue;
        mkdirSync(path.dirname(to), { recursive: true });
        try { linkSync(path.join(ROOT, f), to); } catch { copyFileSync(path.join(ROOT, f), to); }
      }
      run([process.execPath, 'install', '--frozen-lockfile'], dir, 'bun install of the base');
      writeFileSync(path.join(dir, READY), commit);
    }
    utimesSync(path.join(dir, READY), new Date(), new Date());
  } finally {
    release();
  }
  prune(dir);
  // (older code does not know PVE_BROWSER and would run in Chrome: two browsers, not two versions of the code)
  if (browserKind() === 'firefox' && !readFileSync(path.join(dir, 'packages/cli/src/chrome.ts'), 'utf8').includes('PVE_BROWSER'))
    throw new CliError({ rule: 'base', message: `the pve of ${commit.slice(0, 7)} runs in Chrome only`, fix: 'compare in Chrome, or take a later commit' });
  return { dir, commit: commit.slice(0, 7), fresh };
}

/** Removes the folders over KEEP, the longest unused first. A folder that another command makes now stays. */
function prune(mine: string): void {
  const used = (d: string) => { try { return statSync(path.join(d, READY)).mtimeMs; } catch { return 0; } };
  const all = readdirSync(BASES).filter((n) => !n.endsWith('.lock')).map((n) => path.join(BASES, n)).sort((a, b) => used(b) - used(a));
  for (const d of all.slice(KEEP)) {
    if (d === mine) continue;
    const release = tryLock(d);
    if (typeof release !== 'function') continue;
    try { removeTree(d); } catch (e) { console.error(`pve: ${path.basename(d)} stays (${e instanceof Error ? e.message : e})`); } finally { release(); }
  }
}

/** Runs a pve command of the base with its own code, and returns its output. */
export async function runBase(dir: string, args: string[]): Promise<string> {
  const leave = await browserSlot();
  try {
    const env = { ...process.env, PVE_NO_SERVE: '1' } as Record<string, string | undefined>;
    for (const k of ['PVE_PROJECT', 'PVE_QUIET', 'PVE_BROWSERS', 'PVE_BUSY']) delete env[k];
    const p = Bun.spawn([process.execPath, 'packages/cli/src/main.ts', ...args], { cwd: dir, stdout: 'pipe', stderr: 'pipe', env });
    const [out, err, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited]);
    if (code !== 0) throw new CliError({ rule: 'base', message: `pve ${args[0]} of the base ${path.basename(dir)} failed (exit ${code}):\n${(err + out).trim().slice(-1500)}`, fix: 'the base runs with its own code: take a commit where this command works' });
    return out;
  } finally {
    leave();
  }
}
