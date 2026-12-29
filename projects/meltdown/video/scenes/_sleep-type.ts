// The English of "Sleep": small dot letters next to the kana, as the quiet voice under the Japanese of igaku. A line comes
// in its phrases (user_input/lyrics.map.json), each one when its Japanese is sung, and then it stays. It
// comes in tokens, as a language model writes: a short word is one token, a long word is two or three, and a mark is its own.
// Each token is there at once, on a syllable of the voice, so the English moves with the Japanese and the music.
import { syllables, type Line } from '@pve/engine/lyrics';
import { type Hand } from './_sleep-kit';

/** Letters up to 5 dots wide and 7 tall, with 1 more dot under the line. Each pair of digits is a column, its lowest bit at the top. */
const LETTERS: Readonly<Record<string, string>> = {"0":"3e4141413e","1":"427f40","2":"6251494946","3":"2241494936","4":"1814127f10","5":"2745454539","6":"3c4a494930","7":"0171090503","8":"3649494936","9":"064949291e"," ":"0000","!":"5f","\"":"030003","#":"247e247e24","'":"03","(":"3e41",")":"413e","+":"08083e0808",",":"8060","-":"080808",".":"6060","/":"6010080403",":":"3636","?":"0201510906","A":"7e1111117e","B":"7f49494936","C":"3e41414122","D":"7f4141413e","E":"7f49494941","F":"7f09090901","G":"3e41495932","H":"7f0808087f","I":"417f41","J":"2040413f01","K":"7f08142241","L":"7f40404040","M":"7f020c027f","N":"7f0408107f","O":"3e4141413e","P":"7f09090906","Q":"3e4151215e","R":"7f09192946","S":"4649494931","T":"01017f0101","U":"3f4040403f","V":"1f2040201f","W":"3f4038403f","X":"6314081463","Y":"0708700807","Z":"6151494543","a":"2054545478","b":"7f48444438","c":"3844444428","d":"384444487f","e":"3854545418","f":"087e0902","g":"18a4a4a47c","h":"7f08040478","i":"447d40","j":"80847d","k":"7f102844","l":"417f40","m":"7c04180478","n":"7c08040478","o":"3844444438","p":"fc24242418","q":"18242418fc","r":"7c08040408","s":"4854545424","t":"043f4420","u":"3c4040207c","v":"1c2040201c","w":"3c4030403c","x":"4428102844","y":"1ca0a0a07c","z":"4464544c44"};
const columns = new Map<string, readonly number[]>();
function letter(ch: string): readonly number[] {
  let g = columns.get(ch);
  if (!g) { const hex = LETTERS[ch]; if (!hex) throw new Error(`no small letter "${ch}"`); g = hex.match(/../g)!.map((b) => parseInt(b, 16)); columns.set(ch, g); }
  return g;
}
/** The width of a text in dots. */
export const smallWide = (s: string): number => [...s].reduce((n, ch) => n + letter(ch).length + 1, -1);
/** A text of small letters, its left end at x and its top at y. `shown` letters of it are there. `edge` draws a dark rim first. */
export function small(p: Hand, s: string, x: number, y: number, c: string, o: { edge?: string; shown?: number } = {}) {
  for (const pass of o.edge ? [o.edge, c] : [c]) {
    let at = Math.round(x), n = 0;
    for (const ch of s) {
      if (n++ >= (o.shown ?? Infinity)) break; const g = letter(ch);
      g.forEach((bits, i) => { for (let j = 0; j < 8; j++) if ((bits >> j) & 1) { if (pass === c) p.dot(at + i, y + j, c); else p.rect(at + i - 1, Math.round(y) + j - 1, 3, 3, pass); } });
      at += g.length + 1;
    }
  }
}

/** Where the long words of the song break, as a tokenizer would do it. A word that is the same in both languages breaks as it is sung (the director: allegro
 *  agitate). A long word that is not here is one token. */
const BREAKS = new Map(('Al|le|gro Beau|ty Mak|ing Some|one Th|rough after|noon a|gain a|gi|ta|te bre|athe bree|ze brill|iant brim|ming ch|ill ch|okes climb|ing cry|ing curt|ains dis|appear dream|ed dried|out dy|ing echo|es eth|er every|thing flu|id flutter|ed foot|steps for|ever for|given gear|s ins|ides jump|ed lang|uid laugh|ter light|er light|s ling|ering mel|ting memor|ies mesh|ing morn|ing quick|ly ring|ing sc|atters sil|ence spect|acular sp|illing st|airs start|ed str|angled sure|ly sw|ells te|ars th|rough to|gether tru|ly twi|light twit|ching van|ish van|ished ver|anda watch|ed white|ness window|pane with|out worn|out wr|apped').split(' ').map((w) => [w.replaceAll('|', ''), w.split('|')] as const));
/** The tokens of a word with its marks: `can't,` is can + 't + comma. */
function tokensOf(word: string): string[] {
  const [, head, core, tail] = /^([^A-Za-z0-9]*)(.*?)([^A-Za-z0-9]*)$/.exec(word)!, [stem, ...rest] = core!.split(/(?=')/);
  return [head!, ...(BREAKS.get(stem!) ?? [stem!]), ...rest, tail!].filter(Boolean);
}
interface EnglishLook {
  color: string;
  /** The rim, for a line on a busy picture. */
  edge?: string;
  /** Where x is: the left end (default), the middle or the right end. */
  align?: 'left' | 'middle' | 'right';
  /** The widest row in dots. A longer line goes on in the next row, between two phrases when it can. */
  wide?: number;
  /** Dots from row to row (default 11). */
  lead?: number;
  /** Shows only these phrases of the line. */
  only?: readonly number[];
  /** All of the line is there by this time, also when its last words are sung later. Without it, a line that goes soon after its last kana shows its last word for a frame or two. */
  by?: number;
  /** How many dots a word is lower than its row, by its left and its right end. */
  sink?: (x0: number, x1: number) => number;
}
/** The English of a sung line at time `t`, its first row at y. It gives back the rows, for a plate behind them. */
export function english(p: Hand, line: Line, t: number, x: number, y: number, o: EnglishLook): { x: number; y: number; w: number }[] {
  const sung = syllables(line).map((q) => q.start), words = (line.written?.phrases ?? []).flatMap((f, i) => {
    if (o.only && !o.only.includes(i)) return []; const hits = sung.filter((at) => at >= f.start - 1e-3 && at < f.end - 1e-3), all = f.text.split(' ').map((s) => ({ s, tokens: tokensOf(s) })), n = all.reduce((m, w) => m + w.tokens.length, 0); let k = 0;
    return all.map(({ s, tokens }) => ({ s, tokens: tokens.map((text) => ({ text, at: hits[Math.floor((k++ * hits.length) / n)] ?? f.start })) }));
  });
  const rows: (typeof words)[] = [[]]; let w = 0;
  for (const word of words) { const n = smallWide(word.s) + 4; if (w + n > (o.wide ?? 300) && rows.at(-1)!.length) { rows.push([]); w = 0; } rows.at(-1)!.push(word); w += n; }
  return rows.map((row, j) => {
    const total = row.reduce((n, word) => n + smallWide(word.s) + 4, -4), left = Math.round(x - (o.align === 'middle' ? total / 2 : o.align === 'right' ? total : 0)), top = Math.round(y + j * (o.lead ?? 11)); let at = left;
    for (const word of row) {
      let q = at; const low = top + Math.round(o.sink?.(at, at + smallWide(word.s)) ?? 0); for (const k of word.tokens) { if (t >= Math.min(k.at, o.by ?? Infinity) - 0.02) small(p, k.text, q, low, o.color, o.edge ? { edge: o.edge } : {}); q += smallWide(k.text) + 1; }
      at += smallWide(word.s) + 4;
    }
    return { x: left, y: top, w: total };
  });
}
