import { LEVELS, levelSeed } from '../sim';

/**
 * Missions with more than one map or set of dice: a random map (Free Play, Sandbox), or ground that falls in at
 * random (Shifting Ground, All Hands). Opening one deals a new seed; the rest always play on their own seed.
 */
export const dealsNew = (levelIndex: number) => {
  const l = LEVELS[levelIndex];
  return !!(l.random || l.faults || l.rockfalls);
};

/** The button that deals a new seed, named for what changes: the map, or where the ground falls in on the same map. */
export function newSeedLabel(levelIndex: number): string | null {
  const l = LEVELS[levelIndex];
  if (l.random) return 'New map';
  // All Hands has a fault too, but its falls are the rockfalls.
  if (l.rockfalls) return 'New rockfalls';
  if (l.faults) return 'New cave-ins';
  return null;
}

/** A seed for a fresh deal: the mission's own seed, unless it deals new ones. */
export const freshSeed = (levelIndex: number, random: () => number = Math.random) =>
  dealsNew(levelIndex) ? (random() * 1e9) | 0 : levelSeed(levelIndex);

/**
 * The seed for the next run of a mission. Opening a mission, or asking for a new map, deals afresh. Reset map,
 * Try again and starting again after a run keep the current seed, so a player who changes one rule and runs
 * again is comparing like with like.
 */
export const seedForNext = (how: 'open' | 'new' | 'again', levelIndex: number, current: number, random?: () => number) =>
  how === 'again' ? current : freshSeed(levelIndex, random);
