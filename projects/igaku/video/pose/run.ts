// The Teto <-> SMPL-X pose pipeline through Pose-Bridge, in run order. Outputs go to projects/igaku/out/pose/.
//
//   bun projects/igaku/video/pose/run.ts [step ...]      (no step: all steps)
//
// Steps: export fit project report import sample complete import-samples hand-export hands hand-import.
// Environment:
//   POSEBRIDGE         the Pose-Bridge repository (default ../Pose-Bridge next to this repository)
//   POSEBRIDGE_PYTHON  the python command (default: conda run --no-capture-output -n chanenv python)
import { $ } from 'bun';
import { join, resolve } from 'node:path';

const HERE = import.meta.dir;
const ROOT = resolve(HERE, '../../../..');
const OUT = resolve(HERE, '../../out/pose');
const BRIDGE = resolve(ROOT, process.env.POSEBRIDGE ?? '../Pose-Bridge');
const PY = (process.env.POSEBRIDGE_PYTHON ?? 'conda run --no-capture-output -n chanenv python').split(' ');
const MAP = join(HERE, 'teto.map.json');
const o = (f: string) => join(OUT, f);

const bun = (script: string, ...args: string[]) => $`bun ${join(HERE, script)} ${args}`;
const bridge = (...args: string[]) => $`${PY} -m posebridge ${args}`.env({ ...process.env, PYTHONPATH: BRIDGE });

const STEPS: Record<string, () => Promise<unknown>> = {
  export: () => bun('export.ts', o('frames.json')),
  fit: () => bridge('fit', '--map', MAP, '--frames', o('frames.json'), '--out', o('fit.json')),
  project: () => bridge('project', '--map', MAP, '--frames', o('frames.json'), '--fit', o('fit.json'), '--out', o('proj.json')),
  report: () => bridge('report', '--fit', o('fit.json'), '--proj', o('proj.json'), '--map', MAP, '--bin', 'u',
    '--title', 'Teto poses vs the DPoser-X body prior', '--out', o('body_table.md')),
  import: () => bun('import.ts', o('fit.json'), o('proj.json')),
  sample: () => bridge('sample', '--map', MAP, '--n', '6', '--seed', '11', '--out', o('samples.json')),
  // Teto's run at u = 0.125 and 0.625: her legs kept and the upper body filled, then her upper body kept and the legs
  complete: async () => {
    const keys = 'run@0.1250,run@0.6250';
    await bridge('complete', '--map', MAP, '--fit', o('fit.json'), '--keys', keys, '--fill', 'upper', '--tag', 'legs', '--out', o('comp_legs.json'));
    await bridge('complete', '--map', MAP, '--fit', o('fit.json'), '--keys', keys, '--fill', 'legs', '--tag', 'arms', '--out', o('comp_arms.json'));
  },
  'import-samples': () => bun('import.ts', o('samples.json'), o('comp_legs.json'), o('comp_arms.json')),
  'hand-export': () => bun('hand_export.ts', o('hands_in.json')),
  hands: () => bridge('hands', '--hands', o('hands_in.json'), '--out', o('hands.json')),
  'hand-import': () => bun('hand_import.ts', o('hands.json')),
};

const want = process.argv.slice(2);
for (const s of want) if (!(s in STEPS)) throw new Error(`unknown step ${s} (${Object.keys(STEPS).join(' ')})`);
for (const [name, run] of Object.entries(STEPS)) {
  if (want.length && !want.includes(name)) continue;
  console.log(`== ${name}`);
  await run();
}
