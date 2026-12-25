export interface Rect<T> {
  item: T;
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Squarified treemap. Coordinates are percentages of the container. */
export function treemap<T extends { value: number }>(items: T[], aspect = 1.6): Rect<T>[] {
  const W = 100 * aspect;
  const H = 100;
  const total = items.reduce((s, i) => s + i.value, 0);
  if (total <= 0) return [];
  const nodes = [...items].sort((a, b) => b.value - a.value).map((item) => ({ item, area: (item.value / total) * W * H }));
  const out: Rect<T>[] = [];
  let x = 0, y = 0, w = W, h = H;
  const worst = (row: typeof nodes, side: number) => {
    const sum = row.reduce((s, n) => s + n.area, 0);
    const depth = sum / side;
    return Math.max(...row.map((n) => Math.max(depth / (n.area / depth), n.area / depth / depth)));
  };
  while (nodes.length) {
    const side = Math.min(w, h);
    const row = [nodes.shift()!];
    while (nodes.length && worst([...row, nodes[0]!], side) <= worst(row, side)) row.push(nodes.shift()!);
    const depth = row.reduce((s, n) => s + n.area, 0) / side;
    let offset = 0;
    for (const n of row) {
      const len = n.area / depth;
      const r = w >= h ? { x, y: y + offset, w: depth, h: len } : { x: x + offset, y, w: len, h: depth };
      out.push({ item: n.item, x: (r.x / W) * 100, y: r.y, w: (r.w / W) * 100, h: r.h });
      offset += len;
    }
    if (w >= h) { x += depth; w -= depth; } else { y += depth; h -= depth; }
  }
  return out;
}
