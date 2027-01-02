// pve help <words>: finds a command or an option by its job ("crop an image", "compare two stills"), so an agent does not
// have to know the name that pve gives it. Ranked, with synonyms: one word that no text has does not hide the rest.
import { related, words } from './api';

export interface CommandText { name: string; brief: string; args: string; summary: string; options: { name: string; desc: string }[] }
export interface CommandHit {
  name: string;
  brief: string;
  /** The options that answer the query best, at most two. */
  options: { name: string; desc: string }[];
  score: number;
  /** The words of the query that neither the command nor its options match. */
  missing: string[];
}

/** Words for the same job in the CLI. The groups of `pve api` are about scene code, where a word can mean another thing. */
const SYNONYMS = related([
  'compare diff difference versus change',
  'sheet grid montage collage contact tile side stitch combine',
  'crop zoom region part area closeup detail magnify',
  'screenshot still picture image png photo frame snapshot',
  'typecheck tsc typescript type',
  'test check verify lint validate gate',
  'commit git stage',
  'push publish pr pull deploy release',
  'wait poll sleep block until',
  'background job async detach',
  'lyric word syllable sung line',
  'when time locate position',
  'speed slow fast performance perf fps profile cost',
  'extract frame',
  'subtitle caption srt ass',
  'loop seam wrap',
  'delete clean remove old',
  'nan inf black dot block',
  'browser chrome firefox page',
  'export render mp4 encode',
  'script snippet run',
  'flicker blink pop jump flash',
]);

/** The commands that fit the query, best first. */
export function searchCommands(query: string, commands: CommandText[], max = 5): CommandHit[] {
  const asked = [...new Set(words(query))];
  if (!asked.length) return [];
  const docs = commands.map((c) => {
    const summary = words(c.summary);
    return {
      c,
      // a long summary names many things: its words count less
      fields: [[new Set(words(c.name)), 3], [new Set(words(c.brief)), 2], [new Set(words(c.args)), 0.6], [new Set(summary), 1.6 / (1 + summary.length / 60)]] as [Set<string>, number][],
      options: c.options.map((o) => ({ o, fields: [[new Set(words(o.name)), 2.5], [new Set(words(o.desc)), 1]] as [Set<string>, number][] })),
    };
  });
  const df = (w: string) => docs.filter((d) => [...d.fields, ...d.options.flatMap((o) => o.fields)].some(([s]) => s.has(w))).length;
  const near = new Map(asked.map((q) => [q, [[q, 1], ...[...(SYNONYMS.get(q) ?? [])].map((w) => [w, 0.6])].map(([w, k]) => [w, (k as number) * Math.log(1 + docs.length / (1 + df(w as string)))] as [string, number])]));
  const fit = (fields: [Set<string>, number][], q: string) => Math.max(0, ...near.get(q)!.map(([w, k]) => k * fields.reduce((s, [set, weight]) => s + (set.has(w) ? weight : 0), 0)));
  return docs.map(({ c, fields, options }): CommandHit => {
    const own = asked.map((q) => fit(fields, q));
    const ranked = options.map(({ o, fields: f }) => {
      const each = asked.map((q) => fit(f, q));
      return { o, each, sum: each.reduce((s, x) => s + x, 0) };
    }).filter((x) => x.sum > 0.8).sort((a, b) => b.sum - a.sum).slice(0, 2);
    const each = asked.map((_, i) => Math.max(own[i]!, ...ranked.map((r) => r.each[i]!)));
    const missing = asked.filter((_, i) => each[i]! < 0.3);
    const score = each.reduce((s, x) => s + x, 0) * (0.3 + 0.7 * (1 - missing.length / asked.length));
    return { name: c.name, brief: c.brief, options: ranked.map((r) => r.o), score, missing };
  }).filter((h) => h.missing.length < asked.length && h.score > 0.8)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, max);
}

/** The command in one line, then a line for each option that fits. */
export function formatCommandHit(h: CommandHit): string {
  return [`pve ${h.name}: ${h.brief}`, ...h.options.map((o) => `  --${o.name}: ${o.desc.length > 180 ? `${o.desc.slice(0, 177)}...` : o.desc}`)].join('\n');
}
