// A scene frees what it owns (`own`), once, the last thing first, and keeps a picture of another clip (`clipStill`).
import { expect, test } from 'bun:test';
import type * as THREE from 'three';
import { Scene, type SceneCtx } from '../src/scene';

test('dispose frees the owned things once, the last one first', () => {
  const freed: string[] = [];
  const thing = (name: string) => ({ name, dispose: () => { freed.push(name); } });
  class Two extends Scene {
    a = this.own(thing('a'));
    b!: ReturnType<typeof thing>;
    override init() { this.b = this.own(thing('b')); }
    render() {}
  }
  const s = new Two({} as SceneCtx);
  s.init();
  expect([s.a.name, s.b.name]).toEqual(['a', 'b']);
  s.dispose();
  s.dispose();
  expect(freed).toEqual(['b', 'a']);
});

test('clipStill loads the clip, and draws it once, before the first frame', async () => {
  const log: string[] = [], hooks: (() => unknown)[] = [];
  class Cut extends Scene {
    into = { dispose() {} } as unknown as THREE.WebGLRenderTarget;
    override async init() { expect(await this.clipStill('next', 12, this.into)).toBe(this.into); }
    render() {}
  }
  const s = new Cut({
    ensureClip: async (id: string) => { log.push(`load ${id}`); },
    renderClip: (id: string, t: number) => { log.push(`draw ${id} at ${t}`); return null; },
    beforeFrame: (h: () => unknown) => { hooks.push(h); },
  } as unknown as SceneCtx);
  await s.init();
  expect(log).toEqual(['load next']);
  for (const h of [...hooks, ...hooks]) expect(h()).toBeNull();
  expect(log).toEqual(['load next', 'draw next at 12']);
});
