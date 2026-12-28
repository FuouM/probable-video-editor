// The spring check of `pve rig check` (`springIssues`) and the springs of Teto's hair that it reads.
import { describe, expect, test } from 'bun:test';
import { springIssues, type RigSpring } from '@pve/engine/rig';
import { hairSprings } from '@pve/engine/figure/hair';
import { act, ACTS } from '@pve/characters/teto/acts';
import { tetoCharacter, tetoSprings, tetoStyle } from '@pve/characters/teto/character';
import { TETO_HAIR } from '@pve/characters/teto/hair';

const teto = tetoCharacter(tetoStyle({ ink: '#000000', paper: '#ffffff', accent: '#ee0022', tone: () => '#888888', sheet: { ink: 0.0035, paper: 0.89 } }), { afterHands: [], grip: () => undefined });
/** Her springs in her idle pose, with `o` over one of them. */
const withSpring = (name: string, o: Partial<RigSpring>) => tetoSprings(teto, act(teto, 'idle', 1)).map((s) => (s.name === name ? { ...s, ...o } : s));
const kinds = (s: readonly RigSpring[]) => springIssues(s, 1).map((i) => `${i.kind} ${i.where}`);

describe('rig spring check', () => {
  test("Teto's drills and ahoge have four springs, and none is at fault in any act", () => {
    for (const name of ACTS) {
      const s = tetoSprings(teto, act(teto, name, 0.4));
      expect(s.map((x) => x.name)).toEqual(['hx', 'hy', 'hr', 'ax']);
      expect(kinds(s)).toEqual([]);
    }
  });

  test('a spring without damping, with negative damping or without pull runs away', () => {
    expect(kinds(withSpring('hx', { zeta: 0 }))).toEqual(['runaway hx']);
    expect(kinds(withSpring('hx', { zeta: -0.1 }))).toEqual(['runaway hx']);
    expect(kinds(withSpring('hr', { hz: 0 }))).toEqual(['runaway hr']);
  });

  test('a spring that is too stiff to show, that is clamped to nothing or that nothing reads is frozen', () => {
    expect(kinds(withSpring('ax', { hz: 60, zeta: 1 }))).toEqual(['frozen ax']);
    expect(kinds(withSpring('hx', { clamp: 0 }))).toEqual(['frozen hx']);
    expect(kinds(withSpring('hr', { hz: Number.NaN }))).toEqual(['frozen hr']);
    expect(kinds(withSpring('hy', { move: () => 0 }))).toEqual(['frozen hy']);
  });

  test('a channel that the body does not have is frozen', () => {
    const hair = { ...TETO_HAIR, ahoge: { ...TETO_HAIR.ahoge!, lag: 'gone' } };
    const issues = springIssues(hairSprings(hair, teto.body, {}), 0);
    expect(issues.map((i) => [i.kind, i.where, i.note])).toEqual([['frozen', 'gone', 'the body has no spring of this name']]);
  });

  test('hair that a variant leaves out has no springs to check', () => {
    expect(tetoSprings(teto, { hide: { drills: true } }).map((s) => s.name)).toEqual(['ax']);
    expect(tetoSprings(teto, { hide: { drills: true, ahoge: true } })).toEqual([]);
    expect(tetoSprings(teto, { drillR: { size: 0.02 }, drillL: { size: 0.02 } }).map((s) => s.name)).toEqual(['ax']);
  });
});
