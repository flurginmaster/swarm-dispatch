import type { Grid, MapSize } from './grid';

export type Role = 'scout' | 'hauler' | 'beacon';
export type Comm = 'silent' | 'trails' | 'radio';
/** 0 = Stubborn, 1 = Shuffle, 2 = Priority */
export type Policy = 0 | 1 | 2;
/** How haulers treat rubble. 0 = Never dig, 1 = Own line (ignore what others dug), 2 = Follow the work (prefer rubble others dug into). */
export type Dig = 0 | 1 | 2;
export type AgentState = 'explore' | 'verify' | 'recruit' | 'seek' | 'mining' | 'return' | 'deploy' | 'planted';
export type Outcome = 'win' | 'lose' | null;
export type LogKind = 's' | 'h' | 'w' | 'g' | 'b';

/** How many of each non-filler agent type to field. The filler type (haulers) takes the rest of the budget. */
export type Crew = Partial<Record<Role, number>>;

export interface Config {
  comm: Comm;
  crew: Crew;
  /** 0..1, chance a hauler ignores a trail lead. */
  curiosity: number;
  policy: Policy;
  /** 0..100, slider value for how long scent lasts. */
  memory: number;
  /** Per-tick multiplier applied to scent, derived from memory. */
  decay: number;
  /** Radio range in cells. Only agents this close to the sender hear a message. */
  range: number;
  /** How many times radio news may be passed on by agents who only heard it. Beacons relay without using a hop. */
  hops: number;
  /** Beacons plant themselves at least this many cells from the base and from every beacon they can hear. */
  spacing: number;
  /** Whether haulers dig through rubble, and whether they respond to digging others have done. */
  dig: Dig;
}

/** The player-set part of a config: what the controls change and what is saved between runs. */
export type Settings = Omit<Config, 'decay'>;

/** What one agent believes about one deposit. */
export interface Report {
  /** Ore was there when last seen. */
  has: boolean;
  /** Tick of the sighting. Newer reports replace older ones. */
  t: number;
  /** Seen with its own eyes, rather than heard on the radio. */
  first: boolean;
  /** How many times the news was passed on before it reached this agent. 0 means heard from the eyewitness. */
  hop: number;
  /** For scouts: the tick it last walked this find home as a trail. */
  walked?: number;
}

export type Lead = 'trail' | 'radio' | null;

export interface Ping {
  x: number;
  y: number;
  t: number;
}

/** A distance field toward one goal, planned over the ground the fleet has seen. */
export interface Field {
  f: Int16Array;
  /** Map version it was planned on. */
  v: number;
  /** Tick it was planned. */
  t: number;
}

export interface DepositSpec {
  x: number;
  y: number;
  r: number;
  amt: number;
}

export interface DepositEvent extends DepositSpec {
  /** Tick on which the deposit appears. */
  t: number;
}

export interface Deposit extends DepositSpec {
  id: number;
  amt0: number;
  dots: [number, number][];
  /** Someone in the fleet has seen it. Drawing only; agents use their own reports. */
  seen: boolean;
  /** Its first radio report has been logged. */
  announced: boolean;
  field: Field | null;
  /** Route here for a hauler willing to dig. */
  digField: Field | null;
}

export interface Agent {
  id: number;
  role: Role;
  /** Per-role display number, e.g. S2 or H5. */
  n: number;
  x: number;
  y: number;
  /** Smoothed render position. */
  rx: number;
  ry: number;
  heading: number;
  state: AgentState;
  carry: number;
  cd: number;
  /** Where it is heading. Haulers: a deposit to mine. Scouts: a find to check before laying a trail. */
  target: Deposit | null;
  mem: Deposit | null;
  /** The deposit this hauler has said on the radio it is heading to. */
  claim: Deposit | null;
  blocked: number;
  /** Turns without finding a way outward, for beacons. */
  idle: number;
  /** For beacons: the last planted beacon (or the base) it walked past, which it measures spacing from. */
  post: Point | null;
  onTrail: boolean;
  /** An empty hauler heading out on news from a trail or the radio. */
  lead: Lead;
  /** Rubble dug on the current trip. Past the mission's patience it goes around instead. */
  dug: number;
  /** Last tick it dug. */
  lastDig: number;
  /** Everything this agent has seen or heard about deposits. */
  known: Map<Deposit, Report>;
}

export interface LogEntry {
  t: number;
  who: string;
  text: string;
  kind: LogKind;
}

export interface Point {
  x: number;
  y: number;
}

export interface MapBuilder {
  /** Map width and height in cells. */
  w: number;
  h: number;
  base: Point;
  rand: () => number;
  setBase(x: number, y: number): void;
  rect(x0: number, y0: number, x1: number, y1: number): void;
  carve(x0: number, y0: number, x1: number, y1: number): void;
  blob(cx: number, cy: number, r: number): void;
  clearBase(): void;
  dep(x: number, y: number, r: number, amt: number): void;
  /** Fill a box with rubble that takes `work` hauler turns per cell to dig out. */
  rubble(x0: number, y0: number, x1: number, y1: number, work: number): void;
  nearDep(x: number, y: number, d: number): boolean;
  reach(): Int16Array;
}

export interface Level {
  id: string;
  name: string;
  concept: string;
  goal: string;
  brief: string;
  /** 0 means 55% of all ore on the map, including later events. */
  quota: number;
  /** Seconds. */
  time: number;
  budget: number;
  /** Map size. Defaults to small (44 by 28). */
  size?: MapSize;
  /** Agent types the player may field. Defaults to scouts and haulers. */
  roles?: Role[];
  random?: boolean;
  defaults: Settings;
  /** Settings this mission fixes. The controls for them are shown greyed out. */
  fixed?: Partial<Settings>;
  events?: DepositEvent[];
  /** Rubble a hauler digs on one trip before it gives up and goes around. */
  patience?: number;
  build(g: MapBuilder): void;
}

/** How a hauler spent one tick, for the run report. */
export type Activity = 'search' | 'lead' | 'ore' | 'dig' | 'wait';

/** One deposit's story over a run. Ticks are -1 until the thing happens. */
export interface DepositTrace {
  id: number;
  x: number;
  y: number;
  amt0: number;
  /** 0 for deposits there from the start, otherwise the tick it surfaced. */
  surfaced: number;
  seen: number;
  seenBy: string;
  /** First tick any hauler knew it had ore, and how it found out. */
  known: number;
  knownHow: 'saw it' | 'radio' | 'trail' | '';
  firstOre: number;
  emptied: number;
  delivered: number;
}

export type MomentKind = 'surfaced' | 'found' | 'known' | 'first-ore' | 'emptied' | 'planted' | 'deadlock' | 'trail' | 'dug' | 'opened';

export interface Moment {
  t: number;
  kind: MomentKind;
  text: string;
}

/** What happened over a run, recorded as it goes, for the report at the end. */
export interface Trace {
  /** Ore delivered, sampled every TRACE_EVERY ticks (index * TRACE_EVERY = tick). */
  delivered: number[];
  moments: Moment[];
  deposits: DepositTrace[];
  /** Hauler-ticks spent on each activity. */
  activity: Record<Activity, number>;
  /** Rubble work done in all, and the part of it spent on cells that were later dug all the way through. */
  dug: number;
  dugThrough: number;
  /** Rubble cells cleared. */
  cleared: number;
}

export interface Sim {
  level: Level;
  /** The seed the run was built from, so the report can replay it with one rule changed. */
  seed: number;
  /** Settings when the run started, and how many times they were changed mid-run. */
  startCfg: Settings;
  changes: number;
  trace: Trace;
  cfg: Config;
  grid: Grid;
  rand: () => number;
  rock: Uint8Array;
  /** Rock the fleet has seen. Agents plan routes over this, treating unseen ground as open. */
  knownRock: Uint8Array;
  /** Legal steps out of each cell on the known map, one bit per direction. */
  moves: Uint8Array;
  /** Bumped whenever the fleet sees a rock cell it did not know about. */
  mapV: number;
  /** Route home, planned over the known map. */
  home: Field | null;
  /** Route home for a hauler willing to dig. */
  homeDig: Field | null;
  /** The map has rubble. */
  hasRubble: boolean;
  /** Work left in each rubble cell (0 = none), and what it started with. Rock is 2 while rubble is there. */
  rubble: Uint16Array;
  rubble0: Uint16Array;
  /** Work left in each rubble cell as the fleet last saw it. 0 for rubble nobody has seen. */
  seenWork: Uint16Array;
  /** Every cell that started as rubble. */
  rubbleCells: number[];
  /** Known solid rock (not rubble), and the legal steps for a hauler willing to dig. */
  knownSolid: Uint8Array;
  digMoves: Uint8Array;
  /** What digging out each known rubble cell costs a hauler planning a route, and the version it was worked out for. */
  digCost: Uint16Array;
  digCostV: string;
  /** Bumped whenever the fleet sees rubble change. */
  digV: number;
  /** Routes to single cells, for beacons heading out. */
  routes: Map<number, Field>;
  /** The farthest open cell from base the fleet has seen, and the tick it was found. */
  frontier: number;
  frontierT: number;
  base: Point;
  deposits: Deposit[];
  agents: Agent[];
  byId: Map<number, Agent>;
  occ: Int32Array;
  ph: Float32Array;
  seen: Uint8Array;
  free: Uint8Array;
  /** Recent radio broadcasts that reached someone new, for drawing. */
  pings: Ping[];
  /** First sightings radioed with nobody in range to hear them. */
  unheard: number;
  log: LogEntry[];
  logV: number;
  tick: number;
  delivered: number;
  seenCount: number;
  /** Bumped whenever rock or fog changes, so the renderer knows to redraw terrain. */
  terrainV: number;
  passable: number;
  waitTicks: number;
  agentTicks: number;
  stuck: number;
  peakStuck: number;
  limit: number;
  quota: number;
  nextId: number;
  counters: Record<Role, number>;
  events: DepositEvent[];
  /** True distance from base. Map building and tests only; agents never read it. */
  distBase: Int16Array;
  over: Outcome;
}
