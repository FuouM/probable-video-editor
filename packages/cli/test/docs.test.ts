import { afterEach, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { BUDGETS, budgetFindings } from '../src/docs';

let root = '';
afterEach(() => rmSync(root, { recursive: true, force: true }));

function repo(files: Record<string, string>): string {
  root = mkdtempSync(path.join(tmpdir(), 'pve-docs-'));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    writeFileSync(path.join(root, name), text);
  }
  return root;
}

test('a file at its word budget passes, one word more fails', () => {
  const r = repo({ [BUDGETS]: '{ "A.md": 3, "B.md": 3 }', 'A.md': 'one  two\r\nthree\n', 'B.md': 'one two three four' });
  const found = budgetFindings(r);
  expect(found.map((f) => [f.file, f.rule])).toEqual([['B.md', 'budget']]);
  expect(found[0]!.text).toContain('4 words, the budget is 3');
  expect(budgetFindings(r, [path.join(r, 'A.md')])).toEqual([]);
});

test('a budget of a file that is gone fails', () => {
  expect(budgetFindings(repo({ [BUDGETS]: '{ "gone.md": 3 }' })).map((f) => f.file)).toEqual(['gone.md']);
});

test('a repository without budgets (pve new) has no findings', () => {
  expect(budgetFindings(repo({ 'AGENTS.md': 'many words here' }))).toEqual([]);
});
