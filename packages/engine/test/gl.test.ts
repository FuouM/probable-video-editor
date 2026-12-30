import { describe, expect, it } from 'bun:test';
import * as THREE from 'three';
import { FSPass, GlitchPass } from '../src/gl.ts';

describe('GlitchPass', () => {
  it('instantiates and disposes without errors', () => {
    const pass = new GlitchPass();
    expect(pass).toBeDefined();
    expect(pass.dispose).toBeInstanceOf(Function);
    pass.dispose();
  });
});

describe('FSPass.set', () => {
  const make = () => new FSPass('void main() { fragColor = vec4(0.0); }', {
    t: { value: 0 }, size: { value: new THREE.Vector2(1, 2) }, src: { value: null }, list: { value: new Float32Array(3) }, rows: { value: [1, 2] },
  });
  it('sets values by name and leaves the others', () => {
    const p = make(), size = p.u.size!.value, tex = new THREE.Texture();
    expect(p.set({ t: 3, src: tex })).toBe(p);
    expect([p.u.t!.value, p.u.src!.value, p.u.size!.value]).toEqual([3, tex, size]);
  });
  it('puts a list into the vector or the typed array that is there', () => {
    const p = make(), size = p.u.size!.value, list = p.u.list!.value;
    p.set({ size: [4, 5], list: [7, 8, 9], rows: [3] });
    expect(p.u.size!.value).toBe(size);
    expect(size.toArray()).toEqual([4, 5]);
    expect(p.u.list!.value).toBe(list);
    expect([...list]).toEqual([7, 8, 9]);
    expect(p.u.rows!.value).toEqual([3]);
  });
  it('names the uniforms when one is not there', () => {
    expect(() => (make() as FSPass).set({ time: 1 })).toThrow("FSPass: no uniform 'time' (it has t, size, src, list, rows)");
  });
});
