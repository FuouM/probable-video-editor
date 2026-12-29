// bun projects/meltdown/video/midi-json.ts <song.mid>   writes video/midi.json: the notes of the song as the composer wrote them.
// The input is a MIDI file of the Cubase project and its VOCALOID tracks (480 ticks a beat from bar 1, 165 BPM, General MIDI drum keys).
// The lists have the shape of song.json and features.json. `notes`: [start s, length s, midi note, strength 0..1, sung kana]. `hits`: [time s, strength 0..1].
import path from 'node:path';

const NAMES: Record<string, string> = {
  'Vocal (main)': 'voice', 'Vocal (harmony)': 'harmony', 'Vocal (chorus 1)': 'choir1', 'Vocal (chorus 2)': 'choir2',
  'Trilogy (Ac.Bass)': 'bass', 'UVIWorkstation (Pf)': 'piano', 'UVIWorkstation (Mbox)': 'box', 'Atmosphere (Pad)': 'pad', 'Nexus (Pad)': 'air', 'Nexus (Pad) 2': 'air2',
  'Nexus (Hit)': 'stab', 'Gladiator (Hit Layer)': 'stabLow', 'Gladiator (Riser)': 'riser', 'Nexus (Bell)': 'bell', 'Atmosphere (Bell Layer)': 'bellLow',
};
const DRUMS: Record<number, string> = { 36: 'kick', 38: 'snare', 40: 'snare', 42: 'hat', 46: 'openHat', 49: 'crash' }; // the other keys are rare: `perc`
type Note = [at: number, len: number, midi: number, strength: number, kana?: string];

const file = process.argv[2];
if (!file) throw new Error('usage: bun midi-json.ts <song.mid>');
const b = new Uint8Array(await Bun.file(file).arrayBuffer()), view = new DataView(b.buffer), ppq = view.getUint16(12), BPM = 165;
const sec = (tick: number) => Math.round((tick / ppq) * (60 / BPM) * 1e5) / 1e5, notes: Record<string, Note[]> = {}, hits: Record<string, [number, number][]> = {};

for (let at = 14; at < b.length; at += 8 + view.getUint32(at + 4)) {
  const end = at + 8 + view.getUint32(at + 4), open = new Map<number, [number, number, string]>(), list: Note[] = [];
  let i = at + 8, tick = 0, run = 0, name = '', kana = '', drums = false;
  const number = () => { let v = 0, c: number; do { c = b[i++]!; v = (v << 7) | (c & 127); } while (c > 127); return v; };
  while (i < end) {
    tick += number();
    if (b[i] === 0xff) {
      const kind = b[i + 1]!; i += 2; const n = number(), text = new TextDecoder().decode(b.subarray(i, i + n)); i += n;
      if (kind === 3) name = text; else if (kind === 5) kana = text;
      continue;
    }
    if (b[i]! & 128) run = b[i++]!;
    const what = run & 0xf0, key = b[i]!, vel = b[i + 1]!; i += what === 0xc0 || what === 0xd0 ? 1 : 2;
    if (what === 0x90 && vel) {
      if ((run & 15) === 9) { drums = true; (hits[DRUMS[key] ?? 'perc'] ??= []).push([sec(tick), Math.round((vel / 127) * 1000) / 1000]); } else open.set(key, [tick, vel, kana]);
      kana = '';
    } else if (what === 0x80 || what === 0x90) {
      const on = open.get(key); if (!on) continue;
      open.delete(key); list.push([sec(on[0]), sec(tick - on[0]), key, Math.round((on[1] / 127) * 1000) / 1000, ...(on[2] ? [on[2]] : []) as [string?]]);
    }
  }
  if (drums || !list.length) continue;
  const id = NAMES[name]; if (!id) throw new Error(`no name for the track "${name}"`);
  notes[id] = list.sort((x, y) => x[0] - y[0] || x[2] - y[2]);
}
const rows = (o: Record<string, unknown[]>) => Object.entries(o).map(([k, v]) => `    ${JSON.stringify(k)}: [${v.map((x) => JSON.stringify(x)).join(',')}]`).join(',\n');
await Bun.write(path.join(import.meta.dir, 'midi.json'), `{\n  "v": 1,\n  "bpm": ${BPM},\n  "notes": {\n${rows(notes)}\n  },\n  "hits": {\n${rows(hits)}\n  }\n}\n`);
for (const [k, v] of [...Object.entries(notes), ...Object.entries(hits)]) console.log(k.padEnd(8), v.length);
