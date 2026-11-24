import { W } from './grid';
import type { Level } from './types';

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
    defaults: { comm: 'silent', scouts: 0, curiosity: 0.1, memory: 60, policy: 1, range: 12 },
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
    defaults: { comm: 'trails', scouts: 2, curiosity: 0.15, memory: 60, policy: 1, range: 12 },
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
    defaults: { comm: 'trails', scouts: 2, curiosity: 0.1, memory: 60, policy: 0, range: 12 },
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
    goal: 'Deliver 78 ore. Nearby deposits are small and will run out.',
    brief: 'New deposits surface later, but nobody tells the fleet. Old trails keep pointing at empty ground unless they fade.',
    quota: 78,
    time: 130,
    budget: 16,
    defaults: { comm: 'trails', scouts: 3, curiosity: 0.1, memory: 85, policy: 2, range: 12 },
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
    defaults: { comm: 'trails', scouts: 2, curiosity: 0.15, memory: 60, policy: 1, range: 12 },
    build(g) {
      const r = g.rand;
      g.setBase(4 + ((r() * 3) | 0), 6 + ((r() * 16) | 0));
      for (let i = 0; i < 9; i++) g.blob(10 + ((r() * 30) | 0), 2 + ((r() * 24) | 0), 1 + ((r() * 3) | 0));
      g.clearBase();
      const d = g.reach();
      let n = 0;
      let tries = 0;
      while (n < 7 && tries < 500) {
        tries++;
        const x = 6 + ((r() * 36) | 0);
        const y = 2 + ((r() * 24) | 0);
        const v = d[y * W + x];
        if (v < 9999 && v >= 14 && !g.nearDep(x, y, 7)) {
          g.dep(x, y, 1 + ((r() * 2) | 0), 6 + ((r() * 14) | 0));
          n++;
        }
      }
    },
  },
];

/** Fixed seed per scripted mission, so every retry is on the same map. */
export const levelSeed = (index: number) => 7 + index * 101;
