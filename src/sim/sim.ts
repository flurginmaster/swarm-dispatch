import { DIRS, Grid, RADIO_COST, TPS, dirIndex, mulberry32, visionOffsets } from './grid';
import { FILLER, ROLES, ROLE_LIST } from './roles';
import type { Agent, Config, Deposit, DepositSpec, Level, LogKind, MapBuilder, Report, Role, Sim } from './types';

/** Agents repeat their first-hand radio news every this many ticks. */
export const RADIO_REPEAT = 10;
/** How long a broadcast ring stays on the map, in ticks. */
export const PING_TICKS = 8;

/** Map the 0..100 trail-memory slider to a per-tick scent multiplier (half-life about 4.6 s to 139 s). */
export const decayOf = (memory: number) => 0.985 + (memory / 100) * 0.0145;

export const vision = (a: Agent) => ROLES[a.role].vision;
/** Budget slots left for agents once radio is paid for. */
export const fleetSize = (s: Sim) => s.level.budget - (s.cfg.comm === 'radio' ? RADIO_COST : 0);
export const agentLabel = (a: Agent) => ROLES[a.role].letter + a.n;
/** Loaded haulers outrank empty haulers, which outrank scouts. */
const rank = (a: Agent) => (a.carry ? 2 : 0) + ROLES[a.role].rank;

/**
 * How many agents of each type the budget pays for. Non-filler types are clamped so at least
 * one filler (hauler) always fits; the filler takes whatever budget is left.
 */
export function fleetPlan(s: Sim): Record<Role, number> {
  let left = fleetSize(s) - ROLES[FILLER].cost;
  const plan = {} as Record<Role, number>;
  for (const def of ROLE_LIST) {
    if (def.role === FILLER) continue;
    const want = Math.max(0, Math.floor(s.cfg.crew[def.role] ?? 0));
    const n = Math.min(want, Math.floor(left / def.cost));
    plan[def.role] = n;
    left -= n * def.cost;
  }
  plan[FILLER] = 1 + Math.floor(left / ROLES[FILLER].cost);
  return plan;
}

// ---------------------------------------------------------------- setup

export function createSim(level: Level, cfg: Config, seed: number): Sim {
  const rand = mulberry32(seed);
  const grid = Grid.of(level.size ?? 'small');
  const rock = new Uint8Array(grid.size);
  const specs: DepositSpec[] = [];
  const fill = (x0: number, y0: number, x1: number, y1: number, v: number) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (grid.inBounds(x, y)) rock[grid.idx(x, y)] = v;
  };
  const g: MapBuilder = {
    w: grid.w,
    h: grid.h,
    base: { x: 5, y: 14 },
    rand,
    setBase(x, y) { g.base = { x, y }; },
    rect(x0, y0, x1, y1) { fill(x0, y0, x1, y1, 1); },
    carve(x0, y0, x1, y1) { fill(x0, y0, x1, y1, 0); },
    blob(cx, cy, r) {
      for (let y = cy - r; y <= cy + r; y++)
        for (let x = cx - r; x <= cx + r; x++)
          if (grid.inBounds(x, y) && (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 1) rock[grid.idx(x, y)] = 1;
    },
    clearBase() { g.carve(g.base.x - 2, g.base.y - 2, g.base.x + 2, g.base.y + 2); },
    dep(x, y, r, amt) { specs.push({ x, y, r, amt }); },
    nearDep(x, y, d) { return specs.some((s) => Math.hypot(s.x - x, s.y - y) < d); },
    reach() { return grid.bfs(rock, g.base.x, g.base.y); },
  };
  level.build(g);
  g.clearBase();
  for (const d of [...specs, ...(level.events ?? [])]) g.carve(d.x - d.r - 1, d.y - d.r - 1, d.x + d.r + 1, d.y + d.r + 1);

  const s: Sim = {
    level,
    cfg: { ...cfg, crew: { ...cfg.crew } },
    grid,
    rand,
    rock,
    base: g.base,
    deposits: [],
    agents: [],
    byId: new Map(),
    occ: new Int32Array(grid.size),
    ph: new Float32Array(grid.size),
    seen: new Uint8Array(grid.size),
    free: new Uint8Array(grid.size),
    pings: [],
    unheard: 0,
    log: [],
    logV: 0,
    tick: 0,
    delivered: 0,
    seenCount: 0,
    terrainV: 0,
    passable: grid.size,
    waitTicks: 0,
    agentTicks: 0,
    stuck: 0,
    peakStuck: 0,
    limit: level.time * TPS,
    quota: 0,
    nextId: 1,
    counters: Object.fromEntries(ROLE_LIST.map((d) => [d.role, 0])) as Record<Role, number>,
    events: (level.events ?? []).map((e) => ({ ...e })),
    distBase: grid.bfs(rock, g.base.x, g.base.y),
    over: null,
  };
  specs.forEach((d) => addDeposit(s, d));
  const total = specs.reduce((a, d) => a + d.amt, 0) + s.events.reduce((a, d) => a + d.amt, 0);
  s.quota = level.quota || Math.round(total * 0.55);
  syncFleet(s);
  return s;
}

function addDeposit(s: Sim, d: DepositSpec) {
  const r = mulberry32(d.x * 131 + d.y * 17 + d.amt);
  const dots: [number, number][] = [];
  for (let k = 0; k < Math.min(d.amt, 40); k++) {
    const a = r() * Math.PI * 2;
    const rr = Math.sqrt(r()) * (d.r + 0.6);
    dots.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  s.deposits.push({
    ...d, id: s.deposits.length + 1, amt0: d.amt, dots,
    seen: false, announced: false, lastRecruit: -1e9, field: null, claims: 0,
  });
  rebuildFree(s);
}

/** Cells where agents may share space: the base and the ground around each deposit. */
function rebuildFree(s: Sim) {
  s.free.fill(0);
  const b = s.base;
  for (let y = b.y - 1; y <= b.y + 1; y++) for (let x = b.x - 1; x <= b.x + 1; x++) s.free[s.grid.idx(x, y)] = 1;
  for (const d of s.deposits)
    for (let y = d.y - d.r - 1; y <= d.y + d.r + 1; y++)
      for (let x = d.x - d.r - 1; x <= d.x + d.r + 1; x++)
        if (s.grid.inBounds(x, y) && !s.rock[s.grid.idx(x, y)]) s.free[s.grid.idx(x, y)] = 1;
}

function note(s: Sim, who: string, text: string, kind: LogKind) {
  s.log.push({ t: s.tick, who, text, kind });
  if (s.log.length > 80) s.log.shift();
  s.logV++;
}

// ---------------------------------------------------------------- fleet

export function syncFleet(s: Sim) {
  const want = fleetPlan(s);
  // Write the clamped counts back, so the controls show what the budget actually allows.
  for (const def of ROLE_LIST) if (def.role !== FILLER) s.cfg.crew[def.role] = want[def.role];
  for (const def of ROLE_LIST) {
    const list = s.agents.filter((a) => a.role === def.role);
    while (list.length > want[def.role]) removeAgent(s, list.pop()!);
    while (list.length < want[def.role]) list.push(spawn(s, def.role));
  }
}

/** Change rules mid-run. The fleet is rebuilt to match the new budget split. */
export function applyConfig(s: Sim, patch: Partial<Config>) {
  Object.assign(s.cfg, patch);
  if (patch.crew) s.cfg.crew = { ...patch.crew };
  if (patch.memory !== undefined) s.cfg.decay = decayOf(patch.memory);
  syncFleet(s);
}

function spawn(s: Sim, role: Role): Agent {
  const x = s.base.x + ((s.rand() * 3) | 0) - 1;
  const y = s.base.y + ((s.rand() * 3) | 0) - 1;
  const a: Agent = {
    id: s.nextId++, role, n: ++s.counters[role], x, y, rx: x, ry: y,
    heading: (s.rand() * 8) | 0, state: role === 'scout' ? 'explore' : 'seek',
    carry: 0, cd: 0, target: null, mem: null, claim: null, blocked: 0, onTrail: false,
    lead: null, known: new Map(),
  };
  s.agents.push(a);
  s.byId.set(a.id, a);
  reveal(s, a);
  return a;
}

function removeAgent(s: Sim, a: Agent) {
  release(a);
  const i = s.grid.idx(a.x, a.y);
  if (!s.free[i]) s.occ[i] = 0;
  s.agents.splice(s.agents.indexOf(a), 1);
  s.byId.delete(a.id);
}

function release(a: Agent) {
  if (a.claim) {
    a.claim.claims = Math.max(0, a.claim.claims - 1);
    a.claim = null;
  }
}

// ---------------------------------------------------------------- perception

function reveal(s: Sim, a: Agent) {
  for (const [dx, dy] of visionOffsets(vision(a))) {
    const x = a.x + dx;
    const y = a.y + dy;
    if (!s.grid.inBounds(x, y)) continue;
    const i = s.grid.idx(x, y);
    if (!s.seen[i]) {
      s.seen[i] = 1;
      s.seenCount++;
    }
  }
}

function senseSites(s: Sim, a: Agent) {
  const vr = vision(a);
  for (const d of s.deposits) {
    if (Math.hypot(a.x - d.x, a.y - d.y) > vr + d.r) continue;
    d.seen = true;
    const has = d.amt > 0;
    const before = a.known.get(d);
    const rep: Report = { has, t: s.tick, first: true };
    a.known.set(d, rep);
    // Radio news goes out the moment an agent sees something new; repeats happen in step().
    if (s.cfg.comm === 'radio' && (!before || !before.first || before.has !== has)) {
      const heard = broadcast(s, a, d, rep);
      if (has && !d.announced) {
        d.announced = true;
        if (!heard) s.unheard++;
        note(
          s, agentLabel(a),
          heard
            ? `radioed ${d.amt} ore at (${d.x},${d.y}). ${heard} in range heard it`
            : `found ${d.amt} ore at (${d.x},${d.y}), but nobody was in radio range`,
          a.role === 'scout' ? 's' : 'h',
        );
      }
    }
    if (!has) continue;
    if (a.role === 'scout' && s.cfg.comm === 'trails' && a.state !== 'recruit' && s.tick - d.lastRecruit > 300) {
      a.state = 'recruit';
      d.lastRecruit = s.tick;
      note(s, agentLabel(a), `found ${d.amt} ore at (${d.x},${d.y}), walking it home as a trail`, 's');
    }
  }
}

/**
 * Send one first-hand report to every agent within radio range. Listeners keep whichever
 * report is newer, and never pass it on. Returns how many listeners learned something new.
 */
function broadcast(s: Sim, a: Agent, d: Deposit, rep: Report): number {
  const r2 = s.cfg.range * s.cfg.range;
  let reached = 0;
  for (const b of s.agents) {
    if (b === a || (b.x - a.x) ** 2 + (b.y - a.y) ** 2 > r2) continue;
    const old = b.known.get(d);
    if (old && old.t >= rep.t) continue;
    if (!old || old.has !== rep.has) reached++;
    b.known.set(d, { has: rep.has, t: rep.t, first: false });
  }
  if (reached) s.pings.push({ x: a.x, y: a.y, t: s.tick });
  return reached;
}

/** Each agent repeats its own sightings on a fixed beat, staggered by id. */
function radioRepeats(s: Sim) {
  for (const a of s.agents) {
    if ((s.tick + a.id) % RADIO_REPEAT) continue;
    for (const [d, rep] of a.known) if (rep.first) broadcast(s, a, d, rep);
  }
  s.pings = s.pings.filter((p) => s.tick - p.t < PING_TICKS);
}

// ---------------------------------------------------------------- movement

function place(s: Sim, a: Agent, x: number, y: number) {
  const old = s.grid.idx(a.x, a.y);
  if (!s.free[old]) s.occ[old] = 0;
  a.x = x;
  a.y = y;
  const now = s.grid.idx(x, y);
  if (!s.free[now]) s.occ[now] = a.id;
  reveal(s, a);
  senseSites(s, a);
}

type MoveResult = { ok: true } | { ok: false; blocker?: Agent };

function tryMove(s: Sim, a: Agent, dx: number, dy: number): MoveResult {
  if (!s.grid.canStep(s.rock, a.x, a.y, dx, dy)) return { ok: false };
  const nx = a.x + dx;
  const ny = a.y + dy;
  const j = s.grid.idx(nx, ny);
  if (!s.free[j] && s.occ[j]) return { ok: false, blocker: s.byId.get(s.occ[j]) };
  place(s, a, nx, ny);
  return { ok: true };
}

function freeNeighbors(s: Sim, a: Agent): [number, number][] {
  const out: [number, number][] = [];
  for (const [dx, dy] of DIRS) {
    if (!s.grid.canStep(s.rock, a.x, a.y, dx, dy)) continue;
    const j = s.grid.idx(a.x + dx, a.y + dy);
    if (!s.free[j] && s.occ[j]) continue;
    out.push([dx, dy]);
  }
  return out;
}

function swapPlaces(s: Sim, a: Agent, b: Agent) {
  const ai = s.grid.idx(a.x, a.y);
  const bi = s.grid.idx(b.x, b.y);
  [a.x, a.y, b.x, b.y] = [b.x, b.y, a.x, a.y];
  if (!s.free[bi]) s.occ[bi] = a.id;
  if (!s.free[ai]) s.occ[ai] = b.id;
  b.blocked = 0;
  b.cd = Math.max(b.cd, 2);
  reveal(s, a); senseSites(s, a);
  reveal(s, b); senseSites(s, b);
}

/** What an agent does when another agent stands in the cell it wants. */
function handleBlocked(s: Sim, a: Agent, blocker: Agent | undefined) {
  a.blocked++;
  const pol = s.cfg.policy;
  if (pol === 1 && a.blocked >= 4) {
    const f = freeNeighbors(s, a);
    if (f.length) {
      const [dx, dy] = f[(s.rand() * f.length) | 0];
      tryMove(s, a, dx, dy);
      a.blocked = 1;
    }
  } else if (pol === 2 && blocker) {
    const pa = rank(a);
    const pb = rank(blocker);
    const [ax, ay] = DIRS[a.heading];
    const [bx, by] = DIRS[blocker.heading];
    const headOn = ax * bx + ay * by < 0;
    if (pa > pb || (pa === pb && headOn && a.id < blocker.id)) {
      swapPlaces(s, a, blocker);
      a.blocked = 0;
    }
  }
}

/** Step downhill on a distance field. Returns 'none' when already at the bottom. */
function navStep(s: Sim, a: Agent, field: Int16Array): 'moved' | 'blocked' | 'none' {
  const cur = field[s.grid.idx(a.x, a.y)];
  const c: { dx: number; dy: number; v: number; r: number }[] = [];
  for (const [dx, dy] of DIRS) {
    if (!s.grid.canStep(s.rock, a.x, a.y, dx, dy)) continue;
    const v = field[s.grid.idx(a.x + dx, a.y + dy)];
    if (v < cur) c.push({ dx, dy, v, r: s.rand() });
  }
  if (!c.length) return 'none';
  c.sort((p, q) => p.v - q.v || p.r - q.r);
  let blocker: Agent | undefined;
  for (const m of c) {
    const res = tryMove(s, a, m.dx, m.dy);
    if (res.ok) {
      a.blocked = 0;
      a.heading = dirIndex(m.dx, m.dy);
      return 'moved';
    }
    blocker ??= res.blocker;
  }
  handleBlocked(s, a, blocker);
  return 'blocked';
}

/** Try headings in the given order of offsets from the current heading. */
function wander(s: Sim, a: Agent, order: number[]): boolean {
  for (const k of order) {
    const h = (a.heading + k + 8) % 8;
    const [dx, dy] = DIRS[h];
    if (tryMove(s, a, dx, dy).ok) {
      a.heading = h;
      a.blocked = 0;
      return true;
    }
  }
  return false;
}

function lay(s: Sim, x: number, y: number, v: number) {
  const i = s.grid.idx(x, y);
  s.ph[i] = Math.min(8, s.ph[i] + v);
}

// ---------------------------------------------------------------- scouts

function actScout(s: Sim, a: Agent) {
  if (a.state === 'recruit') {
    lay(s, a.x, a.y, 2.5);
    if (s.distBase[s.grid.idx(a.x, a.y)] <= 1) {
      a.state = 'explore';
      a.heading = (s.rand() * 8) | 0;
    } else navStep(s, a, s.distBase);
    a.cd = ROLES[a.role].stride;
    return;
  }
  // Score the five forward headings by how much unseen ground lies ahead.
  const opts: { k: number; sc: number }[] = [];
  for (let k = -2; k <= 2; k++) {
    const h = (a.heading + k + 8) % 8;
    const [dx, dy] = DIRS[h];
    if (!s.grid.canStep(s.rock, a.x, a.y, dx, dy)) continue;
    let sc = 0;
    for (let i = 2; i <= 8; i++) {
      const x = a.x + dx * i;
      const y = a.y + dy * i;
      if (!s.grid.inBounds(x, y) || s.rock[s.grid.idx(x, y)]) {
        sc -= 0.4;
        continue;
      }
      if (!s.seen[s.grid.idx(x, y)]) sc += 1;
    }
    sc += s.rand() * 2.2 + (k === 0 ? 1.6 : 0) - Math.abs(k) * 0.3;
    opts.push({ k, sc });
  }
  opts.sort((p, q) => q.sc - p.sc);
  wander(s, a, [...opts.map((o) => o.k), -3, 3, 4]);
  a.cd = ROLES[a.role].stride;
}

// ---------------------------------------------------------------- haulers

function siteField(s: Sim, d: Deposit) {
  return (d.field ??= s.grid.bfs(s.rock, d.x, d.y));
}
const inArea = (a: Agent, d: Deposit) => Math.max(Math.abs(a.x - d.x), Math.abs(a.y - d.y)) <= d.r;

function dropTarget(a: Agent) {
  const d = a.target;
  release(a);
  a.target = null;
  a.lead = null;
  if (d && a.mem === d) a.mem = null;
}

/** Keep a target unless the hauler knows it is empty, by sight or by radio. */
function validTarget(s: Sim, a: Agent): boolean {
  const d = a.target;
  if (!d) return false;
  if (d.amt > 0) return true;
  const near = Math.hypot(a.x - d.x, a.y - d.y) <= vision(a) + d.r;
  if (near || (s.cfg.comm === 'radio' && a.known.get(d)?.has === false)) {
    dropTarget(a);
    return false;
  }
  return true;
}

/** Claims are capped so a whole fleet doesn't pile onto one small deposit. */
const MAX_CLAIMS = 5;

function chooseTarget(s: Sim, a: Agent) {
  if (s.cfg.comm === 'radio') {
    // Only news this hauler has actually heard (or seen) counts.
    let best: Deposit | null = null;
    let bestRep: Report | null = null;
    let bv = Infinity;
    for (const [d, rep] of a.known) {
      if (!rep.has || d.claims >= MAX_CLAIMS) continue;
      const v = s.distBase[s.grid.idx(d.x, d.y)];
      if (v < bv) {
        bv = v;
        best = d;
        bestRep = rep;
      }
    }
    if (best && bestRep) {
      best.claims++;
      a.claim = best;
      a.target = best;
      a.lead = bestRep.first ? null : 'radio';
      return;
    }
  }
  if (a.mem && a.mem.amt > 0) {
    a.target = a.mem;
    a.lead = null;
    return;
  }
  let best: Deposit | null = null;
  let bd = Infinity;
  for (const d of s.deposits) {
    if (d.amt <= 0) continue;
    const dd = Math.hypot(a.x - d.x, a.y - d.y);
    if (dd <= vision(a) + d.r && dd < bd) {
      bd = dd;
      best = d;
    }
  }
  if (best) {
    a.target = best;
    // A hauler that sniffed its way here is still on the trail's lead until it loads up.
    a.lead = a.lead === 'trail' ? 'trail' : null;
  }
}

/** Follow the strongest scent that leads away from base. Clears dead-end trails. */
function followTrail(s: Sim, a: Agent): boolean {
  const cur = s.distBase[s.grid.idx(a.x, a.y)];
  let best: [number, number] | null = null;
  let bv = 0.08;
  for (const [dx, dy] of DIRS) {
    if (!s.grid.canStep(s.rock, a.x, a.y, dx, dy)) continue;
    const j = s.grid.idx(a.x + dx, a.y + dy);
    if (s.distBase[j] > cur && s.ph[j] > bv) {
      bv = s.ph[j];
      best = [dx, dy];
    }
  }
  if (best && s.rand() >= s.cfg.curiosity) {
    const res = tryMove(s, a, best[0], best[1]);
    if (res.ok) {
      a.onTrail = true;
      a.lead = 'trail';
      a.blocked = 0;
      a.heading = dirIndex(best[0], best[1]);
    } else handleBlocked(s, a, res.blocker);
    return true;
  }
  if (!best && a.onTrail) {
    a.onTrail = false;
    a.lead = null;
    for (let y = a.y - 2; y <= a.y + 2; y++) for (let x = a.x - 2; x <= a.x + 2; x++) if (s.grid.inBounds(x, y)) s.ph[s.grid.idx(x, y)] = 0;
  }
  return false;
}

function actHauler(s: Sim, a: Agent) {
  if (a.state === 'mining') {
    const d = a.target;
    if (d && d.amt > 0) {
      const take = Math.min(ROLES[a.role].capacity, d.amt);
      d.amt -= take;
      a.carry = take;
      a.lead = null;
      a.mem = d;
      release(a);
      a.target = null;
      a.state = 'return';
    } else {
      dropTarget(a);
      a.state = 'seek';
    }
    a.cd = 3;
    return;
  }
  if (a.carry) {
    if (s.cfg.comm === 'trails') lay(s, a.x, a.y, 1);
    if (s.distBase[s.grid.idx(a.x, a.y)] <= 1) {
      s.delivered += a.carry;
      a.carry = 0;
      a.state = 'seek';
      a.cd = 2;
      return;
    }
    navStep(s, a, s.distBase);
    a.cd = ROLES[a.role].loadedStride;
    return;
  }
  a.state = 'seek';
  if (!validTarget(s, a)) chooseTarget(s, a);
  if (a.target) {
    if (inArea(a, a.target) || navStep(s, a, siteField(s, a.target)) === 'none') {
      a.state = 'mining';
      a.cd = 5;
      return;
    }
    a.cd = ROLES[a.role].stride;
    return;
  }
  if (s.cfg.comm === 'trails' && followTrail(s, a)) {
    a.cd = ROLES[a.role].stride;
    return;
  }
  if (!a.onTrail) a.lead = null;
  const r = s.rand();
  if (r < 0.5) a.heading = (a.heading + (s.rand() < 0.5 ? 1 : 7)) % 8;
  else if (r < 0.56) a.heading = (s.rand() * 8) | 0;
  wander(s, a, [0, 1, -1, 2, -2, 3, -3, 4]);
  a.cd = ROLES[a.role].stride;
}

/** What each agent type does on its turn. */
const BEHAVIORS: Record<Role, (s: Sim, a: Agent) => void> = {
  scout: actScout,
  hauler: actHauler,
};

// ---------------------------------------------------------------- tick

export function step(s: Sim) {
  if (s.over) return;
  s.tick++;
  for (const e of s.events)
    if (e.t === s.tick) {
      addDeposit(s, e);
      note(s, 'SYS', 'A new deposit surfaced somewhere. The fleet does not know where.', 'w');
    }
  const d = s.cfg.decay;
  for (let i = 0; i < s.ph.length; i++) {
    const v = s.ph[i];
    if (v > 0) s.ph[i] = v * d < 0.02 ? 0 : v * d;
  }
  if (s.cfg.comm === 'radio') radioRepeats(s);
  else if (s.pings.length) s.pings = [];
  // Shuffle the acting order so no agent always moves first.
  const order = s.agents.slice();
  for (let i = order.length - 1; i > 0; i--) {
    const j = (s.rand() * (i + 1)) | 0;
    [order[i], order[j]] = [order[j], order[i]];
  }
  let stuck = 0;
  for (const a of order) {
    s.agentTicks++;
    if (a.blocked > 0) s.waitTicks++;
    if (a.blocked >= 25) stuck++;
    if (--a.cd > 0) continue;
    a.cd = 0;
    BEHAVIORS[a.role](s, a);
  }
  s.stuck = stuck;
  s.peakStuck = Math.max(s.peakStuck, stuck);
  if (s.delivered >= s.quota) s.over = 'win';
  else if (s.tick >= s.limit) s.over = 'lose';
}

/** Run until the mission ends. Used by tests and balance scripts. */
export function runToEnd(s: Sim) {
  while (!s.over) step(s);
  return s;
}

// ---------------------------------------------------------------- scoring

export function stats(s: Sim) {
  return {
    explored: s.seenCount / s.passable,
    waitFrac: s.agentTicks ? s.waitTicks / s.agentTicks : 0,
    timeLeftFrac: (s.limit - s.tick) / s.limit,
  };
}

export function starsFor(s: Sim): number {
  if (s.over !== 'win') return 0;
  const left = stats(s).timeLeftFrac;
  return left >= 0.2 ? 3 : left >= 0.08 ? 2 : 1;
}

/** Plain-language hints on what held the fleet back. */
export function debrief(s: Sim): string[] {
  const { explored, waitFrac } = stats(s);
  const c = s.cfg;
  const tips: string[] = [];
  const scouts = c.crew.scout ?? 0;
  if (c.comm === 'silent' && scouts > 0)
    tips.push('Your scouts found things but had no way to tell anyone. In silent mode they only use up budget.');
  if (explored < 0.4 && s.over === 'lose')
    tips.push(`Only ${Math.round(explored * 100)}% of the map was ever seen. Scouts see 7 cells, haulers 2.`);
  if (c.policy === 0 && s.peakStuck >= 2)
    tips.push('Stubborn agents facing each other never back down. That is a deadlock. Try Priority.');
  else if (waitFrac > 0.2)
    tips.push(`Agents spent ${Math.round(waitFrac * 100)}% of their time waiting on each other. Another right-of-way rule may move them faster.`);
  if (s.over === 'lose' && s.events.length && c.comm !== 'radio')
    tips.push('New deposits surfaced mid-run. A trail only leads to one after a scout walks it home; radio spreads a sighting the moment anyone sees it.');
  if (c.comm === 'radio' && scouts === 0) tips.push('Radio with no scouts only works once a hauler stumbles on something.');
  if (c.comm === 'radio' && s.unheard >= 2)
    tips.push(`${s.unheard} finds were radioed with nobody in range to hear them. A longer radio range reaches more of the fleet.`);
  if (s.over === 'lose' && !tips.length)
    tips.push(`You were ${s.quota - s.delivered} ore short. Try a different mix of scouts and haulers.`);
  if (s.over === 'win' && !tips.length)
    tips.push(
      starsFor(s) < 3
        ? 'Faster is possible. Try a different mix of scouts and haulers, or another way to share news.'
        : s.level.random
          ? 'Clean run. Press Try again for a fresh map and see whether the same rules still hold.'
          : 'Clean run. Try the next mission, where the same rules will break.',
    );
  return tips;
}
