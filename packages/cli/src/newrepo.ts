// pve new: a repository for videos that has pve as a dependency. It holds no pve code.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { PVE, REPO } from 'pve/core/projects';
import { CliError } from './out';

const SOURCE = 'github:FuouM/probable-video-editor';

/** How a package.json names this pve: the entry of the repository that installed it, or the last commit of this checkout. */
function thisPve(): string {
  if (PVE !== REPO) return (JSON.parse(readFileSync(path.join(REPO, 'package.json'), 'utf8')) as { dependencies: Record<string, string> }).dependencies.pve!;
  const commit = Bun.spawnSync(['git', 'rev-parse', 'origin/main'], { cwd: PVE, stdout: 'pipe', stderr: 'ignore' }).stdout.toString().trim();
  return commit ? `${SOURCE}#${commit}` : SOURCE;
}

const AGENTS = `# Rules for agents

This repository holds videos made with pve (Probable Video Editor). pve is a dependency: its whole source is in \`node_modules/pve/\`.
Search tools leave \`node_modules\` out by default: name the folder, such as \`rg <text> node_modules/pve/packages/engine/src\`.

- Read first: \`node_modules/pve/skills/pve/SKILL.md\` (the workflow) and \`node_modules/pve/docs/ENGINE.md\` (the engine).
- Find an engine function: \`bun pve api "<job>"\`. It prints the import, the file and line, and a real use.
- The videos in \`node_modules/pve/projects/\` are examples. Read them, do not import them.
- Write only in \`projects/<id>/\`. Where the pve docs say \`bun run pve\`, use \`bun pve\`.
- Never edit \`node_modules/pve\` in place: the next install removes the edit. \`bun patch pve\`, edit, then \`bun patch --commit node_modules/pve\`
  keeps it as a small file in \`patches/\`.
- Update pve: set another commit in \`package.json\`, then \`bun install\`.
`;

/** Writes the files of a new repository into `dir` and returns them. */
export function newRepo(dir: string, pve = thisPve()): string[] {
  if (existsSync(dir) && readdirSync(dir).some((f) => f !== '.git')) throw new CliError({ rule: 'new', message: `${dir} is not empty`, fix: 'name a new folder' });
  const files: Record<string, string> = {
    'package.json': `${JSON.stringify({
      name: path.basename(dir).toLowerCase().replace(/[^a-z0-9-]+/g, '-'), private: true, type: 'module',
      scripts: { studio: 'pve studio', typecheck: 'tsc -p .', 'site:build': 'pve site build', 'site:preview': 'pve site preview' },
      dependencies: { pve },
      trustedDependencies: ['onnxruntime-node'],
    }, null, 2)}\n`,
    'tsconfig.json': `${JSON.stringify({ extends: './node_modules/pve/tsconfig.project.json', include: ['projects/*/video', 'site', 'tests'], exclude: ['projects/_*', 'node_modules'] }, null, 2)}\n`,
    '.gitignore': ['node_modules/', 'out/', '.scratch/', 'projects/_*/', 'projects/*/lyricsync/', ''].join('\n'),
    '.gitattributes': ['# read byte for byte: video/library.json keeps the SHA-256 of each asset', 'projects/*/video/assets/** -text', ''].join('\n'),
    'AGENTS.md': AGENTS,
  };
  mkdirSync(path.join(dir, 'projects'), { recursive: true });
  return Object.entries(files).map(([name, text]) => {
    const file = path.join(dir, name);
    writeFileSync(file, text);
    return file;
  });
}
