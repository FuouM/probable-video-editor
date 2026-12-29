// A page that is not there: `dots-page.ts` runs the scene of "Sleep" in Bun, and the scene makes canvases and GPU targets
// that its dots do not need. Import this file before any scene.
/** Takes every call and gives itself back. As a number it is 0. */
export const nothing: any = new Proxy(function () {}, {
  get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : key === 'then' || key === Symbol.iterator ? undefined : nothing),
  set: () => true, apply: () => nothing, construct: () => nothing,
});
const page = globalThis as unknown as { document?: unknown };
page.document ??= { createElement: () => nothing, fonts: nothing };
