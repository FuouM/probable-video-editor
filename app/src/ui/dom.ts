// Small DOM helpers of the studio panes and dialogs.

/** A new element with a class and a text. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** An empty list of facts (`dl`), and `field`, which adds a label and its value to it. */
export function factGrid(cls: string): { grid: HTMLDListElement; field: (label: string, value: HTMLElement | string) => void } {
  const grid = h('dl', cls);
  return {
    grid,
    field(label, value) {
      const dd = h('dd');
      dd.append(value);
      grid.append(h('dt', '', label), dd);
    },
  };
}
