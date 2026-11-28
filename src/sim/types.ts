import type { Grid, MapSize } from './grid';

export type Role = 'scout' | 'hauler' | 'beacon' | 'digger';
export type Comm = 'silent' | 'trails' | 'radio';
/** 0 = Stubborn, 1 = Shuffle, 2 = Priority */
export type Policy = 0 | 1 | 2;
export type AgentState = 'explore' | 'verify' | 'recruit' | 'seek' | 'mining' | 'return' | 'deploy' | 'planted' | 'forage' | 'dig' | 'dump';
/** 'done' ends an experiment: it runs until the storm, with nothing to win or lose. */
export type Outcome = 'win' | 'lose' | 'done' | null;
export type LogKind = 's' | 'h' | 'w' | 'g' | 'b' | 'd';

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
  /** Diggers will not drop rubble onto, or next to, a pile they can see holding more than this. */
  pileLimit: number;
  /** Cave-ins per minute, on maps with fault zones. */
  collapse: number;
  /** Diggers will not drop rubble on ground haulers have worn into a path. */
  avoidPaths: boolean;
  /** Where diggers drop a load: heap it on the biggest pile nearby, spread it thin nearby, or carry it until the rubble around thins out. */
  drop: DropRule;
  /**
   * Workers that switch task (missions with `switching`): how strong a worker's urge to dig must grow
   * before it stops hauling and starts digging, on average.
   */
  threshold: number;
  /** 0..1: how far each worker's own threshold lies from that average, either way. 0 makes them all alike. */
  spread: number;
  /** 0..1: how far below its threshold the urge must fall before a digging worker goes back to hauling. 0 means at once. */
  gap: number;
}

export type DropRule = 'heap' | 'spread' | 'carry' | 'clear';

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
  /** Diggers: rubble carried, the cell it is heading for (rubble to take, or ground to drop on, -1 for none), and the cell it last took from. */
  load: number;
  /** How much of the load was picked up inside a fault zone. */
  loadIn: number;
  goal: number;
  from: number;
  /** Diggers: the cell it last dropped a load on. It leaves that pile alone until it has taken from another. */
  dropped: number;
  /** Diggers: the cells it took its last few loads from, newest last. It drops nothing back onto those piles. */
  took: number[];
  /** Diggers: where it last saw rubble worth working, remembered for when it sees none. */
  work: number;
  /** Diggers: steps walked with the current load. */
  carried: number;
  /** Diggers, 'clear' rule: the open ground it is carrying the load to, or -1. */
  dest: number;
  /** Everything this agent has seen or heard about deposits. */
  known: Map<Deposit, Report>;
  /** Time it takes per action, as a multiple of its role's: above 1 is slower (1 unless agents vary, see VARY in sim.ts). */
  pace: number;
  /** Its capacity as a multiple of its role's, for the load it is on (1 unless agents vary). */
  cap: number;
  /** Diggers: the most rubble it takes on the load it is gathering. */
  limit: number;
  /** A worker that switches between hauling and digging (missions with `switching`). Its role is the task it is on now. */
  worker: boolean;
  /** Workers: the urge to dig, built up from rubble in the way it notices and from being cut off from the ore. */
  drive: number;
  /** Workers: where its own threshold lies, from -1 (lowest, quickest to dig) to 1, scaled by Config.spread. */
  temper: number;
  /** Workers: hauling, but no ore it knows of can be reached. */
  cut: boolean;
  /** Workers: rubble in the way it saw on its last turn, which it radios when the fleet has radio. */
  sees: number;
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
  /** Fill a box with rubble, `units` per cell. */
  rubble(x0: number, y0: number, x1: number, y1: number, units: number): void;
  nearDep(x: number, y: number, d: number): boolean;
  reach(): Int16Array;
}

export interface Rockfall {
  t: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  units: number;
}

export type ComplexityRank = 1 | 2 | 3 | 4 | 5;

/**
 * The five things that shape what a swarm does: the trifecta of environment, agent build and purpose,
 * plus how connected the agents are and how the run unfolds in time.
 */
export type Dimension = 'environment' | 'agents' | 'purpose' | 'connectivity' | 'time';

/** How far a mission goes on one dimension (1 to 3), and what puts it there. */
export interface ProfileStep {
  level: 1 | 2 | 3;
  note: string;
}

export interface Level {
  id: string;
  name: string;
  concept: string;
  /** How complex the mission is on the COMPLEXITY scale, and its profile on the five DIMENSIONS that make it so. */
  complexity: { rank: ComplexityRank; profile: Record<Dimension, ProfileStep> };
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
  /** Every agent starts knowing where the deposits are, from a survey made before the run. */
  surveyed?: boolean;
  /** Boxes (x0, y0, x1, y1) where the ground may cave in, and the rubble each cave-in drops. */
  faults?: [number, number, number, number][];
  caveIn?: number;
  /** A far point whose walking distance from base the run tracks, and the distance at or under which the way counts as open. */
  route?: { x: number; y: number; open: number };
  /** Haulers are workers that switch to digging, and back, as the urge to dig crosses their threshold. */
  switching?: boolean;
  /** Rockfalls at set ticks: every open cell in the box (x0, y0, x1, y1) fills with `units` of rubble, closing the way. */
  falls?: Rockfall[];
  /** An experiment has no quota: it runs until the storm, then reports what happened. */
  experiment?: { question: string; look: string[] };
  build(g: MapBuilder): void;
}

/** How a hauler spent one tick, for the run report. */
export type Activity = 'search' | 'lead' | 'ore' | 'wait';
/** How a digger spent one tick. */
export type DigActivity = 'search' | 'dig' | 'carry' | 'wait';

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
  knownHow: 'saw it' | 'radio' | 'trail' | 'survey' | '';
  firstOre: number;
  emptied: number;
  delivered: number;
}

export type MomentKind = 'surfaced' | 'found' | 'known' | 'first-ore' | 'emptied' | 'planted' | 'deadlock' | 'trail' | 'dug' | 'opened' | 'closed' | 'cave-in';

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
  /** Rubble units diggers picked up in all, and how many of those no digger had moved before. */
  moved: number;
  fresh: number;
  /** Rubble cells cleared, and new piles started on open ground. */
  cleared: number;
  newPiles: number;
  /** Digger-ticks spent on each activity. */
  digging: Record<DigActivity, number>;
  /** Walking distance from base to the mission's route point, sampled with `delivered`. UNREACHED when cut off. */
  route: number[];
  /** Cave-ins so far, and the rubble they dropped. */
  caveIns: number;
  fell: number;
  /** Loads diggers dropped on ground haulers had worn into a path. */
  onPath: number;
  /** Loads diggers dropped, and the straight-line distance from pickup to drop, summed. */
  drops: number;
  carryDist: number;
  /** Rubble units that fell inside the fault zones (a cave-in can spill past their edge). */
  fellIn: number;
  /** Rubble units diggers carried out of the fault zones, and carried into them from outside. */
  carriedOut: number;
  carriedIn: number;
  /**
   * The fault zones as a stock and its flows, sampled with `delivered`: rubble lying in the zones,
   * and running totals of what fell in and what diggers carried out (net of what they carried in).
   * Empty on missions without fault zones.
   */
  faultStock: number[];
  fellSeries: number[];
  outSeries: number[];
  /** Times a worker changed task, from hauling to digging or back. */
  switches: number;
  /** How many haulers, and diggers, were doing each activity at each sample. */
  haulerSeries: Record<Activity, number>[];
  diggerSeries: Record<DigActivity, number>[];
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
  /** The map has rubble. */
  hasRubble: boolean;
  /** Rubble units in each cell (0 = none), and what each cell started with. Rock is 2 while rubble is there. */
  rubble: Uint16Array;
  rubble0: Uint16Array;
  /** Every cell that started as rubble. */
  rubbleCells: number[];
  /** Which pile each rubble cell belongs to (touching cells, diagonals included), worked out again when piles change. */
  pile: Int32Array;
  pileV: number;
  pileAt: number;
  /** How worn each cell is by haulers walking it. Fades over time. */
  wear: Float32Array;
  /** Rubble units in each cell that a digger dropped there, as opposed to rubble that was there or fell there. */
  handled: Uint16Array;
  /** Dice for cave-ins, apart from the agents' dice. */
  caveRand: () => number;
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
