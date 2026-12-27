import type { Grid, MapSize } from './grid';

export type Role = 'scout' | 'hauler' | 'beacon' | 'digger' | 'guard' | 'forger' | 'mimic' | 'miner';
export type Comm = 'silent' | 'trails' | 'radio';
/**
 * The link to the board in Common Picture: none, only when an agent is at base, or live while it is
 * within the link's reach of base.
 */
export type Board = 'none' | 'base' | 'live';
/**
 * How a fleet treats the other fleets on the map: it only competes for ore; it fields guards that claim
 * deposits and push the other fleets' haulers away; or its guards also knock loads loose. See docs/rival-fleets.md.
 */
export type Aggression = 'passive' | 'pushy' | 'hostile';
/** How hostile the rival fleet is on Contested Ground, as the player chooses it: the rival fleet's aggression. */
export type RivalStance = Aggression;
/** What a fleet knows before the run: nothing, or a survey of where the deposits were. */
export type Prior = 'none' | 'survey';
/**
 * How a hauler without radio picks among the deposits it knows of: spread out, at random with nearer ones
 * more likely, or every hauler to the nearest by its own route home.
 */
export type Pick = 'spread' | 'nearest';
/** How the player's haulers treat the rival: work alongside it, or keep clear of deposits where they have seen it. */
export type Contest = 'share' | 'avoid';
/** 0 = Stubborn, 1 = Shuffle, 2 = Priority */
export type Policy = 0 | 1 | 2;
/** Mimics: 'putter' about the nest, 'out' to a deposit, 'explore' to look for one, 'recruit' laying the false trail home. */
export type AgentState = 'explore' | 'verify' | 'recruit' | 'seek' | 'mining' | 'return' | 'planted' | 'forage' | 'dig' | 'dump' | 'putter' | 'out';
/** 'done' ends an experiment: it runs until the storm, with nothing to win or lose. */
export type Outcome = 'win' | 'lose' | 'done' | null;
/** Who a log line is from: scout, hauler, beacon, digger, a warning, good news, or the rival fleet. */
export type LogKind = 's' | 'h' | 'w' | 'g' | 'b' | 'd' | 'r';

/** How many of each non-filler agent type to field. The filler type (haulers) takes the rest of the budget. */
export type Crew = Partial<Record<Role, number>>;

export type TrailPick = 'likely' | 'always';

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
  /**
   * How a hauler on trails picks its next step among the scented cells leading away from base, at a fork: usually the
   * stronger ('likely', the default when unset), at random with each cell's chance in proportion to its scent, as ant
   * trail-following is usually modelled; or always the strongest ('always').
   */
  trailPick?: TrailPick;
  /**
   * How far a radio carries, in cells: an agent hears a message only within the sender's range. This is the
   * range of haulers and every other agent, unless the mission gives scouts or beacons radios of their own.
   */
  range: number;
  /** How far a scout's radio carries, where scouts have stronger radios than haulers. Unset means `range`. */
  scoutRange?: number;
  /** How far a beacon's radio carries. Unset means `range`. */
  beaconRange?: number;
  /** How many times radio news may be passed on by agents who only heard it. Beacons relay without using a hop. */
  hops: number;
  /** Beacons are set out at least this many cells from each other, and half that from base. */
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
  /** Missions with a board (Common Picture): when agents sync with it. Ignored elsewhere. */
  board: Board;
  /**
   * Missions with a rival fleet the player does not set (Contested Ground): how hostile it is. A setting of
   * the world, kept on the player's fleet; it sets the rival fleet's own aggression. Ignored elsewhere.
   */
  rival: RivalStance;
  /** How this fleet's haulers treat agents of other fleets: work alongside them, or keep clear. Ignored with one fleet. */
  contest: Contest;
  /** What this fleet knew before the run: on 'survey', every agent starts knowing where the deposits were. */
  prior: Prior;
  /** How this fleet treats other fleets' agents: pushy fields guards that push them away, hostile guards also knock loads loose. */
  aggression: Aggression;
  /** How its haulers without radio pick among deposits they know of. */
  pick: Pick;
  /** Missions where the colony grows and dies (`Level.growth`): its birth and death rules. Unset elsewhere. */
  growth?: Growth;
  /** Missions where the colony evolves (with `growth`): how a newborn inherits its gene. Unset elsewhere. See docs/evolution.md. */
  evolve?: Evolve;
  /**
   * Missions where colonies breed guards when attacked (Co-evolution): each newborn may be a guard, the more likely
   * the more alarm its haulers have brought home. Every fleet on the mission breeds by it. Unset elsewhere.
   */
  breed?: Breed;
  /**
   * Missions with forgers (Lure): seconds a hauler ignores every trail after one led it to nothing. 0 or unset:
   * it trusts the next trail at once. Its own memory of being misled; nothing tells it the trail was forged.
   */
  doubt?: number;
  /**
   * Missions with forgers: how many forgers the rival fields. A setting of the world, kept with the player's own as
   * `rival` is; it sets the rival fleet's crew, and no agent of the player's reads it.
   */
  forgers?: number;
  /**
   * Missions with mimics (`Level.mimic`): 0 to 1, the chance a loaded hauler following the scent of home doubts a step
   * of it that brings it no nearer home by its own map. Its own memory against the trail; nothing tells it the trail
   * is false. A hauler that doubts goes home by its own map and ignores the scent of home for `Mimic.wary` seconds.
   */
  suspicion?: number;
  /**
   * Missions with mimics: the mimics the mimic colony starts with (0: no mimic colony, the baseline), and which of the
   * mission's nest sites (`Mimic.sites`) it nests at. Settings of the world, kept with the player's own as `forgers`
   * is; no agent of the player's reads them.
   */
  mimics?: number;
  nest?: number;
  /**
   * Missions with camouflage (`Level.camo`): the share of your haulers with a dark coat, 0 to 1; the rest are pale.
   * How your colony is built, set by the player. A coat informs nobody: it only decides what a guard can see.
   */
  dark?: number;
  /**
   * Missions with trade (`Level.trade`): how the two colonies exchange goods in the trade zone. 'drop': an agent sets
   * the other colony's food down anywhere in the zone, and takes up any of its own lying there. 'trade': it swaps hand
   * to hand, only with an agent of the other colony offering goods of its own.
   */
  exchange?: Exchange;
  /**
   * Missions with trade: 0 to 1, how willing your haulers are to give: the chance a hauler brings the miners' food on a
   * trip, rather than going to the trade zone empty-handed, hoping to get something for nothing.
   */
  give?: number;
  /** Missions with trade: the same for the miners. A setting of the world, kept with the player's own. */
  minerGive?: number;
  /**
   * Missions where the colony may move (`Level.relocate`): 0 to 1, the share of the haulers a willing hauler meets at
   * base that must be willing to move to the same site before it commits and gives the signal to move. Each hauler
   * judges the share from the haulers it meets there itself; nobody counts the colony.
   */
  quorum?: number;
  /**
   * Missions where the colony may move: seconds a hauler searches before its next load at which it is half ready to
   * listen to scouts recruiting for another site. Shorter searches leave it all but deaf to them; longer, all ears.
   */
  listen?: number;
  /** Missions where the colony may move: 0 to 1, the most of the colony's haulers out exploring beyond foraging range at once. */
  explore?: number;
}

/**
 * A colony that may move its nest (Relocation, docs/relocation.md), as house-hunting ants do. Scouts sample candidate
 * sites and recruit at base for one that looks better than home; haulers that search longer and longer for ore listen
 * more and more, and become willing to move; a willing hauler that meets enough willing nestmates at base commits, and
 * the signal to move spreads from agent to agent, until the whole colony has moved.
 */
export interface Relocate {
  /** Candidate nest sites, the colony's starting home first. */
  sites: { name: string; at: [number, number] }[];
  /**
   * Cells from its nest, by its own route, a hauler forages at first, and the most it forages as its own searches lengthen:
   * it takes no ore farther out. Scouts judge each site by the ore within `forage` of it.
   */
  forage: number;
  reach: number;
  /** Seconds a hauler's searches must take for its range to widen all the way to `reach`. */
  widen: number;
  /** Cells around a site a scout samples, and the steps it takes there, sampling. */
  radius: number;
  sample: number;
  /** A scout's sense of what a move costs: ore taken off a site's worth for each cell of the walk from home. */
  toll: number;
  /** How much better than home a site must look, after the cost of the move, for a scout to recruit for it: 1.1, a tenth better. */
  margin: number;
  /** The most seconds a scout recruits at base for a site, scaled by how good the site looks (see quality), and the share of that it keeps each later time it recruits for the same site. */
  most: number;
  fade: number;
  /** Seconds a scout's sample of a site stays fresh before it samples it again when it passes. */
  stale: number;
  /** Cells around base within which agents see recruiters and meet nestmates. */
  near: number;
  /** Cells the signal to move carries, agent to agent. */
  signal: number;
  /** Seconds a hauler that committed shuttles between the old nest and the new, gathering any left behind. */
  shuttle: number;
  /** Seconds a hauler stays willing without hearing a recruiter for its site again. */
  willing: number;
  /** Seconds an empty hauler searches without finding ore before it gives up and goes home to look around. */
  giveUp: number;
  /** Seconds, on average, a hauler back from a fruitless search rests inside the nest, off the map, before it goes out again. */
  rest: number;
  /** Seconds, on average, a hauler out exploring beyond foraging range goes on before it turns back with nothing. */
  exploreFor: number;
  /**
   * Seconds a scout lingers at a site that beats home before it takes word of it home, at most: the poorer the site in
   * itself, the nearer this; a rich site sends it home almost at once.
   */
  hesitate: number;
  /** Cells' walk from home a roaming scout keeps within when it takes up a home. */
  scoutRange: number;
  /** Cells a minute that range widens by, the longer it lives there. */
  scoutWiden: number;
  /** Ticks a scout takes to step while it patrols, or goes to a site it has not seen: at a hauler's pace. */
  scoutStride: number;
  /** Ticks a scout takes to step racing home with news of a site, or back to a site it has seen before. */
  scoutRush: number;
  /** The worth a scout reckons a site at which it counts as half as good as a site can be: how long it lingers and recruits go by it. */
  quality: number;
  /** Share of the store left at an old nest lost each minute it lies there. */
  spoil: number;
  /** Chance that a carrier, unloading a load of the old store at the new home, enlists a nestmate it meets there to carry too. */
  enlist: number;
  /** Ore in store at which a hauler that has just unloaded is half as ready to move as its searches alone would make it. */
  sated: number;
  /** Seconds after one move within which a move to another site splits the colony. */
  split: number;
}

/** A move of the colony, for the record: when, from which site to which, and whether it split the colony. */
export interface Move {
  t: number;
  from: number;
  to: number;
  split: boolean;
  /** The hauler that committed first. */
  by: string;
  /** For the report only: ore within foraging range of each site at the move, and haulers willing for each. */
  ore?: number[];
  willing?: number[];
}

/** One sample of a run where the colony may move (Trace.relocSeries), by site. */
export interface RelocSample {
  /** Haulers willing to move to each site, and scouts recruiting for each at base. */
  willing: number[];
  recruit: number[];
  /** Haulers at home (within `Relocate.near` of the home they believe in), and of those, how many are willing for each site. */
  atHome: number;
  willingHome: number[];
  /** Haulers in all; and the average readiness to listen (0 to 1) of those at home, among whom the vote is counted. */
  haulers: number;
  interest: number;
  /**
   * How long the haulers' searches for ore take, in seconds, as each feels it (its recent searches, or the one it is
   * on if that is longer): the middle hauler's, and that of the longest-searching tenth.
   */
  search: number;
  searchLong: number;
  /**
   * For each site, the share willing for it that the haulers willing to move there sense, each from the haulers it has
   * lately met at base: the highest (the hauler closest to committing; a hauler commits on reaching the threshold, so
   * at a move this is the share it committed on) and the middle one's. 0 where no hauler is willing for the site.
   */
  sensed?: number[];
  sensedMid?: number[];
  /** The colony's homes (one, or two while it is split). */
  homes: number[];
}

export type Exchange = 'drop' | 'trade';
/** What a trader carries: ore (your colony lives on it) or food (the miners live on it). */
export type Good = 'ore' | 'food';
/** A trader's errand: fetching the other colony's food, offering it in the zone, looking there for its own, fetching its stash, or taking its own home. */
export type TradePhase = 'gather' | 'offer' | 'look' | 'fetch' | 'stash' | 'home';

/**
 * Two colonies that each live on what the other mines (Symbiosis, docs/symbiosis.md): your haulers mine the miners'
 * food on your side of the map, the miners mine your ore on theirs, and each colony's goods change hands in the trade
 * zone between. Every agent of both knows the map (the mission is surveyed) and where its own side's deposits are.
 */
export interface Trade {
  /** The trade zone, x0, y0, x1, y1. */
  zone: [number, number, number, number];
  /** Where each colony leaves goods it could not trade, your side first: at its own edge of the zone. */
  stash: [[number, number], [number, number]];
  /** 'trade': seconds an agent offers goods in the zone without a swap before it leaves them at its stash. 'drop': seconds an empty agent looks for its own goods before it goes home empty. */
  patience: number;
  /** Seconds to mine one load. */
  mine: number;
  /** Units one agent carries. */
  carry: number;
  /** Cells an agent sees goods lying in the zone from. */
  sight: number;
}

/** Goods lying on one cell of the trade zone. */
export interface Pile {
  ore: number;
  food: number;
}

/**
 * A rival's forgers (Lure, docs/lure.md): agents that lay another fleet's scent, so that its haulers, which cannot
 * tell it from their own, follow a false trail out to nothing. Aggressive mimicry, as Photuris fireflies answer
 * another species' flash code. A forger knows the other fleet's base before the run (stated in the mission's
 * brief) and smells that fleet's scent within its own sight; it knows nothing else of that fleet.
 */
/**
 * Camouflage: how well a guard sees a hauler against the ground. A hauler whose coat matches the ground under it is
 * seen only from `near` cells (0: not at all); one that stands out, from the guard's full sight. A guard that has just caught a hauler
 * (pushed it or knocked its load loose) holds a search image of its coat for `image` seconds, and sees that coat from
 * its full sight on any ground: its own memory of its own catch.
 */
export interface Camo {
  near: number;
  image: number;
}

export interface Lure {
  /** Scent a forger lays per cell of a false trail: more than a scout's 2.5, so the false branch wins at a fork. */
  lay: number;
  /** Cells in one false trail, fewest and most. */
  length: [number, number];
  /** How far from the other fleet's base, in cells, a forger looks for a trail to branch off. */
  near: number;
  /** Scent at a cell strong enough for a forger to branch off there. */
  smell: number;
  /** Seconds a forger waits after laying one false trail before it looks for the next. */
  rest: number;
  /**
   * The most forged scent a cell holds. Real scent stops at 8; a forger may lay more, louder than any real trail (a
   * supernormal stimulus, as many mimics exaggerate the signal they copy), so the false branch is likelier at a fork.
   */
  cap: number;
}

/**
 * A colony of mimics living off another (Mimic, docs/mimic.md): social parasitism by deception. Mimics carry nothing.
 * They walk out to deposits near their nest, or as far as they search (`Mimic.blind`, `Mimic.widen`), and lay the scent
 * of the other colony's home all the way back into their own nest. That colony's loaded haulers, which go home by their own map, follow the scent of home where they cross it
 * (`Fleet.homeScent`), and give up their load at the nest it leads to. The mimics live only on that ore. A mimic knows
 * the scent before the run, as a forger does (stated in the brief), and knows of deposits only what it has seen itself.
 */
export interface Mimic {
  /** Scent of home a mimic lays per cell of its trail, and the most a cell holds. */
  lay: number;
  cap: number;
  /** Per-tick multiplier on the scent of home: it lasts only while mimics keep walking the trail. */
  decay: number;
  /** Scent of home at a cell strong enough for a loaded hauler to take it up. */
  smell: number;
  /** Seconds a mimic rests about the nest between trips, on average (drawn from half to one and a half times). */
  rest: number;
  /**
   * Cells from the nest a mimic goes to lay a trail when it meets a crowd of nestmates (`crowd` or more in sight,
   * on a running average while it putters), stretching to `far` the fewer it meets: a thinning colony ranges further.
   */
  range: number;
  far: number;
  crowd: number;
  /** Seconds a hauler that doubted a trail ignores the scent of home. */
  wary: number;
  /** Ore a mimic away from the nest costs its colony's store per action: walking out costs more than puttering. */
  walk: number;
  /**
   * The share of trips on which a mimic lays a blind trail though it knows a deposit: out on a random bearing to the
   * edge of its reach, then home laying the scent of home. It cannot know where any ore came from, but a trail from
   * nowhere still crosses the way home of haulers coming in loaded.
   */
  blind: number;
  /**
   * Cells a mimic's reach stretches after each search that finds no ore, up to `far`. Reaching ore puts it back. A search
   * that finds none ends in a trail laid home from as far out as it got.
   */
  widen: number;
  /**
   * Where the mimic colony may nest, the first the default. `studied`: the site the mission's balance was checked at
   * (`studies/mimic.study.ts`); results at the others were not.
   */
  sites: { name: string; at: [number, number]; studied?: boolean }[];
}

/**
 * How a colony breeds guards, on missions where it does (`Config.breed`), as social insects raise soldiers when
 * another colony attacks them (docs/coevolution.md). A hauler a guard knocks ore out of carries the mark of it
 * (`Agent.hurt`) until it reaches home, where the mark adds to its colony's alarm (`Fleet.alarm`), which fades with
 * a half-life. A newborn is a guard at a chance that rises steeply once the alarm per hauler passes `threshold`
 * (a response threshold: s² / (s² + threshold²), to `most`), and falls as the colony's guard share nears `inhibit`,
 * as soldiers hold back the making of more. Guards take no hauler's place: each birth costs ore from the store, as any
 * does. A colony that is never attacked breeds no guards.
 */
export interface Breed {
  /** Seconds for a colony's alarm to fade by half. */
  halfLife: number;
  /** Alarm per hauler at which a newborn's chance of being a guard is half of `most`. */
  threshold: number;
  /** 0..1: the chance a newborn is a guard however calm the colony: the few guards any colony keeps. */
  base: number;
  /** 0..1: the most alarm adds to a newborn's chance of being a guard. */
  most: number;
  /** 0..1: the guard share at which a colony stops breeding guards. */
  inhibit: number;
  /** Seconds of the colony's latest work its recovery (ore home per hauler-minute) is measured over, for the record. */
  window: number;
  /** Units of ore one blow from a guard knocks out of a load: a heavy load loses part, a light one all. */
  force: number;
  /** How far past the edge of its deposit a guard goes after another fleet's hauler, in cells, in place of RIVAL.zone. */
  zone?: number;
  /** Time per step of the lightest and heaviest hauler types, as multiples of a hauler's, in place of GENE's. */
  pace?: [number, number];
  /** The control, for studies and tests: births keep the starting mix of guards and haulers, whatever comes home. */
  frozen?: boolean;
  /** The other control, for studies and tests: a newborn is a guard at this fixed chance, whatever comes home. */
  chance?: number;
}

/**
 * How a growing colony's agents inherit, on missions where it evolves (`Config.evolve`). See docs/evolution.md.
 * Each agent is born one of GENE.types types; a newborn takes after a hauler whose ore came home lately.
 */
export interface Evolve {
  /** 0..1: the chance a newborn is born one type lighter or heavier than its parent. 0 copies the type exactly. */
  mutation: number;
  /**
   * A setting of the world, kept on the player's fleet like `Growth.regrow`: seconds into the run when the ore that
   * fades (`DepositSpec.fades`) starts to regrow more slowly. 0: it never does.
   */
  fade: number;
  /** Seconds it takes, once it starts, to slow to its least (`OreSupply.fadeTo`). */
  fadeFor: number;
}

/**
 * How a fleet's population grows and dies, on missions with `Level.growth`. See docs/growth.md.
 * Ore taken home goes into the fleet's store as well as its score; births are paid from the store and
 * every agent eats from it.
 */
export interface Growth {
  /** Ore in store one new agent costs. */
  cost: number;
  /** Ore each agent eats from the store per minute. Beacons eat nothing. */
  upkeep: number;
  /**
   * An agent's working life in seconds, on average: each is drawn within a quarter either way when it is
   * born. 0 means agents never die of age.
   */
  life: number;
  /** The most agents the fleet may have at once, beacons apart. */
  cap: number;
  /** Ore in the store when the run starts. */
  start: number;
  /**
   * A setting of the world, kept on the player's fleet: on missions where ore regrows in place
   * (`OreSupply.rule` 'regrow'), how fast. Each minute a deposit grows by this fraction of what it holds,
   * times how far it is below its starting size; so fastest when half full, and never from empty.
   */
  regrow: number;
  /**
   * A setting of the world, kept on the player's fleet like `regrow`: ore that seeps back into every deposit each
   * minute, empty or not, as a fraction of its starting size. Unset: the level's own (`OreSupply.seep`).
   */
  seep?: number;
}

/**
 * How ore comes back on a mission where the colony grows (`Level.ore`):
 * - 'regrow': each deposit grows back in place toward its starting size (`Growth.regrow`), but one mined
 *   out stays empty.
 * - 'surface': deposits never grow back; new ones surface on open ground every so often.
 * - 'buried': new ones surface under rubble, and nobody can see or reach them until diggers clear it.
 */
export type OreRule = 'regrow' | 'surface' | 'buried';

export interface OreSupply {
  rule: OreRule;
  /** 'surface' and 'buried': seconds from one new deposit to the next, and how much ore each holds, between these two. */
  every?: [number, number];
  amt?: [number, number];
  /** 'buried': rubble per cell over a buried deposit. */
  units?: number;
  /**
   * 'regrow': seconds a hauler takes to work one load out of a full deposit. A thinner deposit takes longer in
   * proportion (half full, twice as long), so a deposit worked down yields slowly. Unset: no time beyond the usual.
   */
  work?: number;
  /**
   * 'regrow': ore that seeps back into every deposit each minute, empty or not, as a fraction of its starting
   * size, on top of the regrowth. Unset or 0: a deposit mined out stays empty for good.
   */
  seep?: number;
  /** 'regrow': the share of its `per` a fading deposit keeps once the colony's schedule has run (`Evolve.fade`). */
  fadeTo?: number;
  /**
   * 'regrow': seconds after which a hauler treats a deposit it last knew as empty as worth another look, since ore may
   * have grown back unseen. It goes there only when it knows of no deposit with ore. Unset: an empty deposit stays
   * written off until someone happens to see it again.
   */
  recheck?: number;
}

/** Ore under rubble (`OreRule` 'buried', or a map's `MapBuilder.buried`): a deposit nobody can see until every cell over it is clear. */
export interface Buried {
  spec: DepositSpec;
  /** The rubble cells over it. */
  cells: number[];
  /** Tick it was buried (0 for ore buried in the map). */
  t: number;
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

/** A position report of a rival hauler, with the time and radio hops it arrived with. */
export interface IntruderReport {
  x: number;
  y: number;
  t: number;
  hop: number;
  carrying: boolean;
}

export type Lead = 'trail' | 'radio' | null;

export interface Ping {
  x: number;
  y: number;
  t: number;
  /** How far the message carried. */
  r: number;
}

/** A distance field toward one goal, planned over one agent's own map. */
export interface Field {
  f: Int16Array;
  /** Map version it was planned on. */
  v: number;
  /** Tick it was planned. */
  t: number;
  /** Cell it leads to, where that can change (home, on a mission where the colony moves). */
  at?: number;
}

/**
 * One agent's own map: what it knows of rock and rubble, from the survey (on surveyed missions), from what it
 * has seen itself, and from what it has heard on the radio. It plans every route on this, and judges where it
 * has already looked by it. There is no map shared by the fleet: agents learn from each other only by signals.
 */
export interface Mind {
  /** Where it believes the way is blocked: 1 by rock, 2 by rubble, 0 open (or not known). */
  knownRock: Uint8Array;
  /** Tick it last learned the state of each cell, so older news never overwrites newer. */
  knownAt: Int32Array;
  /**
   * How each cell's state reached it: 0 by its own eyes (or the survey), otherwise how many agents it
   * passed through on the radio (1 from the one who saw it).
   */
  heard: Uint8Array;
  /** Cells it learned something about since it last spoke, to pass on in its next snapshot. */
  fresh: Set<number>;
  /** Cells it believes rubble blocks, with when it last had word of each, so it can come to doubt them. */
  rubble: Map<number, number>;
  /** Digger's own remembered snapshots of rubble amounts and path wear. */
  seenRubble: Float32Array;
  rubbleAt: Int32Array;
  seenWear: Float32Array;
  wearAt: Int32Array;
  /** Rival haulers seen by this agent or reported through its fleet's radio. */
  intruders: Map<number, IntruderReport>;
  /** Agents within radio range when it last spoke, so it knows who is newly met. */
  met: Set<number>;
  /** Tick of its next check for rubble it no longer trusts. */
  doubtAt: number;
  moves: Uint8Array;
  mapV: number;
  home: Field | null;
  routes: Map<number, Field>;
  sites: Map<number, Field>;
  /** Cells it has seen change state itself lately, with when, which it repeats on the radio. */
  news: Map<number, number>;
  /** 1 where it has seen the cell itself. */
  seen: Uint8Array;
  /** Cells it has seen itself, for decisions that need to search its own map. */
  seenCells: number[];
}

export interface DepositSpec {
  x: number;
  y: number;
  r: number;
  amt: number;
  /**
   * Ore lying on the ground, not a deposit of the map: knocked out of a hauler by a guard (Contested Ground),
   * or set down by a worker about to dig (All Hands, `Level.groundOre`). Anyone who sees it may pick it up.
   */
  dropped?: boolean;
  /** Ore that grows back each minute, whatever is left, up to its starting size (on missions with `OreSupply` 'regrow'). */
  per?: number;
  /** The colony's store, left at a nest it moved from (Relocation): carried over by haulers, and spoiling (rot, its fraction lost so far). */
  cache?: boolean;
  rot?: number;
  /** Its `per` slows on the colony's schedule (`Evolve.fade`): the pressure on a colony that evolves. */
  fades?: boolean;
  /** The share of `amt` it holds at the start (unset: all of it). Where ore regrows, it grows back toward all of `amt`. */
  fill?: number;
  /** Missions with trade: food for the miners, mined by your haulers. Unset: ore. */
  kind?: 'food';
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
  /** A rival fleet the player does not set (Contested Ground) has seen it. Drawing only. */
  rivalSeen: boolean;
  /** Ore set down on the ground: the deposit it was mined from, so ore taken from it counts as that deposit's. */
  origin?: Deposit;
  /** Ore regrown in place (`OreSupply` 'regrow') that does not yet make a whole unit. */
  grow?: number;
  /** Ore a guard knocked loose: the guard's fleet (Config.breed). */
  knockedBy?: number;
}

/** A route around agents an agent saw jamming its path, planned on its own map. */
export interface Detour {
  base: Int16Array;
  f: Int16Array;
  jam: number[];
  until: number;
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
  /**
   * Headway along the route it is following: the route, the nearest it has come to the goal on it, and
   * when it last came nearer. On Shuffle right of way, an agent that makes no headway for long enough
   * gives up on that path (SHUFFLE in sim.ts). `since` is when it last really came nearer: unlike `at`,
   * giving up on a path does not reset it, so it measures how long the agent has been held up.
   */
  headway: { route: Int16Array | null; best: number; at: number; since: number; seen: number };
  /** A way around a jam it gave up on: the route it replaces, the route around, the cells it avoids, and until when. */
  detour: Detour | null;
  /** A temporary retreat from a jam; canceled if the agent changes task or destination. */
  yielding: { heading: number; until: number; parked: boolean; state: AgentState; target: Deposit | null; goal: number } | null;
  /** The cell it last stepped aside from when its way on was blocked, so it does not step straight back (-1 for none). */
  aside: number;
  /** Index of the fleet it belongs to (Sim.fleets). */
  fleet: number;
  /** Deposits by id, and the tick it last saw another fleet's agents working there or lost a load near it: its own sightings, and warnings heard. */
  rivals: Map<number, number>;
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
  /**
   * Missions where the colony evolves: its type, from 0 (fast and light) to GENE.types - 1 (slow and strong),
   * inherited from a parent. A hauler's pace and capacity follow from it (GENE in sim.ts). null elsewhere.
   */
  gene: number | null;
  /** Diggers: the most rubble it takes on the load it is gathering. */
  limit: number;
  /** A worker that switches between hauling and digging (missions with `switching`). Its role is the task it is on now. */
  worker: boolean;
  /** Workers: the urge to dig, built up while it is cut off from the ore, or from home. */
  drive: number;
  /** Workers: where its own threshold lies, from -1 (lowest, quickest to dig) to 1, scaled by Config.spread. */
  temper: number;
  /** Workers: hauling, but no ore it knows of can be reached. */
  cut: boolean;
  /** Workers: the tick it was last found cut off after being clear, or -1 while it is not cut off. */
  cutSince: number;
  /** Workers: rubble in the way it saw on its last turn. */
  sees: number;
  /**
   * Workers that turned to digging because they were held up behind rubble, not cut off: the urge they
   * switched with, and the tick they switched. It fades as they dig (TASK.fade), so they dig a while and haul again. 0 otherwise.
   */
  heldUrge: number;
  heldAt: number;
  /** The tick it last stepped to another cell. */
  movedAt: number;
  /** How near (steps by its own route) a hauler has come to its current target, which target that is, and when it last came nearer. */
  closest: number;
  closestTo: Deposit | null;
  closerAt: number;
  /** A deposit it gave up on because it could not get near for the crowd, or (where the colony may move) found as many
   * nestmates digging as ore left, and until when it leaves it alone (HAUL.putOff). */
  putOff: Deposit | null;
  putOffUntil: number;
  /** Missions where colonies breed guards: ore a guard has knocked out of it since it was last home, the mark it carries home. */
  hurt: number;
  /** Its own map. Every route it plans, and every judgement of where it has looked, is made on this. */
  mind: Mind;
  /** Tick it last synced with the board (Common Picture), or -1. */
  synced: number;
  /** All Hands: the ore it set down to dig, which it fetches once it hauls again. Its own memory, like any other. */
  stash: Deposit | null;
  /** Missions where the colony grows: the tick it was born (0 for the starting crew), and the tick it dies of age (Infinity if never). */
  born: number;
  dies: number;
  /** Missions with forgers: the tick until which a misled hauler ignores trails (Config.doubt), or -1. */
  doubtUntil: number;
  /**
   * Missions with forgers, for the record only (no decision reads it): the hauler's last step on a trail was on
   * forged scent, and it has not found ore or a real trail since. Kept past the dead end, so the report can count the
   * time a lure costs until the hauler is back at work.
   */
  fooled: boolean;
  /**
   * Missions with mimics, a hauler: it is following the scent of home with a load; the cells it last stepped on along
   * it, so it does not walk in circles; and the tick until which it ignores the scent of home after doubting it, or -1.
   */
  duped: boolean;
  trailBack: number[];
  waryUntil: number;
  /**
   * A mimic: the tick it may next go out; its running average of nestmates in sight while it putters (its only cue to
   * how many there are); the deposit it is making for, or the cell it is looking around toward, and steps taken
   * looking; and the deposits it has seen itself, with whether each had ore; cells its reach has stretched after
   * searches that found no ore (`Mimic.widen`); and whether it is out on a blind trail by choice. null for every other agent.
   */
  mimic: {
    restUntil: number; met: number; dest: Deposit | null; goal: number; steps: number; seen: Map<Deposit, boolean>; extra: number; blind: boolean;
  } | null;
  /** Forgers: the fleet it forges for, false-trail cells still to lay (0 when not laying one), and the cell it last branched off. */
  forge: { victim: number; left: number; fork: number } | null;
  /** Camouflage: a hauler's coat, 1 dark or 0 pale, or null where there are no coats. Set with the fleet (`Config.dark`). */
  coat: 0 | 1 | null;
  /** Guards where there is camouflage: the coat it last caught, which it sees from full sight until `until` (a tick). */
  image: { coat: 0 | 1; until: number } | null;
  /**
   * Missions with trade, both colonies' agents: its errand; the tick it reached the zone on this errand (-1 before);
   * what it carries; the deposit or cell it is making for; and whether it last saw its colony's stash holding goods.
   * null elsewhere.
   */
  trader: { phase: TradePhase; since: number; cargo: Good | null; dest: Deposit | null; goal: number; stash: boolean } | null;
  /** Missions where the colony may move: what this agent knows and feels about where home is. null elsewhere. */
  nest: Nest | null;
}

/** What a scout is doing about nest sites: roaming, sampling one, taking word of one home, or recruiting for it at base. */
export type NestPhase = 'roam' | 'sample' | 'report' | 'recruit';

/**
 * One agent's own view of where home is, on missions where the colony may move (`Level.relocate`). Everything in it
 * comes from what the agent saw, met or was told itself.
 */
export interface Nest {
  /** The site it believes is home, and the tick of the news it took that from (0: home from the start). */
  home: number;
  heard: number;
  /** Haulers: the tick it set out from home empty (-1 while it carries), and its searches before a load, averaged, in seconds. */
  from: number;
  search: number;
  /** Haulers: the store as it last saw it, unloading at home. */
  sawStore: number;
  /** Haulers: ticks spent walking to find ore since its last load (not held up by others, not loading). */
  look: number;
  /** Haulers: whether it carries the store left at the old nest over, trip after trip (it had committed to the new home); ferryFor is unused. */
  ferry: boolean;
  ferryFor: number;
  /** Haulers: resting inside the nest, off the map, until this tick; -1 while out. */
  inside: number;
  /** Haulers: exploring beyond foraging range until this tick; -2 on its way back from it with nothing; -1 not. And its bearing. */
  explore: number;
  exploreDir: number;
  /** Haulers: walking to a new home after a move; its search begins again inside the new home's foraging range. */
  transit: boolean;
  /** Haulers: the site it is willing to move to (-1 none), and until when it stays willing without hearing more. */
  willing: number;
  until: number;
  /** Haulers: haulers it met at base on recent visits, averaged; of those, how many were willing for each site; and nestmates at home. */
  met: number;
  metFor: number[];
  crowd: number;
  /** Haulers: it committed to a move and shuttles between the old nest and the new until this tick (-1 not), and which way it is going. */
  shuttle: number;
  back: boolean;
  /** Haulers: it gave up a search and is going home; and the tick until which it rests at home, the store being full. */
  giving: boolean;
  rest: number;
  /** Scouts: what it is doing, the site it is on, steps sampled and ore seen, and until when it recruits. */
  phase: NestPhase;
  site: number;
  steps: number;
  seen: number;
  /** Scouts: each deposit seen on this sampling, within foraging range of the site, and the ore it held. */
  census: Map<number, number>;
  /** Scouts: which point of its loop about the site it is walking to, the loop's first heading, and turns spent on this point. */
  wp: number;
  wp0: number;
  wpSteps: number;
  /** Scouts: a site that looked better than home, waiting on a fresh look at home before it recruits for it (-1 none). */
  cand: number;
  until2: number;
  /** Scouts: lingering at a site that beats home until this tick, before it takes word of it home. */
  hold: number;
  /** Scouts: the tick it took up its present home, from which its search range widens. */
  settled: number;
  /** Scouts: the cell it is patrolling toward while it roams (-1 none), and steps taken toward it. */
  patrol: number;
  patrolSteps: number;
  /** Scouts: its latest worth of each site (-1 not sampled), when, and times it has recruited for each since home last changed. */
  worth: number[];
  at: number[];
  told: number[];
}

/**
 * The board in Common Picture: a central store at base. Agents upload what they know to it, and download
 * its picture, only while linked to it. It is a signal through a store, not the task environment.
 */
export interface Picture {
  /** What it says of each cell (0 open, 1 rock, 2 rubble), and the tick that knowledge dates from (0 for none). */
  rock: Uint8Array;
  at: Int32Array;
  /** What it says of each deposit. */
  known: Map<Deposit, Report>;
  /** Syncs so far, and the age of the agent's picture when it synced, summed: how stale the fleet's picture ran. */
  syncs: number;
  staleness: number;
}

/**
 * One side in a run: its rules, its base, its score, and the signals that belong to it. Every mission
 * has one fleet today (the player's, fleets[0]); competition missions will field more. An agent reads
 * only its own fleet's rules, trails, radio and board. See docs/competing-fleets-plan.md.
 */
export interface Fleet {
  id: number;
  name: string;
  base: Point;
  /** Fleet slots it has, and the agent types it may field. */
  budget: number;
  roles: Role[];
  /** A fleet the player does not set (Contested Ground's rival): no tab of its own, drawn in red. */
  opponent: boolean;
  /** Its rules now, and when the run started. */
  cfg: Config;
  startCfg: Settings;
  /** Ore its agents have taken home. */
  delivered: number;
  /** Its scent: laid and read only by its own agents. */
  ph: Float32Array;
  /**
   * Missions with forgers (Lure): scent in this fleet's flavour that another fleet's forgers laid. Its haulers read
   * it added to its own, and cannot tell the two apart; it is kept apart only so the map can draw the forgery. null elsewhere.
   */
  forged: Float32Array | null;
  /**
   * Missions with mimics: the scent of this fleet's home that another fleet's mimics laid. None of its own agents lays
   * it (they know home by their own map); its loaded haulers follow it where they cross it. null elsewhere.
   */
  homeScent: Float32Array | null;
  /** Its radio rings, for drawing. */
  pings: Ping[];
  /** Its board, on missions that offer one. */
  picture: Picture | null;
  /** Ground its agents have seen, and how many cells, for drawing only. */
  seen: Uint8Array;
  seenCount: number;
  /** Its dice. Fleet 0 shares the world's stream, so a mission with one fleet plays as it always has. */
  rand: () => number;
  /** How many of each type it has fielded, for labels such as H3. */
  counters: Record<Role, number>;
  /** Ore delivered, sampled every TRACE_EVERY ticks, for the report. */
  series: number[];
  /** For the chatter log only: deposits its radio has announced, and when it last logged a warning of rivals at each. */
  announced: Set<number>;
  warned: Map<number, number>;
  /** Missions where the colony grows: ore in store (paid into by deliveries, out by births and upkeep), and upkeep owed while it is empty. */
  store: number;
  hunger: number;
  /** Agents born so far, and agents that died of age, and of hunger. */
  born: number;
  aged: number;
  starved: number;
  /**
   * Missions where the colony evolves: the latest ore brought home, oldest first, by the type of the hauler that
   * brought it, kept to the last GENE.recent units. Each newborn takes after one of these haulers.
   */
  recent: Paid[];
  /** Missions where the colony evolves: ore brought home so far by each type. */
  oreBy: number[];
  /** Missions where colonies breed guards (Config.breed): once a second, ore home so far and haulers alive, over the last `Breed.window`. */
  work: { ore: number; haulers: number }[];
  /** Missions where colonies breed guards: the alarm its haulers have brought home, fading with `Breed.halfLife`. */
  alarm: number;
  /** Ore other fleets' guards have knocked out of its haulers. */
  lost: number;
  /** Missions where the colony may move: the sites it lives at now (two while split), and the tick of its last move. */
  homes: number[];
  movedAt: number;
  /** Stores left at nests the colony moved from, still being carried to the new home; and the ore lost from them to spoiling. */
  caches: Deposit[];
  spoilt?: number;
}

/** Ore brought home, and the type of the hauler that brought it. */
export interface Paid {
  gene: number;
  amt: number;
}

/** A fleet beyond the player's on a mission with several: its name, base and the rules it starts on. */
export interface FleetSpec {
  name: string;
  base: [number, number];
  /** A fleet the player does not set: its rules are its defaults, apart from the mission's own controls for it. */
  opponent?: boolean;
  /** Fleet slots, if not the mission's budget, and the agent types it fields, if not the mission's. */
  budget?: number;
  roles?: Role[];
  /** Laid over the mission's defaults. */
  defaults?: Partial<Settings>;
}

export interface LogEntry {
  t: number;
  who: string;
  text: string;
  kind: LogKind;
  /** The fleet whose agent sent it (0, the player's, for system lines). */
  fleet: number;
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
  dep(x: number, y: number, r: number, amt: number, opts?: { per?: number; fades?: boolean; fill?: number; kind?: 'food' }): void;
  /** A deposit under rubble, `units` per cell over it: nobody sees or reaches it until diggers clear every cell. */
  buried(x: number, y: number, r: number, amt: number, units: number): void;
  /** Fill a box with rubble, `units` per cell. */
  rubble(x0: number, y0: number, x1: number, y1: number, units: number): void;
  /** Dark ground in a disc (camouflage missions); the rest stays pale. */
  shade(cx: number, cy: number, r: number): void;
  nearDep(x: number, y: number, d: number): boolean;
  reach(): Int16Array;
}

/**
 * One rockfall in a run: at tick `t` a group of cells across the canyon, around columns x0 to x1 with
 * ragged edges, fills with `units` of rubble each. One that closes the road fills every row; one that
 * does not leaves rows gap0 to gap1 open.
 */
export interface Rockfall {
  t: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  units: number;
  closes: boolean;
  gap0: number;
  gap1: number;
  /** Whether each row may reach one cell farther either side than the core. */
  ragged: boolean;
}

/**
 * How a mission's rockfalls come down. Each run draws its own: when (seconds), where along the canyon,
 * and whether each one closes the road.
 */
export interface Rockfalls {
  /** Stretches of road (first and last column) a fall's core may land on: none where a side passage would lead round it. */
  spans: [number, number][];
  /** The rows across the road, top and bottom. */
  rows: [number, number];
  /** When the first comes down, in seconds: between these two. */
  first: [number, number];
  /** Seconds from one to the next: between these two. */
  every: [number, number];
  /** The chance the first closes the road, and the chance each later one does. */
  closeFirst: number;
  close: number;
  /** Rubble per cell. */
  units: number;
  /** How many fall in a run at most. Unset: one after another until a minute before the end. */
  count?: number;
  /** Columns in a fall's core, fewest and most. Unset: 2 to 3. */
  width?: [number, number];
  /** Whether each row may reach one cell farther either side than the core. Unset: it may. */
  ragged?: boolean;
  /**
   * Big falls on top of the others, one in each time window (seconds): each closes the road, with a core
   * this many columns wide, and straight edges.
   */
  closures?: { at: [number, number][]; width: number };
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
  /**
   * Raised when the mission's defaults change in a way that rules saved by an earlier version would undo
   * (Echo Canyon's radios, for one). Saved rules from another revision are set aside, and the mission opens
   * on its new defaults.
   */
  revision?: number;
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
  /** Fleet slots radio takes on this mission, if not the usual RADIO_COST. */
  radioCost?: number;
  /** Rockfalls: groups of cells across the road that come down at once, drawn afresh for each run. */
  rockfalls?: Rockfalls;
  /**
   * Fleets besides the player's, each with its own base and rules the player can set (fleet B, C...). The
   * player's fleet (A) works from the base the map sets. See docs/competing-fleets-plan.md.
   */
  fleets?: FleetSpec[];
  /** A board at base (Common Picture): how far a live link reaches from base, in cells, and the fleet slots it costs. */
  board?: { reach: number; cost: number };
  /** An experiment has no quota: it runs until the storm, then reports what happened. */
  experiment?: { question: string; look: string[] };
  /** An experiment that also ends once the field is mined out: every deposit empty, none still to surface, and no ore on its way home. */
  endsMinedOut?: boolean;
  /**
   * Ore is a physical thing (All Hands). A worker about to dig sets its load down where it stands, and fetches it
   * once it hauls again; any hauler that comes across ore on the ground picks it up. Ore on the ground is ordinary
   * ground, walked over; no rubble is dropped or falls on it (a rockfall pushes it aside), and it is never
   * radioed: workers learn of it by seeing it.
   */
  groundOre?: boolean;
  /** The player sets only the rival's stance and how their haulers treat it: every other control is hidden, and fixed. */
  rivalOnly?: boolean;
  /** The player sets only the colony's growth (`GrowthPanel`): the fleet, news and right-of-way controls are hidden, and fixed. */
  growthOnly?: boolean;
  /** Forgers in the rival fleet (Lure): how they lay false trails. The player sets only `doubt`. */
  lure?: Lure;
  /**
   * A colony of mimics (Mimic): how its mimics lay the scent of the player's home. The mimic colony is the fleet
   * whose roles are ['mimic']; the player sets `suspicion`, `mimics` and `nest`.
   */
  mimic?: Mimic;
  /** Trade (Symbiosis): your colony and the miners exchange goods in the zone. The miners are the fleet whose roles are ['miner']. */
  trade?: Trade;
  /** Relocation: the colony may move its nest to another site. The player sets `quorum` and `listen`. */
  relocate?: Relocate;
  /** Camouflage (Hidden in Plain Sight): the ground has two shades, and your haulers dark or pale coats. */
  camo?: Camo;
  /**
   * The colony grows and dies (docs/growth.md): ore home pays for new agents, every agent eats from the
   * store, and agents die of age and of hunger. The rules are each fleet's `Config.growth`. The budget is
   * only the starting crew; the crew mix is the mix of the agents born.
   */
  growth?: boolean;
  /** Where the colony grows, how ore comes back. Unset: it does not. */
  ore?: OreSupply;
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
  /** Ore knocked loose by a guard, not a deposit of the map: the report leaves it out of its deposit table. */
  dropped?: boolean;
  /** 0 for deposits there from the start, otherwise the tick it surfaced. */
  surfaced: number;
  seen: number;
  seenBy: string;
  /** It was already empty when first seen (a rival got there first, say). */
  bare?: boolean;
  /** First tick any hauler knew it had ore, and how it found out. */
  known: number;
  knownHow: 'saw it' | 'radio' | 'trail' | 'survey' | 'board' | '';
  firstOre: number;
  emptied: number;
  delivered: number;
  /**
   * Missions with trade: the goods mined from it so far, and when first. Goods change hands in the trade zone, so
   * what a deposit gave can't be followed home; what was mined from it can.
   */
  mined?: number;
  firstMined?: number;
}

export type MomentKind = 'surfaced' | 'found' | 'known' | 'first-ore' | 'emptied' | 'planted' | 'deadlock' | 'trail' | 'dug' | 'opened' | 'closed' | 'cave-in' | 'knock' | 'uncovered' | 'extinct' | 'moved';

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
  /**
   * On missions with a rival fleet, a snapshot each time one of the rich deposits (see `isRich` in sim.ts) ran
   * out: how many rich deposits still held ore, and each fleet's ore home so far (by fleet id).
   * For drawing and the report only: no agent reads it.
   */
  richOut: RichOut[];
  /** On missions with a rival fleet, guards holding a rich deposit that still has ore, sampled with `delivered`. */
  richGuards: number[];
  /** All Hands (`Level.groundOre`): ore workers set down to dig, and ore picked back up off the ground, in units. */
  setDown: number;
  pickedUp: number;
  /**
   * Missions with forgers (Lure), the player's fleet's haulers, for the record only (no agent reads them): hauler-ticks
   * spent following false trails, false trails followed to their end, and trails of any kind followed to nothing.
   */
  lureTicks: number;
  /**
   * Camouflage, for the record only (no agent reads it): your haulers a guard caught (pushed or knocked), by whether
   * their coat matched the ground under them, so far, and sampled over the run; and by coat (dark, pale). A catch is
   * one encounter, not one tick of it: `lastCatch` holds, by guard id, the hauler it last touched and the tick.
   */
  caught: { hidden: number; shown: number; dark: number; pale: number };
  caughtHidden: number[];
  caughtShown: number[];
  lastCatch: Record<number, { prey: number; t: number }>;
  /**
   * Camouflage, for the record only (no agent reads it): times one of your haulers came within a rival guard's sight
   * and the guard missed it, its coat matching the ground, so far, and sampled over the run. One per encounter: an
   * encounter that begins unseen counts once. `lastSight` holds, by `guard:hauler`, the tick that guard last had the
   * hauler within its sight.
   */
  evaded: number;
  evadedSeries: number[];
  lastSight: Record<string, number>;
  /**
   * Camouflage, for the record only: each rival guard's search image, sampled over the run: the coat it was hunting
   * (1 dark, 0 pale), or null when it was hunting none. One entry per guard, in the order of `Agent.n`.
   */
  hunts: { n: number; coats: (0 | 1 | null)[] }[];
  misled: number;
  deadEnds: number;
  /** Missions with forgers, sampled with `delivered`: the player's haulers on a false trail, and hauler-seconds spent on false trails so far. */
  onLure: number[];
  lost: number[];
  /** Missions where the colony grows, the player's fleet's stocks and flows, sampled with `delivered`. Empty elsewhere. */
  growth: GrowthSample[];
  /**
   * Missions with mimics, for the record only (no agent reads it): ore duped haulers gave the mimics, haulers that took
   * up the scent of home, haulers that doubted it and went home, and trails the mimics laid, so far; ore each deposit
   * lost to the mimics (by deposit id); and the colonies sampled with `delivered`.
   */
  mimicry: { given: number; duped: number; doubted: number; trips: number; blind: number; byDeposit: Record<number, number> };
  mimicSeries: MimicSample[];
  /**
   * Missions with trade, for the record only: swaps hand to hand, failed meetings, goods left at a stash, goods set down
   * in the zone and taken up from it, by good; and the colonies sampled with `delivered`.
   */
  trade: { swaps: number; free: { trips: [number, number]; got: [number, number] }; stashed: number; dropped: Record<Good, number>; taken: Record<Good, number> };
  tradeSeries: TradeSample[];
  /** Missions where the colony may move, for the record only: its moves, and the vote by site, sampled with `delivered`. */
  moves: Move[];
  relocSeries: RelocSample[];
}

/** One sample of a run with trade (Trace.tradeSeries). Goods are running totals. */
export interface TradeSample {
  /** Living agents of your colony, and living miners. */
  host: number;
  miners: number;
  /** Ore your colony took home, food the miners took home, and swaps so far. */
  ore: number;
  food: number;
  swaps: number;
  /** Goods lying in the zone now. */
  lying: number;
}

/** One sample of a run with mimics (Trace.mimicSeries). Ore and haulers are running totals. */
export interface MimicSample {
  /** Living agents of the player's colony, and living mimics. */
  host: number;
  mimics: number;
  /** Ore the player's colony took home, ore duped haulers gave the mimics, haulers duped, and haulers that doubted. */
  home: number;
  given: number;
  duped: number;
  doubted: number;
}

/** One sample of a growing colony's stocks and flows (Trace.growth). Births, deaths and ore added are running totals. */
export interface GrowthSample {
  /** Living agents of each type the fleet fielded (a worker counts as a hauler), beacons apart. */
  pop: Partial<Record<Role, number>>;
  /** Ore in store. */
  store: number;
  /** Ore in deposits agents could reach (uncovered, not lying loose), and ore still buried. */
  ground: number;
  buried: number;
  /** Ore regrown in place, and surfaced, so far. */
  regrown: number;
  surfaced: number;
  born: number;
  aged: number;
  starved: number;
  /** Missions where the colony evolves: living haulers of each type, and ore brought home so far by each type. */
  genes?: number[];
  oreBy?: number[];
  /** Missions where colonies breed guards (Config.breed): each fleet's living guards and haulers. */
  guards?: { guards: number; haulers: number }[];
  /** Missions where colonies breed guards and evolve: each fleet's haulers of each type, and ore home so far by type. */
  byFleet?: { genes: number[]; oreBy: number[] }[];
}

/** One rich deposit running out, on a run with several fleets (Trace.richOut). */
export interface RichOut {
  t: number;
  left: number;
  delivered: number[];
}

export interface Sim {
  level: Level;
  /** The seed the run's map was built from, and the dice its chances were rolled from, so the report can replay it with an alternative rule set. */
  seed: number;
  dice: number;
  /**
   * Every side in the run: each fleet's rules, base, score, trails, radio rings and board. fleets[0] is
   * the player's (`player(s)` in sim.ts); agents act by their own fleet's (cfgOf, fleetOf).
   */
  fleets: Fleet[];
  /** How many times the rules were changed mid-run. */
  changes: number;
  /** Each mid-run change to the player's rules: when, and which settings, for the charts' markers. */
  changeLog: { t: number; keys: string[] }[];
  trace: Trace;
  grid: Grid;
  rand: () => number;
  rock: Uint8Array;
  /** The map has rubble. */
  hasRubble: boolean;
  /** Camouflage: each cell's ground, 1 dark or 0 pale; null where the ground is all one. */
  shade: Uint8Array | null;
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
  /** This run's rockfalls, drawn when it starts. */
  falls: Rockfall[];
  /** Dice for cave-ins, apart from the agents' dice. */
  caveRand: () => number;
  /** The map of the agent acting now, and null between turns. */
  view: Mind | null;
  deposits: Deposit[];
  agents: Agent[];
  byId: Map<number, Agent>;
  occ: Int32Array;
  seen: Uint8Array;
  free: Uint8Array;
  /** First sightings radioed with nobody in range to hear them. */
  unheard: number;
  log: LogEntry[];
  logV: number;
  tick: number;
  seenCount: number;
  /** Bumped whenever rock or fog changes, so the renderer knows to redraw terrain. */
  terrainV: number;
  passable: number;
  waitTicks: number;
  agentTicks: number;
  stuck: number;
  peakStuck: number;
  /** Times an agent on Shuffle gave up on a jammed path and took another way. */
  detours: number;
  /** Ground anyone on the map has seen, the player's fleets and any rival alike, and how many cells: the fog drawn by default. Drawing only. */
  shown: Uint8Array;
  shownCount: number;
  /** Ore guards knocked out of other fleets' haulers, every fleet's together (`Fleet.lost` is one fleet's); it lies where it fell. */
  spilled: number;
  /** Missions with trade: goods lying in the trade zone, by cell, and recent swaps (where and when), for drawing. */
  piles: Map<number, Pile>;
  swaps: { x: number; y: number; t: number }[];
  /** Ore lying on the ground, by cell (`Deposit.dropped`), while it has any left. */
  loose: Map<number, Deposit>;
  /** Deposits under rubble, not yet uncovered. Nobody knows of them; they join `deposits` only when uncovered. */
  buried: Buried[];
  /** Dice for where and when new ore surfaces, apart from the agents' dice. */
  oreRand: () => number;
  /** Tick the next deposit surfaces (`OreSupply` 'surface' and 'buried'), and ore regrown and surfaced so far. */
  nextOre: number;
  regrown: number;
  surfaced: number;
  /** How many loads guards knocked ore out of. */
  knocks: number;
  /** When the chatter log last noted a knock, so it notes one every so often. Log only. */
  knockNoted: number;
  /** How often guards pushed another fleet's agents aside. */
  shoves: number;
  /** The base of the agent acting now, which its routes home lead to. */
  home: Point;
  limit: number;
  quota: number;
  nextId: number;
  events: DepositEvent[];
  /** True distance from base. Map building and tests only; agents never read it. */
  distBase: Int16Array;
  over: Outcome;
}
