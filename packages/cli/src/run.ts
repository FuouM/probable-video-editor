// `pve run <script.ts>`: a script that asks a question about a project (a value, a count, the dots of a part). The script can stand in
// .scratch/, so `pve check`, `pve dupes` and `pve kit` never see it. Its bare imports resolve from the project scenes.
//
//   import type { ScriptContext } from '@pve/cli/run';
//   export default async ({ film, at }: ScriptContext) => { const [p] = await film([at('@hook1')]); console.log(p!.w); };
import { nothing } from './dots-dom';
import path from 'node:path';
import { plugin } from 'bun';
import { DotFilm, type Picture } from './dots';
import { CliError, EXIT } from './out';
import { timeOf, type Project } from './project';

void nothing; // (loads the stand-in for the page of a browser before a scene loads)

export interface ScriptContext {
  project: Project;
  /** The picture of a video of dots at each time (s). */
  film(times: readonly number[]): Promise<Picture[]>;
  /** The same for a long run of times: each picture goes to `got` and is not kept. */
  roll(times: readonly number[], got: (p: Picture, t: number) => void): Promise<void>;
  /** The time in seconds of an expression (`@marker`, `bar:12+2b`, `f433`, `99.5`). */
  at(expression: string): number;
  /** The arguments after the script on the command line. */
  args: string[];
}

/** Runs the default export of `file`. A number that it returns is the exit code. */
export async function runScript(file: string, project: Project, args: string[]): Promise<number> {
  const from = path.join(project.dir, 'video/scenes');
  plugin({
    name: 'pve run',
    setup(build) {
      build.onResolve({ filter: /^(@pve\/|three($|\/)|lyricsync\/)/ }, (o) => {
        if (o.path === '@pve/cli/run') return { path: import.meta.path };
        try { return { path: Bun.resolveSync(o.path, o.importer ? path.dirname(o.importer) : from) }; } catch { return { path: Bun.resolveSync(o.path, from) }; }
      });
    },
  });
  const mod = (await import(file)) as { default?: unknown };
  if (typeof mod.default !== 'function') throw new CliError({ rule: 'run', message: `${path.basename(file)} has no function as default export`, fix: 'export default async ({ project, film, roll, at, args }) => { ... }' });
  const dots = await DotFilm.open(project);
  const ctx: ScriptContext = { project, film: (times) => dots.film(times), roll: (times, got) => dots.roll(times, got), at: (e) => timeOf(project, e), args };
  const code: unknown = await (mod.default as (c: ScriptContext) => unknown)(ctx);
  return typeof code === 'number' ? code : EXIT.ok;
}
