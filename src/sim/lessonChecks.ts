import { expect } from 'vitest';
import { LEVELS, levelSeed } from './levels';
import { createSim, player, runToEnd, withDefaults } from './sim';
import { judge, LESSONS, runWith } from './lessons';

// Used only by the tests. Each claim is checked over paired runs on new dice: it must hold far more often than it
// fails, or the report would be teaching something the game does not show. Playing that many missions is slow, so
// the checks are spread over several files (lessons*.slow.test.ts), which run side by side: on separate machines in
// CI, and on separate processor cores with `npm test`.

const at = (id: string) => LEVELS.findIndex((l) => l.id === id);
const dice = (n: number) => Array.from({ length: n }, (_, k) => 1000 + k * 7919);

/** Missions slow enough for a file of their own. The files for the rest pick up every mission not named here. */
export const OWN_FILE = ['sandbox', 'evolution', 'co-evolution'];

/** Missions whose claim compares two sets of rules, by 40 pairs from each side. */
export const COMPARED = LEVELS.filter((l) => LESSONS[l.id].other && !l.growth).map((l) => l.id);
/** The same on missions where the colony grows, which are long and crowded: 8 pairs from each side. */
export const GROWING = LEVELS.filter((l) => LESSONS[l.id].other && l.growth).map((l) => l.id);
/** Missions whose claim is read off the run itself. */
export const OBSERVED = LEVELS.filter((l) => LESSONS[l.id].observe).map((l) => l.id);

/** The claim holds over 40 new dice, from the defaults and from the other side. */
export function checkCompared(id: string) {
  const li = at(id);
  const level = LEVELS[li];
  const lesson = LESSONS[id];
  const seeds = dice(40);
  const base = createSim(level, withDefaults(level), levelSeed(li));
  for (const start of [{}, lesson.other!(player(base).startCfg).patch]) {
    const s0 = createSim(level, withDefaults(level, { ...level.defaults, ...start, crew: { ...level.defaults.crew, ...start.crew } }), levelSeed(li));
    const side = lesson.other!(player(s0).startCfg);
    const stop = lesson.measure?.done;
    const v = seeds.map((seed) => judge(lesson, side, runWith(s0, {}, seed, stop), runWith(s0, side.patch, seed, stop)).verdict);
    const shown = v.filter((x) => x === 'shown').length;
    const against = v.filter((x) => x === 'against').length;
    expect(shown, id).toBeGreaterThanOrEqual(seeds.length * 0.4);
    expect(shown, id).toBeGreaterThan(against * 2);
  }
}

/**
 * Growth missions run 25 minutes with up to 150 agents, so the check is 8 pairs from each side, and the mission's
 * own seed, which must show the lesson. studies/boom.study.ts runs the full 40 pairs (docs/growth.md).
 */
export function checkGrowing(id: string) {
  const li = at(id);
  const level = LEVELS[li];
  const lesson = LESSONS[id];
  const seeds = dice(8);
  const base = createSim(level, withDefaults(level), levelSeed(li));
  for (const start of [{}, lesson.other!(player(base).startCfg).patch]) {
    const s0 = createSim(level, withDefaults(level, { ...level.defaults, ...start }), levelSeed(li));
    const side = lesson.other!(player(s0).startCfg);
    const stop = lesson.measure?.done;
    const judged = (seed: number) => judge(lesson, side, runWith(s0, {}, seed, stop), runWith(s0, side.patch, seed, stop)).verdict;
    expect(judged(levelSeed(li)), `${id} own seed`).toBe('shown');
    const v = seeds.map(judged);
    expect(v.filter((x) => x === 'shown').length, id).toBeGreaterThanOrEqual(seeds.length * 0.75);
    expect(v.filter((x) => x === 'against').length, id).toBe(0);
  }
}

/**
 * A claim about the run itself (All Hands, Evolution, Co-evolution) is held to the same bar on new dice, and the
 * first run players see never goes against it: it shows it, or could not tell (a road that reopened too late for
 * the turn back).
 */
export function checkObserved(id: string) {
  const li = at(id);
  const level = LEVELS[li];
  const seeds = dice(40);
  const observe = LESSONS[id].observe!;
  const run = (seed: number) => runToEnd(createSim(level, withDefaults(level), seed));
  expect(observe.of(run(levelSeed(li))).verdict, `${id} own seed`).not.toBe('against');
  const v = seeds.map((seed) => observe.of(run(seed)).verdict);
  const shown = v.filter((x) => x === 'shown').length;
  expect(shown, id).toBeGreaterThanOrEqual(seeds.length * 0.4);
  expect(shown, id).toBeGreaterThan(v.filter((x) => x === 'against').length * 2);
}
