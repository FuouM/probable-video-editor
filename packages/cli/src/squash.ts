// The commit that a public branch gets (`pve publish`): the tree of HEAD on top of origin/<base>. The working branch and its history are
// never pushed: a pushed branch or a pull request shows every commit, and GitHub keeps a pull request for good. Before a push the added
// lines are checked for machine paths and for the words of a local list.
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './browser';
import { changedPaths } from './commit';
import { MACHINE_PATH } from './docs';
import { CliError } from './out';

/** The local list of words that must not reach a public file: one word or phrase on a line, `#` starts a comment. Git ignores the file. */
export const PRIVATE_WORDS = '.pveprivate';

/** Runs a command in the repository and returns its output. A failure is a CliError that names `what`. */
export function run(cmd: string[], what: string): string {
  const r = Bun.spawnSync(cmd, { cwd: ROOT, stdout: 'pipe', stderr: 'pipe' });
  if (r.exitCode !== 0) throw new CliError({ rule: 'publish', message: `${what} failed (exit ${r.exitCode}): ${(r.stderr.toString() || r.stdout.toString()).trim()}` });
  return r.stdout.toString().trim();
}

/** The added lines of a unified diff that hold a machine path or one of `words` (any case), as `file: "hit" in line`. */
export function privateLines(diff: string, words: string[]): string[] {
  const low = words.map((w) => w.toLowerCase()), out: string[] = [];
  let file = '';
  for (const line of diff.split('\n')) {
    if (line.startsWith('+++ ')) { file = line.slice(4).replace(/^b\//, '').trim(); continue; }
    if (!line.startsWith('+')) continue;
    const text = line.slice(1), hit = low.find((w) => text.toLowerCase().includes(w)) ?? MACHINE_PATH.exec(text)?.[0];
    if (hit) out.push(`${file}: "${hit}" in ${text.trim().slice(0, 140)}`);
  }
  return out;
}

export interface SquashOptions {
  /** The branch of the parent. */
  base: string;
  /** The branch to push to. The base itself is a direct push. */
  branch: string;
  message: string;
  /** Keep the commits of the working branch apart: one commit for each, with its own message (`message` is not used). */
  each: boolean;
  push: boolean;
  /** Push over an existing `branch`. */
  force: boolean;
  /** Go on although the private word check found lines (a person looked at them). */
  allowPrivate: boolean;
  log: (line: string) => void;
}

/** `git commit-tree` with the message in a file: a message in an argument loses its quotes and newlines in a Windows shell. */
function commitTree(tree: string, parent: string, message: string): string {
  const dir = path.join(ROOT, '.scratch');
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `publish_${process.pid}.tmp`);
  writeFileSync(file, `${message.trimEnd()}\n`, 'utf8');
  try { return run(['git', 'commit-tree', tree, '-p', parent, '-F', file], 'git commit-tree'); } finally { unlinkSync(file); }
}

/** Makes the commit (or with `each` the commits), checks the added lines, and pushes with `push`. Returns the last commit. */
export function squash(o: SquashOptions): string {
  const dirty = changedPaths(ROOT, ['.']);
  if (dirty.length) o.log(`note: ${dirty.length} changed file(s) are not in HEAD and not in the commit: ${dirty.slice(0, 8).join(', ')}${dirty.length > 8 ? ' ...' : ''}`);
  run(['git', 'fetch', 'origin', o.base], `git fetch origin ${o.base}`);
  const parent = run(['git', 'rev-parse', `origin/${o.base}`], 'git rev-parse');
  // the commits after the last one that has the files of origin/<base>, newest first (null: no commit has them)
  const goal = run(['git', 'rev-parse', `${parent}^{tree}`], 'git rev-parse');
  const chain = run(['git', 'log', '--first-parent', '--format=%H %T', '-n', '300', 'HEAD'], 'git log').split('\n').map((l) => l.split(' ') as [string, string]);
  const at = chain.findIndex(([, tree]) => tree === goal), after = at < 0 ? null : chain.slice(0, at);
  let commit = parent;
  if (o.each) {
    if (!after) throw new CliError({ rule: 'publish', message: `no commit of this branch has the files of origin/${o.base}`, fix: `merge origin/${o.base} first, or publish without --each` });
    for (const [sha, tree] of [...after].reverse()) commit = commitTree(tree, commit, run(['git', 'log', '-1', '--format=%B', sha], 'git log'));
  } else {
    // a base that moved on would lose its new commits: the tree of HEAD does not have them
    const inside = after || Bun.spawnSync(['git', 'merge-base', '--is-ancestor', parent, 'HEAD'], { cwd: ROOT }).exitCode === 0;
    if (!inside) o.log(`WARNING: origin/${o.base} is not in this branch: the commit takes back what only origin/${o.base} has. Merge it first`);
    commit = commitTree(chain[0]![1], parent, o.message);
  }
  const files = run(['git', 'diff', '--name-only', parent, commit], 'git diff').split('\n').filter(Boolean);
  if (!files.length) throw new CliError({ rule: 'publish', message: `HEAD has the same files as origin/${o.base}: nothing to publish` });
  o.log(`commit ${commit.slice(0, 7)} on origin/${o.base}: ${run(['git', 'rev-list', '--count', `${parent}..${commit}`], 'git rev-list')} commit(s), ${files.length} file(s) change`);

  const list = path.join(ROOT, PRIVATE_WORDS);
  const words = existsSync(list) ? readFileSync(list, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#')) : [];
  const messages = run(['git', 'log', '--format=%B', `${parent}..${commit}`], 'git log').split('\n').map((l) => `+${l}`).join('\n');
  const found = privateLines(`${run(['git', 'diff', '--unified=0', parent, commit], 'git diff')}\n+++ commit message\n${messages}`, words);
  for (const f of found.slice(0, 20)) o.log(`private?  ${f}`);
  if (found.length && !o.allowPrivate) throw new CliError({ rule: 'publish', message: `${found.length} added line(s) hold a machine path or a word of ${PRIVATE_WORDS}`, fix: 'change them, or pass --allow-private when they are fine' });
  o.log(`private word check: ${found.length ? `${found.length} line(s) allowed` : 'ok'} (machine paths${words.length ? `, ${words.length} words of ${PRIVATE_WORDS}` : ''})`);

  if (!o.push) {
    o.log(`not pushed (--push pushes it to ${o.branch})`);
    return commit;
  }
  run(['git', 'push', ...(o.force ? ['--force'] : []), 'origin', `${commit}:refs/heads/${o.branch}`], `git push origin ${o.branch}`);
  o.log(`pushed ${commit.slice(0, 7)} to origin/${o.branch}`);
  return commit;
}

/** Opens the pull request of `branch` and prints its URL. */
export function openPr(o: { base: string; branch: string; title: string; body: string; log: (line: string) => void }): string {
  const url = run(['gh', 'pr', 'create', '--base', o.base, '--head', o.branch, '--title', o.title, '--body', o.body], 'gh pr create');
  o.log(`pull request: ${url}`);
  return url;
}
