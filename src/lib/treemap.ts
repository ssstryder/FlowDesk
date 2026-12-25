export interface Rect<T> {
  item: T;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Squarified treemap in a 0-100 x 0-100 box; `aspect` is the real width/height ratio of the container. */
export function treemap<T>(items: T[], value: (item: T) => number, aspect: number): Rect<T>[] {
  const data = items
    .map((item) => ({ item, v: value(item) }))
    .filter((d) => d.v > 0)
    .sort((a, b) => b.v - a.v);
  const total = data.reduce((n, d) => n + d.v, 0);
  const out: Rect<T>[] = [];
  if (!total) return out;
  const width = 100 * aspect;
  let [x, y, w, h] = [0, 0, width, 100];
  const scale = (width * 100) / total;
  let i = 0;
  while (i < data.length) {
    const side = Math.min(w, h);
    const row: typeof data = [];
    let sum = 0;
    let worst = Infinity;
    while (i < data.length) {
      const next = data[i]!;
      const s = (sum + next.v) * scale;
      const all = [...row, next].map((d) => d.v * scale);
      const ratio = Math.max((side ** 2 * Math.max(...all)) / s ** 2, s ** 2 / (side ** 2 * Math.min(...all)));
      if (row.length && ratio > worst) break;
      row.push(next);
      sum += next.v;
      worst = ratio;
      i++;
    }
    const thickness = (sum * scale) / side;
    let offset = 0;
    for (const d of row) {
      const length = (d.v * scale) / thickness;
      out.push(
        w >= h
          ? { item: d.item, x: x / aspect, y: y + offset, w: thickness / aspect, h: length }
          : { item: d.item, x: (x + offset) / aspect, y, w: length / aspect, h: thickness },
      );
      offset += length;
    }
    if (w >= h) [x, w] = [x + thickness, w - thickness];
    else [y, h] = [y + thickness, h - thickness];
  }
  return out;
}
