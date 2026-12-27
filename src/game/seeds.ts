import { LEVELS, levelSeed } from '../sim';

/**
 * Every start of a run rolls new dice: its chances (where agents wander, what each happens to pick, where ground
 * falls in) are never the same twice. The map stays: a scripted mission's is laid out by hand, and a random one
 * (Free Play, Sandbox) keeps its map until the player asks for a new one.
 */
export const newMaps = (levelIndex: number) => !!LEVELS[levelIndex].random;

/** The button that deals a new map, on the missions whose maps are random. */
export function newSeedLabel(levelIndex: number): string | null {
  return newMaps(levelIndex) ? 'New map' : null;
}

/** New dice for a run. */
export const freshDice = (random: () => number = Math.random) => (random() * 1e9) | 0;

/**
 * The seed the next run's map is built from. A scripted mission's map is its own. A random one is dealt afresh on
 * opening the mission or asking for a new map, and kept otherwise (Reset map, Try again, starting again after a run).
 */
export const mapSeedFor = (how: 'open' | 'new' | 'again', levelIndex: number, current: number, random?: () => number) =>
  !newMaps(levelIndex) ? levelSeed(levelIndex) : how === 'again' ? current : freshDice(random);
