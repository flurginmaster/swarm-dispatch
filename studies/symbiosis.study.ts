import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { TPS } from '../src/sim/grid';
import { LEVELS, levelSeed } from '../src/sim/levels';
import { createSim, runToEnd, withDefaults } from '../src/sim/sim';
import type { Exchange, Sim } from '../src/sim/types';

/**
 * Symbiosis (docs/symbiosis.md): your colony lives on ore only the miners mine, the miners on food only your haulers
 * mine. On each trip an agent brings the other colony's food with its colony's willingness to give, and otherwise
 * turns up at the trade zone empty-handed. Willingness against each way of trading, over 10 seeds (`1000 + k × 7919`)
 * and on the mission's own seed. Run with
 * `STUDY_OUT=symbiosis.out npx vitest run --config studies/vitest.config.ts studies/symbiosis.study.ts`. Slow: about
 * 15 minutes. SEEDS sets the count, GIVES (a comma list of yours:the miners') the rows, EX (drop, trade) the exchanges.
 */
test('symbiosis', () => {
  const li = LEVELS.findIndex((l) => l.id === 'symbiosis');
  const level = LEVELS[li];
  const N = Number(process.env.SEEDS ?? 10);
  const seeds = Array.from({ length: N }, (_, k) => 1000 + k * 7919);
  const own = levelSeed(li);
  const GIVES = (process.env.GIVES ?? '0.05:0.5,0.1:0.5,0.2:0.5,0.35:0.5,0.5:0.5,0.75:0.5,1:0.5,0.2:0.2,1:1')
    .split(',')
    .map((p) => p.split(':').map(Number) as [number, number]);
  const EXS = (process.env.EX ?? 'trade,drop').split(',') as Exchange[];
  const run = (exchange: Exchange, give: number, minerGive: number, seed: number) =>
    runToEnd(createSim(level, withDefaults(level, { ...level.defaults, exchange, give, minerGive }), seed));
  /** One run: who was alive at the end, when it ended, each colony's mean size over the run, and what each took home. */
  const measure = (s: Sim) => {
    const ser = s.trace.tradeSeries.filter(Boolean);
    // Who is alive is read off the agents: the last sample can come a moment before a colony's last agent dies.
    const host = s.agents.filter((a) => a.fleet === 0 && a.role !== 'beacon').length;
    const miners = s.agents.filter((a) => a.role === 'miner').length;
    return {
      both: host > 0 && miners > 0,
      youOnly: host > 0 && miners === 0,
      minersOnly: host === 0 && miners > 0,
      minutes: s.tick / TPS / 60,
      host: ser.reduce((n, p) => n + p.host, 0) / ser.length,
      miners: ser.reduce((n, p) => n + p.miners, 0) / ser.length,
      ore: s.fleets[0].delivered,
      food: s.fleets.find((f) => f.roles.includes('miner'))?.delivered ?? 0,
    };
  };
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  const lines = [
    `Seeds: ${N}, and the mission's own seed (${own}). Run ${level.time} s. Trade ${JSON.stringify(level.trade)}.`,
    '',
    'Mean size is each colony\'s agents averaged over the run (to its end). Ore home is what the miners gave your colony; food home is what your colony gave the miners.',
    '',
    '| Exchange | Yours : miners\' willingness | Both alive at the end | You only | Miners only | Mean end (min) | Mean size, yours / miners | Ore home / food home | Own seed |',
    '|---|---|---|---|---|---|---|---|---|',
  ];
  for (const ex of EXS)
    for (const [give, minerGive] of GIVES) {
      const rows = seeds.map((seed) => measure(run(ex, give, minerGive, seed)));
      const o = measure(run(ex, give, minerGive, own));
      lines.push(
        `| ${ex === 'drop' ? 'Drop and take' : 'Trade'} | ${give} : ${minerGive} | ${rows.filter((r) => r.both).length}/${N} | ${rows.filter((r) => r.youOnly).length}/${N} | ` +
          `${rows.filter((r) => r.minersOnly).length}/${N} | ${mean(rows.map((r) => r.minutes)).toFixed(1)} | ` +
          `${mean(rows.map((r) => r.host)).toFixed(0)} / ${mean(rows.map((r) => r.miners)).toFixed(0)} | ` +
          `${mean(rows.map((r) => r.ore)).toFixed(0)} / ${mean(rows.map((r) => r.food)).toFixed(0)} | ` +
          `${o.both ? 'both lived' : o.youOnly ? 'miners died' : o.minersOnly ? 'you died' : 'both died'} at ${o.minutes.toFixed(1)} min |`,
      );
    }
  writeFileSync(process.env.STUDY_OUT ?? 'symbiosis.out', lines.join('\n') + '\n');
}, 7_200_000);
