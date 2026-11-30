import { test } from 'vitest';
import { appendFileSync } from 'node:fs';
import { LEVELS, levelSeed } from '../src/sim/levels';
import { createSim, player, rivalFleet, step, withDefaults } from '../src/sim/sim';
import type { Settings, Sim } from '../src/sim/types';
/**
 * Contested Ground, phase by phase: does the rival's edge grow as the ore left narrows to fewer places?
 * Each run is cut into phases by how many of the three rich deposits on the centre line still hold ore
 * (3, 2, 1, then none: only the small deposits by the bases and loose ore). For each phase, over 40 seeds
 * (SEEDS) and the mission's own seed: the player's share of the ore brought home in it, how long it lasted,
 * the guards per rich deposit left, and the knocks and pushes in it. A passive rival is the control.
 * Ore is counted when it reaches a base, a trip after it was mined, so a phase's ore lags it a little.
 * Writes to OUT (a file), or prints. Run with
 * `npx vitest run --config studies/vitest.config.ts studies/phases.study.ts`. See docs/rival-fleets.md.
 */
test('phases', () => {
  const out = (l: string) => (process.env.OUT ? appendFileSync(process.env.OUT, l) : process.stdout.write(l));
  const li = LEVELS.findIndex((l) => l.id === 'contested-ground');
  const level = LEVELS[li];
  const n = Number(process.env.SEEDS ?? 40);
  const seeds = [...Array.from({ length: n }, (_, k) => 1000 + k * 7919), levelSeed(li)];
  const rich = (s: Sim) => s.deposits.filter((d) => !d.dropped && d.amt0 >= 70);
  const PHASES = [3, 2, 1, 0];
  for (const [rival, contest] of [['passive', 'share'], ['pushy', 'share'], ['pushy', 'avoid'], ['hostile', 'share'], ['hostile', 'avoid']] as const) {
    // Per phase, summed over the 40 seeds: ore home by each fleet, ticks, guard-ticks on live rich deposits, knocks, pushes.
    const sum = PHASES.map(() => ({ you: 0, them: 0, ticks: 0, guardTicks: 0, depTicks: 0, knocks: 0, shoves: 0, runs: 0 }));
    let ownLine = '';
    for (const seed of seeds) {
      const s = createSim(level, withDefaults(level, { ...level.defaults, rival, contest } as Partial<Settings>), seed);
      const mine = player(s), theirs = rivalFleet(s)!;
      const seen = new Set<number>();
      const own = PHASES.map(() => ({ you: 0, them: 0 }));
      while (!s.over) {
        const live = rich(s).filter((d) => d.amt > 0);
        const ph = PHASES.indexOf(live.length);
        const [y0, t0, k0, s0] = [mine.delivered, theirs.delivered, s.knocks, s.shoves];
        step(s);
        const p = sum[ph];
        if (seed !== levelSeed(li)) {
          p.you += mine.delivered - y0; p.them += theirs.delivered - t0; p.ticks++;
          p.knocks += s.knocks - k0; p.shoves += s.shoves - s0;
          if (live.length) { p.depTicks += live.length; p.guardTicks += s.agents.filter((g) => g.role === 'guard' && g.target && live.includes(g.target)).length; }
          if (!seen.has(ph)) { seen.add(ph); p.runs++; }
        } else { own[ph].you += mine.delivered - y0; own[ph].them += theirs.delivered - t0; }
      }
      if (seed === levelSeed(li)) ownLine = own.map((o, i) => `${PHASES[i]}: ${o.you + o.them ? Math.round((o.you / (o.you + o.them)) * 100) + '%' : '-'}`).join(', ');
    }
    out(`\n${rival} rival, you ${contest === 'share' ? 'work alongside' : 'keep clear'}\n`);
    out('rich deposits left | runs | avg length | ore home (you / rival) | your share | guards per rich deposit | knocks | pushes\n');
    sum.forEach((p, i) => {
      const tot = p.you + p.them;
      out(`${PHASES[i]} | ${p.runs} | ${(p.ticks / n / 10).toFixed(0)} s | ${(p.you / n).toFixed(1)} / ${(p.them / n).toFixed(1)} | ${tot ? ((p.you / tot) * 100).toFixed(1) + '%' : '-'} | ${p.depTicks ? (p.guardTicks / p.depTicks).toFixed(2) : '-'} | ${(p.knocks / n).toFixed(1)} | ${(p.shoves / n).toFixed(0)}\n`);
    });
    out(`own seed, your share by phase: ${ownLine}\n`);
  }
}, 900_000);
