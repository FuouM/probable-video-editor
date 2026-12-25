// The record of what the render targets hold (repeat.ts), with a renderer that only counts.
import { describe, expect, test } from 'bun:test';
import * as THREE from 'three';
import { Repeats, Slots, touch, uniformText } from '../src/repeat';

function fake() {
  let rt: THREE.WebGLRenderTarget | null = null;
  const r = {
    copies: 0, scissor: false, color: new THREE.Color(0, 0, 0),
    getRenderTarget: () => rt,
    setRenderTarget: (to: THREE.WebGLRenderTarget | null) => { rt = to; },
    renderBufferDirect() {}, clear() {}, copyFramebufferToTexture() {}, copyTextureToTexture() {}, initRenderTarget() {},
    getScissorTest: () => r.scissor, getClearColor: (c: THREE.Color) => c.copy(r.color), getClearAlpha: () => 1,
    getContext: () => ({ blitFramebuffer() { r.copies++; } }), properties: { get: () => ({}) }, state: { bindFramebuffer() {} },
  };
  return r;
}
const target = () => new THREE.WebGLRenderTarget(320, 180);

function setup() {
  const r = fake(), rec = new Repeats(r as unknown as THREE.WebGLRenderer), a = target(), b = target(), mine = new Slots(), next = new Slots();
  let draws = 0;
  const pass = (slots: Slots, to: THREE.WebGLRenderTarget, sig: string | null, over = false) => {
    const before = draws;
    rec.draw(slots, to, sig, over, () => { r.setRenderTarget(to); (r as unknown as THREE.WebGLRenderer).renderBufferDirect(null!, null!, null!, null!, null!, null!); draws++; });
    return draws > before;
  };
  return { r, rec, a, b, mine, next, pass };
}
const reads = (t: THREE.WebGLRenderTarget) => uniformText({ src: { value: t.texture } })!;

describe('passes that repeat', () => {
  test('a pass with the same input does not draw, and its reader does not either', () => {
    const { a, b, mine, next, pass, r } = setup();
    expect([pass(mine, a, 'x'), pass(next, b, reads(a))]).toEqual([true, true]);
    expect([pass(mine, a, 'x'), pass(next, b, reads(a))]).toEqual([false, false]);
    expect([pass(mine, a, 'y'), pass(next, b, reads(a))]).toEqual([true, true]);
    expect(r.getRenderTarget()).toBe(b);
  });

  test('a cleared target gets the kept picture back', () => {
    const { a, mine, pass, r } = setup();
    const frame = () => { r.setRenderTarget(a); r.clear(); return pass(mine, a, 'x'); };
    expect([frame(), frame(), frame(), frame()]).toEqual([true, true, false, false]);
    expect(r.copies).toBe(3); // one to keep it, two back
  });

  test('a draw over the picture, or a write to the target, counts as a new picture', () => {
    const { a, b, mine, next, pass, r } = setup();
    pass(mine, a, 'x'); pass(next, b, reads(a));
    r.setRenderTarget(a);
    r.renderBufferDirect();
    expect(pass(next, b, reads(a))).toBe(true);
    touch(a);
    expect(pass(next, b, reads(a))).toBe(true);
  });

  test('a pass that blends repeats only over the same ground', () => {
    const { a, mine, pass, r } = setup();
    const frame = (red: number) => { r.color.setRGB(red, 0, 0); r.setRenderTarget(a); r.clear(); return pass(mine, a, 'x', true); };
    expect([frame(0), frame(0), frame(0), frame(1), frame(1), frame(1)]).toEqual([true, true, false, true, false, false]);
  });

  test('a clear of a part is a new picture', () => {
    const { a, b, next, pass, r } = setup();
    r.scissor = true;
    const frame = () => { r.setRenderTarget(a); r.clear(); return pass(next, b, reads(a)); };
    expect([frame(), frame()]).toEqual([true, true]);
  });

  test('a benchmark can turn it off', () => {
    const { rec, a, mine, pass } = setup();
    rec.on = false;
    expect([pass(mine, a, 'x'), pass(mine, a, 'x')]).toEqual([true, true]);
  });
});

describe('uniforms as text', () => {
  const text = (value: unknown) => uniformText({ u: { value } });
  test('every number counts', () => {
    const v = new THREE.Vector3(1, 2, 3), one = text([v, 0.1]);
    v.z = 3.0000001;
    expect(text([v, 0.1])).not.toBe(one);
    expect(text(new Float32Array([1, 2]))).not.toBe(text(new Float32Array([1, 3])));
  });
  test('a texture counts by its version', () => {
    const t = new THREE.Texture(), one = text(t);
    expect(text(t)).toBe(one);
    t.needsUpdate = true;
    expect(text(t)).not.toBe(one);
    expect(text(new THREE.Texture())).not.toBe(text(t));
  });
  test('a value that can change unseen has no text', () => {
    expect(text(new THREE.DepthTexture(4, 4))).toBeNull();
    expect(text({ x: 1 })).toBeNull();
    expect(uniformText({ _bake0: { value: { x: 1 } }, u: { value: 1 } }, '_bake')).toBe('u=1|');
  });
});
