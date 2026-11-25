import { DIRS, Grid, RADIO_COST, TPS, UNREACHED, dirIndex, mulberry32, visionOffsets } from './grid';
import { BASIC_ROLES, FILLER, ROLES, ROLE_LIST } from './roles';
import type {
  Activity, Agent, Config, Deposit, DepositSpec, Field, Level, LogKind, MapBuilder, MomentKind, Report, Role, Settings, Sim,
} from './types';

/** The run report samples ore delivered every this many ticks. */
export const TRACE_EVERY = 10;

/** Agents repeat their radio news every this many ticks. */
export const RADIO_REPEAT = 10;
/** How long a broadcast ring stays on the map, in ticks. */
export const PING_TICKS = 8;
/** A route is replanned at most this often while the map keeps changing, unless it leads nowhere. */
const REPLAN_TICKS = 15;
/** Scent this strong at a find means someone walked it home recently, so a scout leaves it be. */
const FRESH_TRAIL = 1.5;
/** A scout does not walk the same find home twice within this many ticks. */
const REWALK_TICKS = 300;
/** A beacon that finds no way outward for this many turns plants where it is. */
const BEACON_PATIENCE = 30;

/** Map the 0..100 trail-memory slider to a per-tick scent multiplier (half-life about 4.6 s to 139 s). */
export const decayOf = (memory: number) => 0.985 + (memory / 100) * 0.0145;

export const vision = (a: Agent) => ROLES[a.role].vision;
/** Budget slots left for agents once radio is paid for. */
export const fleetSize = (s: Sim) => s.level.budget - (s.cfg.comm === 'radio' ? RADIO_COST : 0);
export const agentLabel = (a: Agent) => ROLES[a.role].letter + a.n;
/** Agent types this mission lets the player field. */
export const rolesOf = (level: Level) => level.roles ?? BASIC_ROLES;
/** Loaded haulers outrank empty haulers, which outrank scouts and beacons. */
const rank = (a: Agent) => (a.carry ? 2 : 0) + ROLES[a.role].rank;
const planted = (a: Agent) => a.role === 'beacon' && a.state === 'planted';

/**
 * How many agents of each type the budget pays for. Non-filler types are clamped so at least
 * one filler (hauler) always fits; the filler takes whatever budget is left.
 */
export function fleetPlan(s: Sim): Record<Role, number> {
  let left = fleetSize(s) - ROLES[FILLER].cost;
  const allowed = rolesOf(s.level);
  const plan = {} as Record<Role, number>;
  for (const def of ROLE_LIST) {
    if (def.role === FILLER) continue;
    const want = allowed.includes(def.role) ? Math.max(0, Math.floor(s.cfg.crew[def.role] ?? 0)) : 0;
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
  const rubble = new Uint16Array(grid.size);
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
    rubble(x0, y0, x1, y1, work) {
      fill(x0, y0, x1, y1, 2);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (grid.inBounds(x, y)) rubble[grid.idx(x, y)] = work;
    },
    nearDep(x, y, d) { return specs.some((s) => Math.hypot(s.x - x, s.y - y) < d); },
    reach() { return grid.bfs(rock, g.base.x, g.base.y); },
  };
  level.build(g);
  g.clearBase();
  for (const d of [...specs, ...(level.events ?? [])]) g.carve(d.x - d.r - 1, d.y - d.r - 1, d.x + d.r + 1, d.y + d.r + 1);

  // Nobody has seen any rock yet, so every in-bounds step looks open.
  const knownRock = new Uint8Array(grid.size);
  const moves = new Uint8Array(grid.size);
  for (let y = 0; y < grid.h; y++) for (let x = 0; x < grid.w; x++) moves[grid.idx(x, y)] = grid.moveBits(knownRock, x, y);
  // Carving (around the base and deposits) may have cut into rubble: only cells still marked 2 keep it.
  const rubbleCells: number[] = [];
  for (let i = 0; i < grid.size; i++) {
    if (rock[i] !== 2) rubble[i] = 0;
    else if (!rubble[i]) rock[i] = 1;
    else rubbleCells.push(i);
  }

  const s: Sim = {
    level,
    seed,
    startCfg: settingsOf({ ...cfg, ...level.fixed }),
    changes: 0,
    trace: {
      delivered: [0], moments: [], deposits: [], activity: { search: 0, lead: 0, ore: 0, dig: 0, wait: 0 },
      dug: 0, dugThrough: 0, cleared: 0,
    },
    cfg: { ...cfg, crew: { ...cfg.crew }, ...level.fixed },
    grid,
    rand,
    rock,
    knownRock,
    moves,
    mapV: 0,
    home: null,
    homeDig: null,
    hasRubble: rubbleCells.length > 0,
    rubble,
    rubble0: rubble.slice(),
    seenWork: new Uint16Array(grid.size),
    rubbleCells,
    knownSolid: new Uint8Array(grid.size),
    digMoves: moves.slice(),
    digCost: new Uint16Array(grid.size),
    digCostV: '',
    digV: 0,
    routes: new Map(),
    frontier: -1,
    frontierT: -1,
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
  const id = s.deposits.length + 1;
  s.deposits.push({ ...d, id, amt0: d.amt, dots, seen: false, announced: false, field: null, digField: null });
  s.trace.deposits.push({
    id, x: d.x, y: d.y, amt0: d.amt, surfaced: s.tick, seen: -1, seenBy: '', known: -1, knownHow: '',
    firstOre: -1, emptied: -1, delivered: 0,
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

// ---------------------------------------------------------------- run history, for the report

function moment(s: Sim, kind: MomentKind, text: string) {
  s.trace.moments.push({ t: s.tick, kind, text });
}

/** The first time any hauler knows a deposit has ore: the moment news of it became useful. */
function markKnown(s: Sim, d: Deposit, how: 'saw it' | 'radio' | 'trail') {
  const tr = s.trace.deposits[d.id - 1];
  if (tr.known >= 0) return;
  tr.known = s.tick;
  tr.knownHow = how;
  moment(s, 'known', how === 'trail'
    ? `A hauler followed a trail to (${d.x},${d.y})`
    : how === 'radio'
    ? `A hauler heard about (${d.x},${d.y}) on the radio`
    : `A hauler saw the ore at (${d.x},${d.y}) for itself`);
}

function activityOf(s: Sim, a: Agent): Activity {
  if (s.tick - a.lastDig <= ROLES[a.role].loadedStride) return 'dig';
  if (a.blocked > 0) return 'wait';
  if (a.carry || a.state === 'mining') return 'ore';
  if (a.target || a.lead) return 'lead';
  return 'search';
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

/** The player-set part of a config, as saved between runs. */
export function settingsOf(c: Config): Settings {
  const { decay: _, ...rest } = c;
  return { ...rest, crew: { ...c.crew } };
}

/** Saved settings laid over a mission's defaults, so settings added later still get a value. */
export function withDefaults(level: Level, saved?: Partial<Settings>): Config {
  const d = level.defaults;
  const st: Settings = { ...d, ...saved, crew: { ...d.crew, ...saved?.crew }, ...level.fixed };
  return { ...st, decay: decayOf(st.memory) };
}

/** True when every setting matches the mission's defaults. */
export function atDefaults(s: Sim): boolean {
  const d = s.level.defaults;
  const c = s.cfg;
  const keys = Object.keys(d) as (keyof Settings)[];
  return keys.every((k) =>
    k === 'crew' ? ROLE_LIST.every((r) => (c.crew[r.role] ?? 0) === (d.crew[r.role] ?? 0) || r.role === FILLER) : c[k] === d[k],
  );
}

/** Change rules mid-run. The fleet is rebuilt to match the new budget split. */
export function applyConfig(s: Sim, patch: Partial<Config>) {
  Object.assign(s.cfg, patch, s.level.fixed);
  if (patch.crew) s.cfg.crew = { ...patch.crew };
  if (patch.memory !== undefined) s.cfg.decay = decayOf(patch.memory);
  syncFleet(s);
  if (s.tick === 0) s.startCfg = settingsOf(s.cfg);
  else s.changes++;
}

const START_STATE: Record<Role, Agent['state']> = { scout: 'explore', hauler: 'seek', beacon: 'deploy' };

function spawn(s: Sim, role: Role): Agent {
  const x = s.base.x + ((s.rand() * 3) | 0) - 1;
  const y = s.base.y + ((s.rand() * 3) | 0) - 1;
  const a: Agent = {
    id: s.nextId++, role, n: ++s.counters[role], x, y, rx: x, ry: y,
    heading: (s.rand() * 8) | 0, state: START_STATE[role],
    carry: 0, cd: 0, target: null, mem: null, claim: null, blocked: 0, idle: 0, dug: 0, lastDig: -1e9,
    post: role === 'beacon' ? { ...s.base } : null, onTrail: false,
    lead: null, known: new Map(),
  };
  s.agents.push(a);
  s.byId.set(a.id, a);
  reveal(s, a);
  return a;
}

function removeAgent(s: Sim, a: Agent) {
  a.claim = null;
  const i = s.grid.idx(a.x, a.y);
  if (!s.free[i] && s.occ[i] === a.id) s.occ[i] = 0;
  s.agents.splice(s.agents.indexOf(a), 1);
  s.byId.delete(a.id);
}

// ---------------------------------------------------------------- perception

function reveal(s: Sim, a: Agent) {
  const { grid } = s;
  for (const [dx, dy] of visionOffsets(vision(a))) {
    const x = a.x + dx;
    const y = a.y + dy;
    if (!grid.inBounds(x, y)) continue;
    const i = grid.idx(x, y);
    if (s.seen[i]) continue;
    s.seen[i] = 1;
    s.seenCount++;
    if (s.rock[i]) learnRock(s, x, y);
  }
}

/**
 * The fleet now knows (x, y) is rock or rubble: steps into it, and diagonals past it, come off the
 * known map. Rubble stays on the map for haulers willing to dig, at a cost.
 */
function learnRock(s: Sim, x: number, y: number) {
  const i = s.grid.idx(x, y);
  s.knownRock[i] = 1;
  if (s.rock[i] === 2) {
    s.seenWork[i] = s.rubble[i];
    s.digV++;
  } else s.knownSolid[i] = 1;
  remapAround(s, x, y);
}

/** Work out the legal steps again around a cell whose known state changed. */
function remapAround(s: Sim, x: number, y: number) {
  const { grid } = s;
  for (let yy = y - 1; yy <= y + 1; yy++)
    for (let xx = x - 1; xx <= x + 1; xx++)
      if (grid.inBounds(xx, yy)) {
        const j = grid.idx(xx, yy);
        s.moves[j] = grid.moveBits(s.knownRock, xx, yy);
        if (s.hasRubble) s.digMoves[j] = grid.digBits(s.knownRock, s.knownSolid, xx, yy);
      }
  s.mapV++;
}

function senseSites(s: Sim, a: Agent) {
  const vr = vision(a);
  for (const d of s.deposits) {
    if (Math.hypot(a.x - d.x, a.y - d.y) > vr + d.r) continue;
    const has = d.amt > 0;
    if (!d.seen) {
      d.seen = true;
      const tr = s.trace.deposits[d.id - 1];
      tr.seen = s.tick;
      tr.seenBy = agentLabel(a);
      moment(s, 'found', `${agentLabel(a)} spotted ${d.amt0} ore at (${d.x},${d.y})`);
    }
    if (has && a.role === 'hauler') markKnown(s, d, a.lead === 'trail' ? 'trail' : 'saw it');
    const before = a.known.get(d);
    const rep: Report = { has, t: s.tick, first: true, hop: 0, walked: before?.walked };
    a.known.set(d, rep);
    // Radio news goes out the moment an agent sees something new; repeats happen in step().
    if (s.cfg.comm === 'radio' && (!before || !before.first || before.has !== has)) {
      const heard = broadcast(s, a, d, rep, 0);
      if (has && !d.announced) {
        d.announced = true;
        if (!heard) s.unheard++;
        note(
          s, agentLabel(a),
          heard
            ? `radioed ${d.amt} ore at (${d.x},${d.y}). ${heard} in range heard it`
            : `found ${d.amt} ore at (${d.x},${d.y}), but nobody was in radio range`,
          a.role === 'hauler' ? 'h' : a.role === 'beacon' ? 'b' : 's',
        );
      }
    }
    // On trails, a scout that spots ore goes to it first, so the trail it lays starts at the ore.
    if (
      has && a.role === 'scout' && s.cfg.comm === 'trails' && a.state === 'explore' &&
      s.tick - (rep.walked ?? -1e9) > REWALK_TICKS
    ) {
      a.state = 'verify';
      a.target = d;
    }
  }
}

/**
 * Send one report to every agent within radio range of the sender. Listeners keep whichever
 * report is newer, and store how many times it has been passed on. Returns how many learned something new.
 */
function broadcast(s: Sim, a: Agent, d: Deposit, rep: Report, hop: number): number {
  const r2 = s.cfg.range * s.cfg.range;
  let reached = 0;
  for (const b of s.agents) {
    if (b === a || (b.x - a.x) ** 2 + (b.y - a.y) ** 2 > r2) continue;
    const old = b.known.get(d);
    if (old && old.t >= rep.t) continue;
    if (!old || old.has !== rep.has) reached++;
    b.known.set(d, { has: rep.has, t: rep.t, first: false, hop, walked: old?.walked });
    if (rep.has && b.role === 'hauler') markKnown(s, d, 'radio');
  }
  if (reached) s.pings.push({ x: a.x, y: a.y, t: s.tick });
  return reached;
}

/**
 * Each agent repeats its own sightings on a fixed beat, staggered by id. News it only heard is
 * passed on while the relay-hop limit allows. Planted beacons pass on everything without using a hop.
 */
function radioRepeats(s: Sim) {
  for (const a of s.agents) {
    if ((s.tick + a.id) % RADIO_REPEAT) continue;
    const relay = planted(a);
    for (const [d, rep] of a.known) {
      if (rep.first) broadcast(s, a, d, rep, 0);
      else if (relay) broadcast(s, a, d, rep, rep.hop);
      else if (rep.hop < s.cfg.hops) broadcast(s, a, d, rep, rep.hop + 1);
    }
  }
  s.pings = s.pings.filter((p) => s.tick - p.t < PING_TICKS);
}

// ---------------------------------------------------------------- routes

/**
 * A route planned over the known map, replanned when the fleet has since found rock. A route for a
 * hauler willing to dig may pass through rubble, at a cost that depends on the dig rule.
 */
function plan(s: Sim, f: Field | null, x: number, y: number, force: boolean, dig = false): Field {
  const v = dig ? s.mapV + s.digV : s.mapV;
  if (f && (f.v === v || (!force && s.tick - f.t < REPLAN_TICKS))) return f;
  const out = dig ? s.grid.costMoves(s.digMoves, digCosts(s), x, y, f?.f) : s.grid.bfsMoves(s.moves, x, y, f?.f);
  return { f: out, v, t: s.tick };
}

/** One turn of digging counts as this many steps when a hauler weighs a route through rubble. */
export const DIG_WEIGHT = 1;
/** Rubble a hauler digs on one trip before it gives up and goes around, unless the mission says otherwise. */
export const DIG_PATIENCE = 8;

/**
 * What each known rubble cell costs a hauler planning a route. Under Own line every rubble cell
 * costs what it started with, whatever others have dug. Under Follow the work it costs what is left,
 * so ground others have dug into is cheaper, and later haulers converge on it.
 */
function digCosts(s: Sim): Uint16Array {
  const key = `${s.digV}:${s.mapV}:${s.cfg.dig}`;
  if (s.digCostV === key) return s.digCost;
  s.digCostV = key;
  for (const i of s.rubbleCells) {
    const left = s.seenWork[i];
    s.digCost[i] = !left ? 0 : Math.round(DIG_WEIGHT * (s.cfg.dig === 2 ? left : s.rubble0[i]));
  }
  return s.digCost;
}

const canDig = (s: Sim, a: Agent) =>
  s.hasRubble && s.cfg.dig > 0 && a.role === 'hauler' && a.dug < (s.level.patience ?? DIG_PATIENCE);

const homeField = (s: Sim, force = false, dig = false) =>
  dig
    ? (s.homeDig = plan(s, s.homeDig, s.base.x, s.base.y, force, true))
    : (s.home = plan(s, s.home, s.base.x, s.base.y, force));
const siteField = (s: Sim, d: Deposit, force = false, dig = false) =>
  dig ? (d.digField = plan(s, d.digField, d.x, d.y, force, true)) : (d.field = plan(s, d.field, d.x, d.y, force));

const atBase = (s: Sim, a: Agent) => Math.max(Math.abs(a.x - s.base.x), Math.abs(a.y - s.base.y)) <= 1;
const inArea = (a: Agent, d: Deposit) => Math.max(Math.abs(a.x - d.x), Math.abs(a.y - d.y)) <= d.r;

/**
 * One step along a planned route. When the route runs into rock the fleet has found since it was
 * planned, it is replanned and tried again.
 */
function travel(s: Sim, a: Agent, route: (force: boolean, dig: boolean) => Field): 'moved' | 'blocked' | 'none' {
  const dig = canDig(s, a);
  const res = navStep(s, a, route(false, dig).f, dig);
  return res === 'none' ? navStep(s, a, route(true, dig).f, dig) : res;
}
const goHome = (s: Sim, a: Agent) => travel(s, a, (force, dig) => homeField(s, force, dig));
const goTo = (s: Sim, a: Agent, d: Deposit) => travel(s, a, (force, dig) => siteField(s, d, force, dig));

// ---------------------------------------------------------------- digging

/** A step an agent willing to dig may take: into anything but solid rock, never cutting a corner. */
function canDigStep(s: Sim, x: number, y: number, dx: number, dy: number): boolean {
  const nx = x + dx;
  const ny = y + dy;
  const { grid, rock } = s;
  if (!grid.inBounds(nx, ny) || rock[grid.idx(nx, ny)] === 1) return false;
  if (dx && dy && (rock[grid.idx(nx, y)] || rock[grid.idx(x, ny)])) return false;
  return true;
}

/**
 * One turn of digging at rubble cell i. The work stays in the ground: whoever comes next finds the
 * rubble that much thinner. This is the game's clearest stigmergy, work that changes the
 * environment and so steers later work.
 */
function digAt(s: Sim, a: Agent, i: number) {
  const x = i % s.grid.w;
  const y = (i / s.grid.w) | 0;
  if (!s.trace.dug) moment(s, 'dug', `${agentLabel(a)} started digging into the rubble at (${x},${y})`);
  s.rubble[i]--;
  s.seenWork[i] = s.rubble[i];
  s.digV++;
  s.trace.dug++;
  a.dug++;
  a.lastDig = s.tick;
  if (!s.rubble[i]) clearRubble(s, a, i, x, y);
}

/** A rubble cell is dug out: it becomes open ground for everyone. */
function clearRubble(s: Sim, a: Agent, i: number, x: number, y: number) {
  s.rock[i] = 0;
  s.knownRock[i] = 0;
  s.seenWork[i] = 0;
  s.trace.cleared++;
  s.trace.dugThrough += s.rubble0[i];
  s.terrainV++;
  remapAround(s, x, y);
  // Did this open a shorter way to any deposit? The report marks the moment a tunnel breaks through.
  const before = s.distBase;
  s.distBase = s.grid.bfs(s.rock, s.base.x, s.base.y);
  let best: { d: Deposit; from: number; to: number } | null = null;
  for (const d of s.deposits) {
    const j = s.grid.idx(d.x, d.y);
    const from = before[j];
    const to = s.distBase[j];
    if (to < from && from - to >= 6 && (!best || from - to > best.from - best.to)) best = { d, from, to };
  }
  if (best) {
    const { d, from, to } = best;
    const was = from >= UNREACHED ? 'with no way through before' : `down from ${from}`;
    moment(s, 'opened', `${agentLabel(a)} broke through at (${x},${y}): the walk to (${d.x},${d.y}) is now ${to} steps, ${was}`);
    note(s, agentLabel(a), `broke through the rubble at (${x},${y})`, 'h');
  }
}

// ---------------------------------------------------------------- movement

function place(s: Sim, a: Agent, x: number, y: number) {
  const old = s.grid.idx(a.x, a.y);
  if (!s.free[old] && s.occ[old] === a.id) s.occ[old] = 0;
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

/**
 * Step downhill on a distance field. Returns 'none' when no neighbor is lower. An agent willing to
 * dig that wants to step into rubble digs at it instead, and counts that as progress.
 */
function navStep(s: Sim, a: Agent, field: Int16Array, dig = false): 'moved' | 'blocked' | 'none' {
  const cur = field[s.grid.idx(a.x, a.y)];
  const c: { dx: number; dy: number; v: number; r: number }[] = [];
  for (const [dx, dy] of DIRS) {
    if (!(dig ? canDigStep(s, a.x, a.y, dx, dy) : s.grid.canStep(s.rock, a.x, a.y, dx, dy))) continue;
    const v = field[s.grid.idx(a.x + dx, a.y + dy)];
    if (v < cur) c.push({ dx, dy, v, r: s.rand() });
  }
  if (!c.length) return 'none';
  c.sort((p, q) => p.v - q.v || p.r - q.r);
  let blocker: Agent | undefined;
  for (const m of c) {
    const j = s.grid.idx(a.x + m.dx, a.y + m.dy);
    if (s.rock[j] === 2) {
      digAt(s, a, j);
      a.blocked = 0;
      a.heading = dirIndex(m.dx, m.dy);
      return 'moved';
    }
    const res = tryMove(s, a, m.dx, m.dy);
    if (res.ok) {
      a.blocked = 0;
      a.heading = dirIndex(m.dx, m.dy);
      return 'moved';
    }
    blocker ??= res.blocker;
  }
  // In a tunnel, an agent that has turned back still faces the rubble it was digging. Face the way
  // it wants to go, so right of way sees two agents meeting head-on.
  if (s.hasRubble) a.heading = dirIndex(c[0].dx, c[0].dy);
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
  a.cd = ROLES[a.role].stride;
  if (a.state === 'recruit') {
    lay(s, a.x, a.y, 2.5);
    if (atBase(s, a)) {
      a.state = 'explore';
      a.heading = (s.rand() * 8) | 0;
    } else goHome(s, a);
    return;
  }
  if (a.state === 'verify') {
    const d = a.target;
    const rep = d && a.known.get(d);
    if (!d || !rep?.has || s.cfg.comm !== 'trails') {
      a.state = 'explore';
      a.target = null;
      return;
    }
    if (!inArea(a, d)) {
      if (goTo(s, a, d) === 'none') {
        a.state = 'explore';
        a.target = null;
      }
      return;
    }
    // At the ore. A strong scent here means someone already walked it home; otherwise lay one.
    a.target = null;
    rep.walked = s.tick;
    if (s.ph[s.grid.idx(a.x, a.y)] >= FRESH_TRAIL) {
      a.state = 'explore';
      return;
    }
    a.state = 'recruit';
    lay(s, a.x, a.y, 2.5);
    moment(s, 'trail', `${agentLabel(a)} started a trail home from (${d.x},${d.y})`);
    note(s, agentLabel(a), `reached ${d.amt} ore at (${d.x},${d.y}), walking it home as a trail`, 's');
    return;
  }
  wander(s, a, outlook(s, a));
}

/** The five forward headings, best first, scored by how much unseen ground lies ahead. */
function outlook(s: Sim, a: Agent): number[] {
  const opts: { k: number; sc: number }[] = [];
  for (let k = -2; k <= 2; k++) {
    const h = (a.heading + k + 8) % 8;
    const [dx, dy] = DIRS[h];
    if (!s.grid.canStep(s.rock, a.x, a.y, dx, dy)) continue;
    let sc = 0;
    for (let i = 2; i <= 8; i++) {
      const x = a.x + dx * i;
      const y = a.y + dy * i;
      if (!s.grid.inBounds(x, y) || s.knownRock[s.grid.idx(x, y)]) {
        sc -= 0.4;
        continue;
      }
      if (!s.seen[s.grid.idx(x, y)]) sc += 1;
    }
    sc += s.rand() * 2.2 + (k === 0 ? 1.6 : 0) - Math.abs(k) * 0.3;
    opts.push({ k, sc });
  }
  opts.sort((p, q) => q.sc - p.sc);
  return [...opts.map((o) => o.k), -3, 3, 4];
}

// ---------------------------------------------------------------- beacons

/**
 * A beacon heads for the farthest find it has heard of, or else the farthest ground the fleet has
 * seen. It plants itself once it is `spacing` cells past the last planted beacon it walked by (or the
 * base). Planted, it stands aside so others can pass, and relays radio.
 */
function actBeacon(s: Sim, a: Agent) {
  if (a.state === 'planted') {
    a.cd = RADIO_REPEAT;
    return;
  }
  a.cd = ROLES[a.role].stride;
  // Any planted beacon in sight that is farther out than its current post becomes the new post.
  const home = homeField(s).f;
  const vr = vision(a);
  for (const b of s.agents) {
    if (!planted(b) || Math.hypot(b.x - a.x, b.y - a.y) > vr) continue;
    const post = a.post ?? s.base;
    if (home[s.grid.idx(b.x, b.y)] > home[s.grid.idx(post.x, post.y)]) a.post = { x: b.x, y: b.y };
  }
  const post = a.post ?? s.base;
  const far = Math.hypot(a.x - post.x, a.y - post.y) >= s.cfg.spacing;
  const crowded = s.agents.some((b) => planted(b) && Math.hypot(b.x - a.x, b.y - a.y) <= vr);
  if ((far && !crowded) || a.idle >= BEACON_PATIENCE) {
    plant(s, a);
    return;
  }
  const goal = beaconGoal(s, a);
  const res = goal < 0 ? 'none' : travel(s, a, (force) => cellField(s, goal, force));
  if (res === 'moved') a.idle = 0;
  else if (res === 'blocked') a.idle++;
  // Already as far out as anything it knows of: wait here for the fleet to find more.
  else a.idle += 0.25;
}

/** Where a deploying beacon walks to, as a cell index, or -1 if nowhere is farther out. */
function beaconGoal(s: Sim, a: Agent): number {
  const home = homeField(s).f;
  let best = -1;
  let bv = home[s.grid.idx(a.x, a.y)];
  for (const [d, rep] of a.known) {
    const i = s.grid.idx(d.x, d.y);
    if (rep.has && home[i] < UNREACHED && home[i] > bv) {
      bv = home[i];
      best = i;
    }
  }
  if (best >= 0) return best;
  // No news to walk toward: the farthest open ground the fleet has seen, found once per tick.
  if (s.frontierT !== s.tick) {
    s.frontierT = s.tick;
    s.frontier = -1;
    let fv = 0;
    for (let i = 0; i < s.grid.size; i++)
      if (s.seen[i] && !s.knownRock[i] && home[i] < UNREACHED && home[i] > fv) {
        fv = home[i];
        s.frontier = i;
      }
  }
  return s.frontier >= 0 && home[s.frontier] > bv ? s.frontier : -1;
}

/** A route to any cell, kept for a while since several beacons often share a goal. */
function cellField(s: Sim, i: number, force: boolean): Field {
  const f = plan(s, s.routes.get(i) ?? null, i % s.grid.w, (i / s.grid.w) | 0, force);
  if (s.routes.size > 12 && !s.routes.has(i)) s.routes.clear();
  s.routes.set(i, f);
  return f;
}

function plant(s: Sim, a: Agent) {
  a.state = 'planted';
  a.cd = RADIO_REPEAT;
  const i = s.grid.idx(a.x, a.y);
  if (s.occ[i] === a.id) s.occ[i] = 0;
  note(s, agentLabel(a), `planted at (${a.x},${a.y})`, 'b');
  moment(s, 'planted', `${agentLabel(a)} planted at (${a.x},${a.y})`);
}

// ---------------------------------------------------------------- haulers

function dropTarget(a: Agent) {
  const d = a.target;
  a.claim = null;
  a.target = null;
  a.lead = null;
  a.dug = 0;
  if (d && a.mem === d) a.mem = null;
}

/** Keep a target unless the hauler knows it is empty, by sight or by radio. */
function validTarget(a: Agent): boolean {
  const d = a.target;
  if (!d) return false;
  if (a.known.get(d)?.has === false) {
    dropTarget(a);
    return false;
  }
  return true;
}

/** Haulers stop heading to a deposit once they hear this many others say they are going there. */
const MAX_CLAIMS = 5;

/** How many other haulers within radio range have said they are heading to this deposit. */
function claimsHeard(s: Sim, a: Agent, d: Deposit) {
  const r2 = s.cfg.range * s.cfg.range;
  let n = 0;
  for (const b of s.agents) if (b !== a && b.claim === d && (b.x - a.x) ** 2 + (b.y - a.y) ** 2 <= r2) n++;
  return n;
}

function chooseTarget(s: Sim, a: Agent) {
  if (s.cfg.comm === 'radio') {
    // Only news this hauler has actually heard (or seen) counts, ranked by its own route home.
    const home = homeField(s, false, canDig(s, a)).f;
    let best: Deposit | null = null;
    let bestRep: Report | null = null;
    let bv = Infinity;
    for (const [d, rep] of a.known) {
      if (!rep.has) continue;
      const v = home[s.grid.idx(d.x, d.y)];
      if (v < bv && claimsHeard(s, a, d) < MAX_CLAIMS) {
        bv = v;
        best = d;
        bestRep = rep;
      }
    }
    if (best && bestRep) {
      a.claim = best;
      a.target = best;
      a.lead = bestRep.first ? null : 'radio';
      return;
    }
  }
  // Back to the deposit it last loaded from, unless it has since learned that one is empty.
  if (a.mem && a.known.get(a.mem)?.has !== false) {
    a.target = a.mem;
    a.lead = null;
    return;
  }
  // Look around first, so anything it picks by sight is also in what it knows.
  senseSites(s, a);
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
  const home = homeField(s).f;
  const cur = home[s.grid.idx(a.x, a.y)];
  let best: [number, number] | null = null;
  let bv = 0.08;
  for (const [dx, dy] of DIRS) {
    if (!s.grid.canStep(s.rock, a.x, a.y, dx, dy)) continue;
    const j = s.grid.idx(a.x + dx, a.y + dy);
    if (home[j] > cur && s.ph[j] > bv) {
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
      if (!d.amt) {
        s.trace.deposits[d.id - 1].emptied = s.tick;
        moment(s, 'emptied', `The deposit at (${d.x},${d.y}) ran out`);
      }
      a.lead = null;
      a.mem = d;
      a.claim = null;
      a.target = null;
      a.state = 'return';
      // It is standing at the deposit, so it sees how much is left.
      a.known.set(d, { has: d.amt > 0, t: s.tick, first: true, hop: 0 });
    } else {
      if (d) a.known.set(d, { has: false, t: s.tick, first: true, hop: 0 });
      dropTarget(a);
      a.state = 'seek';
    }
    a.cd = 3;
    return;
  }
  if (a.carry) {
    if (s.cfg.comm === 'trails') lay(s, a.x, a.y, 1);
    if (atBase(s, a)) {
      s.delivered += a.carry;
      if (a.mem) {
        const tr = s.trace.deposits[a.mem.id - 1];
        if (tr.firstOre < 0) {
          tr.firstOre = s.tick;
          moment(s, 'first-ore', `First ore home from (${tr.x},${tr.y})`);
        }
        tr.delivered += a.carry;
      }
      a.carry = 0;
      a.dug = 0;
      a.state = 'seek';
      a.cd = 2;
      return;
    }
    goHome(s, a);
    a.cd = ROLES[a.role].loadedStride;
    return;
  }
  a.state = 'seek';
  if (!validTarget(a)) chooseTarget(s, a);
  if (a.target) {
    if (inArea(a, a.target)) {
      a.state = 'mining';
      a.dug = 0;
      a.cd = 5;
      return;
    }
    if (goTo(s, a, a.target) === 'none') dropTarget(a);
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
  beacon: actBeacon,
};

// ---------------------------------------------------------------- tick

export function step(s: Sim) {
  if (s.over) return;
  s.tick++;
  for (const e of s.events)
    if (e.t === s.tick) {
      addDeposit(s, e);
      moment(s, 'surfaced', `A new deposit of ${e.amt} ore surfaced at (${e.x},${e.y})`);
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
    if (a.role === 'hauler') s.trace.activity[activityOf(s, a)]++;
    if (--a.cd > 0) continue;
    a.cd = 0;
    BEHAVIORS[a.role](s, a);
  }
  if (stuck >= 2 && s.peakStuck < 2) moment(s, 'deadlock', `${stuck} agents stuck facing each other`);
  s.stuck = stuck;
  s.peakStuck = Math.max(s.peakStuck, stuck);
  if (s.delivered >= s.quota) s.over = 'win';
  else if (s.tick >= s.limit) s.over = 'lose';
  if (s.tick % TRACE_EVERY === 0 || s.over) s.trace.delivered[Math.ceil(s.tick / TRACE_EVERY)] = s.delivered;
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
  const beacons = c.crew.beacon ?? 0;
  const offersBeacons = rolesOf(s.level).includes('beacon');
  if (c.comm === 'silent' && scouts > 0)
    tips.push('Your scouts found things but had no way to tell anyone. In silent mode they only use up budget.');
  if (beacons > 0 && c.comm !== 'radio') tips.push('Beacons only relay radio. Without radio they just stand there.');
  if (beacons > 0 && c.comm === 'radio' && c.spacing > c.range)
    tips.push(`Beacons planted ${c.spacing} cells apart, but radios only reach ${c.range}. Each beacon was out of earshot of the last, so news could not hop along the chain.`);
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
  if (s.over === 'lose' && offersBeacons && c.comm === 'radio' && c.hops === 0 && beacons === 0)
    tips.push('News from far away never made it back. Let agents pass on what they hear (relay hops), or plant beacons to carry it.');
  if (s.hasRubble && s.over === 'lose') {
    const tr = s.trace;
    if (c.dig === 0) tips.push('Every trip to the far side went the long way round. Let haulers dig: no single hauler can get through, but dug ground stays dug.');
    else if (c.dig === 1 && tr.dug > tr.dugThrough)
      tips.push(`${tr.dug - tr.dugThrough} turns of digging went into hollows nobody finished. Under Follow the work, haulers choose rubble others have already dug into, so the work adds up in one place.`);
  }
  if (s.over === 'lose' && !tips.length)
    tips.push(`You were ${s.quota - s.delivered} ore short. Try a different mix of agents.`);
  if (s.over === 'win' && !tips.length)
    tips.push(
      starsFor(s) < 3
        ? 'Faster is possible. Try a different mix of agents, or another way to share news.'
        : s.level.random
          ? 'Clean run. Press Try again for a fresh map and see whether the same rules still hold.'
          : 'Clean run. Try the next mission, where the same rules will break.',
    );
  return tips;
}
