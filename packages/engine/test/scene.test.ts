// A scene frees what it owns (scene.ts `own`), once, the last thing first.
import { expect, test } from 'bun:test';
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
