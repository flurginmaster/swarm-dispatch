import { describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LEVELS, levelSeed } from './levels';
import { createSim, runToEnd, withDefaults, player } from './sim';
import type { Settings, Sim } from './types';

/**
 * A fingerprint of every mission: how a run of it ends, down to where each agent stands, on the mission's
 * own seed and a few others. Refactors that should change nothing (such as giving the game fleets) must
 * leave every fingerprint exactly as it was. A change that is meant to alter play updates the fixture on
 * purpose: run `FINGERPRINT_WRITE=1 npx vitest run src/sim/fingerprint.test.ts`, and say so in the commit.
 */
const FIXTURE = fileURLToPath(new URL('./fingerprint.json', import.meta.url));
const SEEDS = [1000, 8919, 16838];

/** FNV-1a over a list of numbers. */
function hash(nums: number[]): string {
  let h = 0x811c9dc5;
  for (const n of nums) {
    const v = Math.round(n * 1000) | 0;
    for (let k = 0; k < 4; k++) {
      h ^= (v >>> (k * 8)) & 0xff;
      h = Math.imul(h, 0x01000193);
    }
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function fingerprint(s: Sim): string {
  const agents = s.agents.flatMap((a) => [a.id, a.x, a.y, a.carry, a.load, a.blocked, a.cd]);
  const deposits = s.deposits.flatMap((d) => [d.id, d.amt]);
  // The 0 stands where the rival's ore was counted before it became a fleet; it is counted with the other fleets now.
  const totals = [s.tick, player(s).delivered, 0, s.spilled, s.knocks, s.shoves, s.detours, s.waitTicks, s.agentTicks, s.peakStuck, ...s.fleets.slice(1).map((f) => f.delivered)];
  return `${s.over}:${s.tick}:${player(s).delivered}:${hash(totals)}:${hash(agents)}:${hash(deposits)}:${hash(s.trace.delivered)}`;
}

/** Other rules, so code paths the defaults never take are covered too. Each runs on the own seed and one other. */
const VARIANTS: Record<string, Partial<Settings>> = {
  silent: { comm: 'silent' },
  trails: { comm: 'trails', crew: { scout: 2 } },
  radio: { comm: 'radio', crew: { scout: 2 }, hops: 1 },
  stubborn: { policy: 0 },
  shuffle: { policy: 1 },
  priority: { policy: 2 },
  boardBase: { board: 'base', comm: 'silent' },
  boardLive: { board: 'live' },
  passive: { rival: 'passive' },
  pushyAvoid: { rival: 'pushy', contest: 'avoid' },
  hostileAvoid: { rival: 'hostile', contest: 'avoid' },
  beacons: { comm: 'radio', crew: { beacon: 4 } },
};

function all(): Record<string, string> {
  const out: Record<string, string> = {};
  LEVELS.forEach((level, i) => {
    const run = (patch: Partial<Settings>, seed: number) => {
      const d = level.defaults;
      return fingerprint(runToEnd(createSim(level, withDefaults(level, { ...d, ...patch, crew: { ...d.crew, ...patch.crew } }), seed)));
    };
    for (const seed of [levelSeed(i), ...SEEDS]) out[`${level.id}@${seed}`] = run({}, seed);
    // A mission that fixes everything but growth would only replay its defaults under these, at length.
    const variants = level.growthOnly ? { held: { growth: { ...level.defaults.growth!, cap: 40 } } } : VARIANTS;
    for (const [name, patch] of Object.entries(variants))
      for (const seed of [levelSeed(i), SEEDS[0]]) out[`${level.id}/${name}@${seed}`] = run(patch, seed);
  });
  return out;
}

describe('fingerprint', () => {
  it('every mission plays out exactly as recorded', () => {
    const now = all();
    if (process.env.FINGERPRINT_WRITE) {
      writeFileSync(FIXTURE, JSON.stringify(now, null, 2) + '\n');
      return;
    }
    const was = JSON.parse(readFileSync(FIXTURE, 'utf8')) as Record<string, string>;
    expect(now).toEqual(was);
  }, 900_000); // 148 s locally; GitHub runners have taken 208 to 352 s
});
