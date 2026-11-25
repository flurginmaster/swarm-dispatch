/** Simulation ticks per in-game second. */
export const TPS = 10;
export const RADIO_COST = 3;
export const UNREACHED = 9999;

export type MapSize = 'small' | 'medium' | 'large' | 'xl';

/** Every size keeps the same 11:7 shape, so the map panel never changes its proportions. */
export const MAP_SIZES: Record<MapSize, { w: number; h: number; label: string }> = {
  small: { w: 44, h: 28, label: 'Small' },
  medium: { w: 66, h: 42, label: 'Medium' },
  large: { w: 88, h: 56, label: 'Large' },
  xl: { w: 132, h: 84, label: 'Extra large' },
};

/** Eight compass directions, clockwise from east. */
export const DIRS: readonly (readonly [number, number])[] = [
  [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1],
];

export const dirIndex = (dx: number, dy: number) => DIRS.findIndex(([a, b]) => a === dx && b === dy);

/** A rectangular cell grid. Cells are stored row by row in flat typed arrays. */
export class Grid {
  readonly w: number;
  readonly h: number;
  readonly size: number;
  /** Index offsets for each entry in DIRS. */
  private readonly offs: number[];

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.size = w * h;
    this.offs = DIRS.map(([dx, dy]) => dy * w + dx);
  }

  static of(size: MapSize) {
    const d = MAP_SIZES[size];
    return new Grid(d.w, d.h);
  }

  idx(x: number, y: number) {
    return y * this.w + x;
  }

  inBounds(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  /** A step is legal if the target is open and a diagonal does not cut a rock corner. */
  canStep(rock: Uint8Array, x: number, y: number, dx: number, dy: number): boolean {
    const nx = x + dx;
    const ny = y + dy;
    if (!this.inBounds(nx, ny) || rock[this.idx(nx, ny)]) return false;
    if (dx && dy && (rock[this.idx(nx, y)] || rock[this.idx(x, ny)])) return false;
    return true;
  }

  /** Legal steps out of (x, y) on this rock map, one bit per entry in DIRS. */
  moveBits(rock: Uint8Array, x: number, y: number): number {
    let m = 0;
    for (let k = 0; k < 8; k++) if (this.canStep(rock, x, y, DIRS[k][0], DIRS[k][1])) m |= 1 << k;
    return m;
  }

  /**
   * Breadth-first step distance from (sx, sy), stepping only where the move bits allow.
   * Much faster than bfs(), so routes can be replanned as the fleet uncovers rock.
   */
  bfsMoves(moves: Uint8Array, sx: number, sy: number, out?: Int16Array): Int16Array {
    const d = out ?? new Int16Array(this.size);
    d.fill(UNREACHED);
    const q = new Int32Array(this.size);
    let tail = 0;
    q[tail++] = this.idx(sx, sy);
    d[q[0]] = 0;
    const offs = this.offs;
    for (let head = 0; head < tail; head++) {
      const i = q[head];
      const m = moves[i];
      const next = d[i] + 1;
      for (let k = 0; k < 8; k++) {
        if (!(m & (1 << k))) continue;
        const j = i + offs[k];
        if (d[j] === UNREACHED) {
          d[j] = next;
          q[tail++] = j;
        }
      }
    }
    return d;
  }

  /**
   * Legal steps out of (x, y) for an agent willing to dig: it may step into anything but solid
   * rock, and a diagonal may not cut past any rock or rubble corner.
   */
  digBits(rock: Uint8Array, solid: Uint8Array, x: number, y: number): number {
    let m = 0;
    for (let k = 0; k < 8; k++) {
      const [dx, dy] = DIRS[k];
      const nx = x + dx;
      const ny = y + dy;
      if (!this.inBounds(nx, ny) || solid[this.idx(nx, ny)]) continue;
      if (dx && dy && (rock[this.idx(nx, y)] || rock[this.idx(x, ny)])) continue;
      m |= 1 << k;
    }
    return m;
  }

  /**
   * Cheapest cost to reach (sx, sy) from every cell, where each step costs 1 plus the cost of the
   * cell stepped into. The value of a cell includes its own cost, so an agent always steps to the
   * neighbor with the lowest value. Stepping only where the move bits allow.
   */
  costMoves(moves: Uint8Array, cost: Uint16Array, sx: number, sy: number, out?: Int16Array): Int16Array {
    const d = out ?? new Int16Array(this.size);
    d.fill(UNREACHED);
    const n = this.size;
    // A binary heap of (value * size + cell), with stale entries skipped when popped.
    const heap: number[] = [];
    const push = (k: number) => {
      let i = heap.push(k) - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[p] <= k) break;
        heap[i] = heap[p];
        i = p;
      }
      heap[i] = k;
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop()!;
      if (heap.length) {
        let i = 0;
        for (;;) {
          const l = 2 * i + 1;
          if (l >= heap.length) break;
          const c = l + 1 < heap.length && heap[l + 1] < heap[l] ? l + 1 : l;
          if (heap[c] >= last) break;
          heap[i] = heap[c];
          i = c;
        }
        heap[i] = last;
      }
      return top;
    };
    const s = this.idx(sx, sy);
    d[s] = cost[s];
    push(d[s] * n + s);
    const offs = this.offs;
    while (heap.length) {
      const k = pop();
      const j = k % n;
      const v = (k - j) / n;
      if (v !== d[j]) continue;
      const m = moves[j];
      for (let q = 0; q < 8; q++) {
        if (!(m & (1 << q))) continue;
        const i = j + offs[q];
        const nv = Math.min(UNREACHED - 1, v + 1 + cost[i]);
        if (nv < d[i]) {
          d[i] = nv;
          push(nv * n + i);
        }
      }
    }
    return d;
  }

  /** Breadth-first step distance from (sx, sy) to every cell. */
  bfs(rock: Uint8Array, sx: number, sy: number): Int16Array {
    const d = new Int16Array(this.size).fill(UNREACHED);
    const q = new Int32Array(this.size);
    let tail = 0;
    q[tail++] = this.idx(sx, sy);
    d[q[0]] = 0;
    for (let head = 0; head < tail; head++) {
      const i = q[head];
      const x = i % this.w;
      const y = (i / this.w) | 0;
      for (const [dx, dy] of DIRS) {
        if (!this.canStep(rock, x, y, dx, dy)) continue;
        const j = this.idx(x + dx, y + dy);
        if (d[j] === UNREACHED) {
          d[j] = d[i] + 1;
          q[tail++] = j;
        }
      }
    }
    return d;
  }
}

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
