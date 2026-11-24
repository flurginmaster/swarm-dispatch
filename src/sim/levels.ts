import { UNREACHED } from './grid';
import type { Level, MapBuilder } from './types';

export const LEVELS: Level[] = [
  {
    id: 'first-light',
    name: 'First Light',
    concept: 'Division of labor',
    goal: 'Deliver 38 ore before the storm. One big deposit is out there somewhere in the dark.',
    brief: 'Haulers only see 2 cells. Scouts see 7 but carry nothing. Try silent, then add scouts and trails, and compare.',
    quota: 38,
    time: 100,
    budget: 12,
    defaults: { comm: 'silent', crew: { scout: 0 }, curiosity: 0.1, memory: 60, policy: 1, range: 12 },
    build(g) {
      g.setBase(5, 14);
      g.blob(14, 6, 2); g.blob(15, 22, 3); g.blob(24, 18, 2); g.blob(26, 8, 2); g.blob(36, 20, 3); g.blob(38, 6, 2);
      g.dep(31, 13, 3, 45);
    },
  },
  {
    id: 'needle-field',
    name: 'Needle Field',
    concept: 'Stigmergy vs. broadcast',
    goal: 'Deliver 42 ore from six small, scattered deposits.',
    brief: 'Trails are free but need scouts to walk each find home. Radio is instant but costs 3 of your budget. Decide which is worth it.',
    quota: 42,
    time: 105,
    budget: 14,
    defaults: { comm: 'trails', crew: { scout: 2 }, curiosity: 0.15, memory: 60, policy: 1, range: 12 },
    build(g) {
      g.setBase(4, 14);
      g.blob(12, 8, 3); g.blob(14, 20, 3); g.blob(24, 10, 2); g.blob(28, 20, 3); g.blob(34, 12, 2); g.blob(20, 14, 2);
      g.dep(22, 4, 1, 8); g.dep(38, 5, 1, 8); g.dep(30, 15, 1, 8); g.dep(40, 23, 1, 8); g.dep(17, 24, 1, 8); g.dep(10, 26, 1, 8);
    },
  },
  {
    id: 'the-gap',
    name: 'The Gap',
    concept: 'Coordination and deadlock',
    goal: 'Deliver 40 ore. Everything valuable is on the far side of a one-lane tunnel.',
    brief: 'Two agents meeting head-on in the tunnel both want the same cell. See what each right-of-way rule does about it.',
    quota: 40,
    time: 170,
    budget: 14,
    defaults: { comm: 'trails', crew: { scout: 2 }, curiosity: 0.1, memory: 60, policy: 0, range: 12 },
    build(g) {
      g.setBase(5, 14);
      g.rect(20, 0, 23, 27); g.carve(20, 14, 23, 14);
      g.blob(12, 6, 2); g.blob(12, 22, 2); g.blob(30, 10, 2); g.blob(30, 20, 2);
      g.dep(27, 14, 2, 14); g.dep(34, 6, 3, 25); g.dep(37, 14, 3, 25); g.dep(33, 23, 3, 25);
    },
  },
  {
    id: 'running-dry',
    name: 'Running Dry',
    concept: 'Adapting to change',
    goal: 'Deliver 76 ore. Nearby deposits are small and will run out.',
    brief: 'Two new deposits surface later, far apart, and nobody tells the fleet. A trail only forms once a scout walks a find home. How fast does news of a new find need to travel?',
    quota: 76,
    time: 130,
    budget: 16,
    defaults: { comm: 'trails', crew: { scout: 3 }, curiosity: 0.1, memory: 60, policy: 2, range: 12 },
    events: [
      { t: 500, x: 6, y: 4, r: 2, amt: 26 },
      { t: 850, x: 40, y: 24, r: 2, amt: 26 },
    ],
    build(g) {
      g.setBase(22, 14);
      g.blob(12, 10, 2); g.blob(32, 10, 2); g.blob(12, 19, 2); g.blob(32, 19, 2); g.blob(22, 7, 2); g.blob(22, 21, 2);
      g.dep(34, 14, 2, 12); g.dep(10, 14, 2, 12); g.dep(22, 25, 2, 12);
    },
  },
  {
    id: 'free-play',
    name: 'Free Play',
    concept: 'Emergence',
    random: true,
    goal: 'A new random map every time. Deliver about half of all the ore out there.',
    brief: 'No scripted lesson. Find the rule set that works on any map, not just one.',
    quota: 0,
    time: 140,
    budget: 14,
    defaults: { comm: 'trails', crew: { scout: 2 }, curiosity: 0.15, memory: 60, policy: 1, range: 12 },
    build: randomMap,
  },
  {
    id: 'sandbox',
    name: 'Sandbox',
    concept: 'Emergence at scale',
    random: true,
    size: 'large',
    goal: 'A random map four times the size, with a fleet to match. Deliver about half of all the ore.',
    brief: 'Zoom with the wheel or a pinch, drag to pan, and click an agent then Follow to ride along. Watch the patterns that only show up at scale.',
    quota: 0,
    time: 260,
    budget: 52,
    defaults: { comm: 'trails', crew: { scout: 8 }, curiosity: 0.15, memory: 70, policy: 2, range: 16 },
    build: randomMap,
  },
];

/**
 * Random rocks and deposits, scaled to the map. On the small map this draws exactly the
 * same numbers as the original Free Play generator, so existing seeds give the same maps.
 */
function randomMap(g: MapBuilder) {
  const r = g.rand;
  const k = g.w / 44;
  const area = k * k;
  // Counts grow with area; rock size and deposit spacing grow more slowly, so big maps stay open.
  const soft = Math.sqrt(k);
  g.setBase(4 + ((r() * 3) | 0), 6 + ((r() * (g.h - 12)) | 0));
  const blobs = Math.round(9 * area);
  for (let i = 0; i < blobs; i++)
    g.blob(10 + ((r() * (g.w - 14)) | 0), 2 + ((r() * (g.h - 4)) | 0), 1 + ((r() * Math.round(3 * soft)) | 0));
  g.clearBase();
  const d = g.reach();
  const want = Math.round(7 * area);
  const minFromBase = Math.round(14 * k);
  const spacing = Math.round(7 * soft);
  let n = 0;
  let tries = 0;
  while (n < want && tries < 500 * area) {
    tries++;
    const x = 6 + ((r() * (g.w - 8)) | 0);
    const y = 2 + ((r() * (g.h - 4)) | 0);
    const v = d[y * g.w + x];
    if (v < UNREACHED && v >= minFromBase && !g.nearDep(x, y, spacing)) {
      g.dep(x, y, 1 + ((r() * 2) | 0), 6 + ((r() * 14) | 0));
      n++;
    }
  }
}

/** Fixed seed per scripted mission, so every retry is on the same map. */
export const levelSeed = (index: number) => 7 + index * 101;
