import { TPS } from './grid';
import { createSim, rolesOf, runToEnd, starsFor, withDefaults } from './sim';
import type { Activity, Comm, Dig, Outcome, Policy, Settings, Sim } from './types';

/** Ticks as m:ss. */
export const clock = (t: number) => {
  const sec = Math.max(0, Math.round(t / TPS));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
};
const secs = (t: number) => `${Math.round(t / TPS)} s`;

const COMM_NAME: Record<Comm, string> = { silent: 'Silent', trails: 'Trails', radio: 'Radio' };
const POLICY_NAME: Record<Policy, string> = { 0: 'Stubborn', 1: 'Shuffle', 2: 'Priority' };

export const ACTIVITY_LABEL: Record<Activity, string> = {
  search: 'searching with no lead',
  lead: 'heading to known ore',
  ore: 'loading and carrying ore',
  dig: 'digging through rubble',
  wait: 'waiting on another agent',
};

/** Share of hauler time on each activity, in a fixed order. Digging only appears on maps with rubble. */
export function activityShares(s: Sim): { key: Activity; share: number }[] {
  const a = s.trace.activity;
  const keys: Activity[] = s.hasRubble ? ['search', 'lead', 'ore', 'dig', 'wait'] : ['search', 'lead', 'ore', 'wait'];
  const total = keys.reduce((n, k) => n + a[k], 0) || 1;
  return keys.map((key) => ({ key, share: a[key] / total }));
}

const DIG_NAME: Record<Dig, string> = { 0: 'Never dig', 1: 'Own line', 2: 'Follow the work' };

/**
 * What the digging came to: how much work went in, how much of it ended up in a tunnel someone
 * could walk through, and when the first one opened.
 */
function digStory(s: Sim): string[] {
  const tr = s.trace;
  const out: string[] = [];
  if (!tr.dug) {
    out.push(
      s.cfg.dig === 0
        ? 'Nobody dug, so every trip to the far side took the long way round.'
        : 'Nobody dug: no hauler had a reason to cross the rubble.',
    );
    return out;
  }
  const opened = tr.moments.find((m) => m.kind === 'opened');
  const wasted = tr.dug - tr.dugThrough;
  out.push(
    `Haulers put ${tr.dug} turns of digging into the rubble and cleared ${tr.cleared} cell${tr.cleared === 1 ? '' : 's'}. ` +
      (wasted
        ? `${wasted} of those turns (${Math.round((wasted / tr.dug) * 100)}%) went into rubble that was never dug all the way through.`
        : 'Every turn went into rubble that was dug all the way through.'),
  );
  out.push(
    opened
      ? `The first way through opened at ${clock(opened.t)}. ${opened.text.replace(/^[^:]*: /, 'After that, ').replace(/\.?$/, '.')}`
      : 'No tunnel ever broke through, so the digging never shortened a single trip.',
  );
  if (s.cfg.dig === 1 && wasted >= tr.dug * 0.3)
    out.push('Under Own line, each hauler dug where its own route met the rubble and ignored the hollows others had started, so the work was spread across many spots.');
  else if (s.cfg.dig === 2 && opened)
    out.push('Under Follow the work, each hauler counted rubble others had dug into as cheaper, so it chose those hollows. The work piled up in one place until it broke through. No hauler told another anything: the dug ground did.');
  return out;
}

/** Deposits some hauler still believes hold ore, and how much they really hold. */
function knownLeft(s: Sim) {
  let ore = 0;
  for (const d of s.deposits) {
    if (d.amt <= 0) continue;
    if (s.agents.some((a) => a.role === 'hauler' && a.known.get(d)?.has)) ore += d.amt;
  }
  return ore;
}

/** A plain-language account of the run, a few sentences long, built from what was recorded. */
export function story(s: Sim): string[] {
  const out: string[] = [];
  const tr = s.trace;
  if (s.over === 'win') {
    out.push(`Quota met at ${clock(s.tick)}, with ${clock(s.limit - s.tick)} to spare.`);
  } else if (s.over === 'lose') {
    out.push(`The storm hit with ${s.delivered} of ${s.quota} ore home: ${s.quota - s.delivered} short.`);
  }

  // Finding the ore.
  const deps = tr.deposits;
  const found = deps.filter((d) => d.seen >= 0);
  const missed = deps.filter((d) => d.seen < 0);
  if (!found.length) out.push('Nobody found a single deposit.');
  else if (deps.length === 1) out.push(`The fleet found the only deposit at ${clock(found[0].seen)}.`);
  else {
    const first = Math.min(...found.map((d) => d.seen));
    let line = `The fleet found ${found.length} of ${deps.length} deposits, the first at ${clock(first)}.`;
    if (missed.length) {
      const ore = missed.reduce((n, d) => n + d.amt0, 0);
      line += ` ${missed.length === 1 ? 'The one it never saw' : `The ${missed.length} it never saw`} held ${ore} ore.`;
    }
    out.push(line);
  }

  // Deposits that surfaced mid-run: how long until the fleet noticed.
  for (const d of deps.filter((x) => x.surfaced > 0)) {
    out.push(
      d.seen >= 0
        ? `${d.amt0} ore surfaced at (${d.x},${d.y}) at ${clock(d.surfaced)}. The fleet noticed ${secs(d.seen - d.surfaced)} later` +
            (d.delivered ? ` and brought ${d.delivered} of it home.` : ', but none of it came home.')
        : `${d.amt0} ore surfaced at (${d.x},${d.y}) at ${clock(d.surfaced)}, and nobody ever noticed.`,
    );
  }

  // How fast news of each find reached a hauler.
  const told = deps.filter((d) => d.seen >= 0 && d.known >= 0);
  const lags = told.map((d) => ({ d, lag: d.known - d.seen })).sort((p, q) => q.lag - p.lag);
  const unheard = deps.filter((d) => d.seen >= 0 && d.known < 0 && d.amt0 > 0);
  const slow = lags.find((l) => l.lag >= 10 * TPS);
  const HOW = { radio: ', and arrived by radio', trail: ', and arrived along a trail', 'saw it': ', and only when a hauler stumbled on it', '': '' };
  if (slow) {
    const { d, lag } = slow;
    out.push(
      `${d.seenBy} spotted ${d.amt0} ore at (${d.x},${d.y}) at ${clock(d.seen)}, but no hauler knew about it until ${clock(d.known)}. ` +
        `News took ${secs(lag)} to reach the fleet${HOW[d.knownHow]}.`,
    );
  } else if (told.length && told.every((d) => d.seenBy.startsWith('H'))) {
    out.push('Haulers found the ore themselves, so no news needed to travel.');
  } else if (lags.length) {
    out.push(`News travelled fast: every find reached a hauler within ${secs(lags[0].lag)} of being spotted.`);
  }
  const jam = tr.moments.find((m) => m.kind === 'deadlock');
  if (jam) out.push(`At ${clock(jam.t)}, ${jam.text.charAt(0).toLowerCase()}${jam.text.slice(1)}: a deadlock.`);
  if (unheard.length) {
    const d = unheard[0];
    out.push(
      `${d.seenBy} saw ore at (${d.x},${d.y}), but no hauler ever learned of it` +
        (unheard.length > 1 ? `, nor of ${unheard.length - 1} other find${unheard.length > 2 ? 's' : ''}.` : '.'),
    );
  }

  if (s.hasRubble) out.push(...digStory(s));

  // Where the haulers' time went, and what that says about the bottleneck.
  const share = Object.fromEntries(activityShares(s).map((a) => [a.key, a.share])) as Record<Activity, number>;
  const p = (v: number) => `${Math.round(v * 100)}%`;
  out.push(
    `Haulers spent ${p(share.search)} of their time searching with no lead, ${p(share.lead)} heading to known ore, ` +
      `${p(share.ore)} loading and carrying, ` +
      (s.hasRubble ? `${p(share.dig ?? 0)} digging, ` : '') +
      `and ${p(share.wait)} waiting on each other.`,
  );
  if (share.wait >= 0.15) out.push('That much waiting means traffic was a real limit: agents queued in narrow places.');
  else if (share.search >= 0.4) out.push('Most of the fleet spent the run with nothing to go on. Getting news to haulers sooner is the lever here.');
  else if (share.ore >= 0.55) out.push('Haulers were busy most of the run, so faster news would not help much. Distance and the number of haulers set the pace.');

  if (s.over === 'lose') {
    const left = knownLeft(s);
    out.push(
      !left
        ? 'When time ran out, the haulers knew of no ore left anywhere. The fleet ran out of leads, not time.'
        : share.search >= 0.4
          ? `When time ran out, ${left} ore still sat in deposits that at least one hauler knew about, but most haulers had never heard of them.`
          : `When time ran out, ${left} ore still sat in deposits the haulers knew about. They knew where to go, but ran out of time and hands.`,
    );
  }
  if (s.changes) out.push(`You changed the rules ${s.changes} time${s.changes === 1 ? '' : 's'} during the run. The replays below start from the rules you began with.`);
  return out;
}

export interface Variant {
  label: string;
  patch: Partial<Settings>;
}

export interface Replay extends Variant {
  over: Outcome;
  delivered: number;
  tick: number;
  stars: number;
  /** The player's own opening rules, replayed. */
  mine: boolean;
}

/** One-change alternatives to the rules the run started with, limited to what this mission lets the player change. */
export function variantsFor(s: Sim): Variant[] {
  const c = s.startCfg;
  const fixed = s.level.fixed ?? {};
  const roles = rolesOf(s.level);
  const out: Variant[] = [];
  if (fixed.comm === undefined)
    for (const comm of ['silent', 'trails', 'radio'] as Comm[])
      if (comm !== c.comm) out.push({ label: `${COMM_NAME[comm]} instead of ${COMM_NAME[c.comm]}`, patch: { comm } });
  if (s.hasRubble && fixed.dig === undefined)
    for (const dig of [0, 1, 2] as Dig[]) if (dig !== c.dig) out.push({ label: DIG_NAME[dig], patch: { dig } });
  const scouts = c.crew.scout ?? 0;
  out.push({ label: 'One more scout', patch: { crew: { ...c.crew, scout: scouts + 1 } } });
  if (scouts > 0) out.push({ label: 'One fewer scout', patch: { crew: { ...c.crew, scout: scouts - 1 } } });
  if (roles.includes('beacon') && c.comm === 'radio') {
    const b = c.crew.beacon ?? 0;
    out.push(b ? { label: 'No beacons', patch: { crew: { ...c.crew, beacon: 0 } } } : { label: 'Four beacons', patch: { crew: { ...c.crew, beacon: 4 } } });
  }
  if (fixed.policy === undefined)
    for (const policy of [0, 1, 2] as Policy[])
      if (policy !== c.policy) out.push({ label: `${POLICY_NAME[policy]} right of way`, patch: { policy } });
  if (c.comm === 'radio') {
    if (fixed.range === undefined && c.range + 6 <= 30) out.push({ label: `Radio range ${c.range + 6}`, patch: { range: c.range + 6 } });
    if (fixed.range === undefined && c.range - 6 >= 3) out.push({ label: `Radio range ${c.range - 6}`, patch: { range: c.range - 6 } });
    if (fixed.hops === undefined && c.hops < 4) out.push({ label: `${c.hops + 1} relay hop${c.hops ? 's' : ''}`, patch: { hops: c.hops + 1 } });
  }
  if (c.comm === 'trails' && fixed.memory === undefined) {
    if (c.memory <= 70) out.push({ label: 'Longer trail memory', patch: { memory: c.memory + 30 } });
    if (c.memory >= 30) out.push({ label: 'Shorter trail memory', patch: { memory: c.memory - 30 } });
  }
  return out;
}

/**
 * Rerun with the opening rules plus one change. Deterministic: with the run's own seed it is the
 * same map and the same dice. Other seeds roll new dice (and, on random missions, a new map).
 */
export function replay(s: Sim, v: Variant, seed = s.seed, mine = false): Replay {
  const level = s.level;
  const cfg = withDefaults(level, { ...s.startCfg, ...v.patch, crew: { ...s.startCfg.crew, ...v.patch.crew } });
  const r = runToEnd(createSim(level, cfg, seed));
  return { ...v, over: r.over, delivered: r.delivered, tick: r.tick, stars: starsFor(r), mine };
}

/** The player's own opening rules, replayed: matches the run exactly unless rules changed mid-run. */
export const MINE: Variant = { label: 'Your rules', patch: {} };
export const replayMine = (s: Sim, seed = s.seed) => replay(s, MINE, seed, true);

/** Seeds for the extra runs that show whether a result was luck. */
export const extraSeeds = (s: Sim, n = 4) => Array.from({ length: n }, (_, i) => s.seed + 1000 + i * 7919);
