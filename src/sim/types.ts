export type Role = 'scout' | 'hauler';
export type Comm = 'silent' | 'trails' | 'radio';
/** 0 = Stubborn, 1 = Shuffle, 2 = Priority */
export type Policy = 0 | 1 | 2;
export type AgentState = 'explore' | 'recruit' | 'seek' | 'mining' | 'return';
export type Outcome = 'win' | 'lose' | null;
export type LogKind = 's' | 'h' | 'w' | 'g';

export interface Config {
  comm: Comm;
  scouts: number;
  /** 0..1, chance a hauler ignores a trail lead. */
  curiosity: number;
  policy: Policy;
  /** 0..100, slider value for how long scent lasts. */
  memory: number;
  /** Per-tick multiplier applied to scent, derived from memory. */
  decay: number;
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
  seen: boolean;
  posted: boolean;
  reported: boolean;
  lastRecruit: number;
  field: Int16Array | null;
  claims: number;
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
  target: Deposit | null;
  mem: Deposit | null;
  claim: Deposit | null;
  blocked: number;
  onTrail: boolean;
  recruitSite?: Deposit;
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
  base: Point;
  rand: () => number;
  setBase(x: number, y: number): void;
  rect(x0: number, y0: number, x1: number, y1: number): void;
  carve(x0: number, y0: number, x1: number, y1: number): void;
  blob(cx: number, cy: number, r: number): void;
  clearBase(): void;
  dep(x: number, y: number, r: number, amt: number): void;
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
  random?: boolean;
  defaults: Omit<Config, 'decay'>;
  events?: DepositEvent[];
  build(g: MapBuilder): void;
}

export interface Sim {
  level: Level;
  cfg: Config;
  rand: () => number;
  rock: Uint8Array;
  base: Point;
  deposits: Deposit[];
  agents: Agent[];
  byId: Map<number, Agent>;
  occ: Int32Array;
  ph: Float32Array;
  seen: Uint8Array;
  free: Uint8Array;
  board: Deposit[];
  log: LogEntry[];
  logV: number;
  tick: number;
  delivered: number;
  seenCount: number;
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
  distBase: Int16Array;
  over: Outcome;
}
