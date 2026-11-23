export const W = 44;
export const H = 28;
/** Simulation ticks per in-game second. */
export const TPS = 10;
export const RADIO_COST = 3;
export const UNREACHED = 9999;

/** Eight compass directions, clockwise from east. */
export const DIRS: readonly (readonly [number, number])[] = [
  [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1],
];

export const idx = (x: number, y: number) => y * W + x;
export const inBounds = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H;
export const dirIndex = (dx: number, dy: number) => DIRS.findIndex(([a, b]) => a === dx && b === dy);

/** Small, fast, seedable PRNG so a mission map and its run are repeatable. */
export function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A step is legal if the target is open and a diagonal does not cut a rock corner. */
export function canStep(rock: Uint8Array, x: number, y: number, dx: number, dy: number): boolean {
  const nx = x + dx;
  const ny = y + dy;
  if (!inBounds(nx, ny) || rock[idx(nx, ny)]) return false;
  if (dx && dy && (rock[idx(nx, y)] || rock[idx(x, ny)])) return false;
  return true;
}

/** Breadth-first step distance from (sx, sy) to every cell. */
export function bfs(rock: Uint8Array, sx: number, sy: number): Int16Array {
  const d = new Int16Array(W * H).fill(UNREACHED);
  const q = [idx(sx, sy)];
  d[q[0]] = 0;
  for (let h = 0; h < q.length; h++) {
    const i = q[h];
    const x = i % W;
    const y = (i / W) | 0;
    for (const [dx, dy] of DIRS) {
      if (!canStep(rock, x, y, dx, dy)) continue;
      const j = idx(x + dx, y + dy);
      if (d[j] === UNREACHED) {
        d[j] = d[i] + 1;
        q.push(j);
      }
    }
  }
  return d;
}

const offsetCache = new Map<number, [number, number][]>();
/** Cell offsets inside a vision circle of radius r. */
export function visionOffsets(r: number): [number, number][] {
  const hit = offsetCache.get(r);
  if (hit) return hit;
  const out: [number, number][] = [];
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + r * 0.5) out.push([dx, dy]);
  offsetCache.set(r, out);
  return out;
}
