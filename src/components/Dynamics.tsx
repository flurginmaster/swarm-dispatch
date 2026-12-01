import { useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { TPS, TRACE_EVERY, clock, faultFlows } from '../sim';
import type { Sim } from '../sim';
import { pct } from '../game/format';

// Charts of how the run moved over time, rather than what it added up to. They share the ore chart's
// width and time axis, so a moment lines up across every chart in the report.
const CW = 640;
const PAD = { l: 34, r: 12, t: 10, b: 22 };
/** Samples per second of run time. */
const PER_S = TPS / TRACE_EVERY;

const tickOf = (sim: Sim, k: number) => Math.min(k * TRACE_EVERY, sim.tick);

/** The time axis and a crosshair that reports which sample the pointer is over. */
function useTimeAxis(sim: Sim, n: number) {
  const [hover, setHover] = useState<number | null>(null);
  const x = (t: number) => PAD.l + (t / sim.limit) * (CW - PAD.l - PAD.r);
  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * CW;
    const k = Math.round((((px - PAD.l) / (CW - PAD.l - PAD.r)) * sim.limit) / TRACE_EVERY);
    setHover(k >= 0 && k < n ? k : null);
  };
  const minutes = Array.from({ length: Math.floor(sim.limit / (60 * TPS)) + 1 }, (_, k) => k * 60 * TPS);
  const step = minutes.length > 9 ? 2 : 1;
  return { hover, x, onMove, onLeave: () => setHover(null), minutes: minutes.filter((_, i) => i % step === 0) };
}

function Axis({ h, x, minutes, yTicks, y }: { h: number; x: (t: number) => number; minutes: number[]; yTicks: number[]; y: (v: number) => number }) {
  return (
    <>
      {yTicks.map((v) => (
        <g key={v}>
          <line className="grid" x1={PAD.l} x2={CW - PAD.r} y1={y(v)} y2={y(v)} />
          <text className="axis" x={PAD.l - 6} y={y(v) + 4} textAnchor="end">{v}</text>
        </g>
      ))}
      {minutes.map((t) => (
        <text key={t} className="axis" x={x(t)} y={h - 6} textAnchor={x(t) > CW - PAD.r - 12 ? 'end' : 'middle'}>{clock(t)}</text>
      ))}
    </>
  );
}

/** A tidy top for an axis: 1, 2 or 5 times a power of ten. */
function niceTop(v: number) {
  const m = Math.max(1, v);
  const p = 10 ** Math.floor(Math.log10(m));
  return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map((f) => f * p).find((c) => c >= m)!;
}

// ---------------------------------------------------------------- stock and flow

/**
 * The fault zone as a stock with an inflow and an outflow: rubble lying in it, how fast it falls in,
 * and how fast diggers carry it out. Where the outflow runs below the inflow, rubble builds up.
 */
export function FlowChart({ sim }: { sim: Sim }) {
  const stock = sim.trace.faultStock;
  const n = stock.length;
  const { hover, x, onMove, onLeave, minutes } = useTimeAxis(sim, n);
  if (n < 2) return null;
  const { inflow, outflow, fellAll, outAll, meanIn, capacity, ratio, peakK, emptyShare } = faultFlows(sim);
  const last = n - 1;

  const H1 = 120;
  const H2 = 120;
  const sTop = niceTop(Math.max(...stock));
  const fTop = niceTop(Math.max(...inflow, ...outflow));
  const y1 = (v: number) => H1 - PAD.b - (v / sTop) * (H1 - PAD.t - PAD.b);
  const y2 = (v: number) => H2 - PAD.b - (v / fTop) * (H2 - PAD.t - PAD.b);
  const line = (vals: number[], y: (v: number) => number) => vals.map((v, k) => `${x(tickOf(sim, k)).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const area = `${x(0)},${y1(0)} ${line(stock, y1)} ${x(tickOf(sim, n - 1))},${y1(0)}`;

  const ht = hover != null ? tickOf(sim, hover) : 0;
  return (
    <div className="chart flow">
      <div className="tiles">
        <div className="tile">
          <span>Falling in, on average</span>
          <b>{Math.round(meanIn)}<small>/min ({fellAll} in all)</small></b>
        </div>
        <div className="tile">
          <span>Crew's clearing capacity</span>
          <b>{capacity > 0 ? Math.round(capacity) : '—'}<small>{capacity > 0 ? '/min with rubble to spare' : ' never had rubble to spare'}</small></b>
        </div>
        <div className="tile">
          <span>Capacity ÷ inflow</span>
          <b>{ratio > 0 ? ratio.toFixed(2) : '—'}</b>
        </div>
        <div className="tile">
          <span>Most rubble in the canyon</span>
          <b>{stock[peakK]} <small>at {clock(tickOf(sim, peakK))}</small></b>
        </div>
      </div>
      <p className="note">
        {fellAll === 0
          ? 'Nothing fell into the canyon this run.'
          : capacity === 0
            ? `Diggers carried out ${outAll} of the ${fellAll} units that fell in. Rubble never piled up enough to show how fast this crew can clear.`
            : `Rubble fell in at ${Math.round(meanIn)} a minute on average, in bursts. While there was rubble to spare, this crew carried out ${Math.round(capacity)} a minute${
                ratio >= 1
                  ? ': at least the average collapse, so the canyon drains between bursts'
                  : ratio >= 0.85
                    ? ': a little under the average collapse, so a run of cave-ins gets ahead of it and the road closes for a while'
                    : ': well under the average collapse, so rubble builds up and the road closes for longer and longer'
              }. Across many runs, crews at 1.0 or more held the road open nine-tenths of the end of the run or better. The canyon was empty ${pct(emptyShare)} of the time; then diggers can only carry out what falls in, which is keeping up, not a limit.`}
      </p>
      <svg viewBox={`0 0 ${CW} ${H1}`} role="img" aria-label={`Rubble in the canyon over time, ending at ${stock[last]} units`} onPointerMove={onMove} onPointerLeave={onLeave}>
        <Axis h={H1} x={x} minutes={minutes} yTicks={[0, sTop / 2, sTop]} y={y1} />
        <polygon className="stock-area" points={area} />
        <polyline className="series" points={line(stock, y1)} />
        {hover != null && <line className="cross" x1={x(ht)} x2={x(ht)} y1={PAD.t} y2={H1 - PAD.b} />}
      </svg>
      <svg viewBox={`0 0 ${CW} ${H2}`} role="img" aria-label={`Rubble falling in and carried out, units a minute. On average ${Math.round(meanIn)} fell in a minute; the crew carried out up to ${Math.round(capacity)}.`} onPointerMove={onMove} onPointerLeave={onLeave}>
        <Axis h={H2} x={x} minutes={minutes} yTicks={[0, fTop / 2, fTop]} y={y2} />
        <polyline className="flow-in" points={line(inflow, y2)} />
        <polyline className="flow-out" points={line(outflow, y2)} />
        {hover != null && <line className="cross" x1={x(ht)} x2={x(ht)} y1={PAD.t} y2={H2 - PAD.b} />}
      </svg>
      <ul className="legend-row">
        <li><i className="s1" /> rubble lying in the canyon (units, top)</li>
        <li><i className="s2" /> falling in (units a minute)</li>
        <li><i className="s3" /> carried out by diggers (units a minute)</li>
      </ul>
      <div className="chart-read" aria-live="polite">
        {hover != null ? (
          <>
            <b>{clock(ht)}</b> · {stock[hover]} units in the canyon · falling in {Math.round(inflow[hover])}/min · carried out {Math.round(outflow[hover])}/min
          </>
        ) : (
          <span>Hover either chart to read it. Where the green line runs below the orange one, rubble is building up.</span>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- activity over time

/**
 * How many agents were doing each thing, over the run, stacked. Totals hide what this shows: convoys,
 * jams that come and go, a fleet that runs out of leads.
 */
export function ActivityTimeline<K extends string>({
  sim, series, keys, slot, label, who, total,
}: { sim: Sim; series: Record<K, number>[]; keys: K[]; slot: Record<K, string>; label: Record<K, string>; who: string; total?: number }) {
  const n = series.length;
  const { hover, x, onMove, onLeave, minutes } = useTimeAxis(sim, n);
  if (n < 2) return null;
  // The scale is the whole group. Where agents switch task, that is every worker, not however many were
  // on this task at the start (none were digging then).
  const count = total ?? (Math.max(0, ...series.map((r) => keys.reduce((a, k) => a + r[k], 0))) || 1);
  // Smoothed over 5 s, so single steps in and out of a state do not turn the chart to noise.
  const half = Math.floor((5 * PER_S) / 2);
  const smooth = (k: number, key: K) => {
    let sum = 0;
    let m = 0;
    for (let j = Math.max(0, k - half); j <= Math.min(n - 1, k + half); j++, m++) sum += series[j][key];
    return sum / m;
  };
  const vals = series.map((_, k) => keys.map((key) => smooth(k, key)));
  const H = 140;
  const y = (v: number) => H - PAD.b - (v / count) * (H - PAD.t - PAD.b);
  const bands = keys.map((_, b) => {
    const top = vals.map((v, k) => `${x(tickOf(sim, k)).toFixed(1)},${y(v.slice(0, b + 1).reduce((a, c) => a + c, 0)).toFixed(1)}`);
    const bottom = vals.map((v, k) => `${x(tickOf(sim, k)).toFixed(1)},${y(v.slice(0, b).reduce((a, c) => a + c, 0)).toFixed(1)}`).reverse();
    return [...top, ...bottom].join(' ');
  });
  const ht = hover != null ? tickOf(sim, hover) : 0;
  return (
    <div className="chart timeline">
      <svg viewBox={`0 0 ${CW} ${H}`} role="img" aria-label={`How many of the ${count} ${who} were doing each thing, over the run`} onPointerMove={onMove} onPointerLeave={onLeave}>
        <Axis h={H} x={x} minutes={minutes} yTicks={[0, count]} y={y} />
        {bands.map((pts, b) => (
          <polygon key={keys[b]} className={`band ${slot[keys[b]]}`} points={pts} />
        ))}
        {hover != null && <line className="cross" x1={x(ht)} x2={x(ht)} y1={PAD.t} y2={H - PAD.b} />}
      </svg>
      <div className="chart-read" aria-live="polite">
        {hover != null ? (
          <>
            <b>{clock(ht)}</b>
            {keys.map((k) => (
              <span key={k}> · {series[hover][k]} {label[k]}</span>
            ))}
          </>
        ) : (
          <span>How many of the {count} {who} were doing each thing, moment by moment. Hover to read it; the bar below adds it up.</span>
        )}
      </div>
    </div>
  );
}

/**
 * Workers switching task (All Hands): how many were hauling and how many digging, moment by moment, whatever
 * each was doing within its task. Shaded where the road was shut, over the bands; a dashed line at each rockfall, marked where
 * it closed the road.
 */
export function RoleTimeline({ sim }: { sim: Sim }) {
  const haul = sim.trace.haulerSeries;
  const dig = sim.trace.diggerSeries;
  const n = Math.min(haul.length, dig.length);
  const { hover, x, onMove, onLeave, minutes } = useTimeAxis(sim, n);
  if (n < 2) return null;
  const sum = (r: Record<string, number> | undefined) => (r ? Object.values(r).reduce((a, b) => a + b, 0) : 0);
  const rows = Array.from({ length: n }, (_, k) => ({ dig: sum(dig[k]), haul: sum(haul[k]) }));
  const count = Math.max(1, ...rows.map((r) => r.dig + r.haul));
  const H = 150;
  const y = (v: number) => H - PAD.b - (v / count) * (H - PAD.t - PAD.b);
  const pts = (lo: (k: number) => number, hi: (k: number) => number) => {
    const top = rows.map((_, k) => `${x(tickOf(sim, k)).toFixed(1)},${y(hi(k)).toFixed(1)}`);
    const bottom = rows.map((_, k) => `${x(tickOf(sim, k)).toFixed(1)},${y(lo(k)).toFixed(1)}`).reverse();
    return [...top, ...bottom].join(' ');
  };
  // Stretches with the road shut, from the route samples.
  const open = sim.level.route?.open ?? Infinity;
  const shut: [number, number][] = [];
  // Laid out as the ore chart's road strip lays it out, so the two line up.
  for (let k = 0; k < sim.trace.route.length; k++) {
    if (sim.trace.route[k] <= open) continue;
    const t0 = k * TRACE_EVERY;
    const t1 = Math.min((k + 1) * TRACE_EVERY, sim.tick);
    const last = shut[shut.length - 1];
    if (last && last[1] === t0) last[1] = t1;
    else shut.push([t0, t1]);
  }
  const falls = sim.falls.filter((f) => f.t <= sim.tick);
  const ht = hover != null ? tickOf(sim, hover) : 0;
  const shutAt = (t: number) => shut.some(([a, b]) => t >= a && t < b);
  return (
    <div className="chart timeline">
      <svg viewBox={`0 0 ${CW} ${H}`} role="img" aria-label={`How many of the ${count} workers were hauling and how many digging, over the run`} onPointerMove={onMove} onPointerLeave={onLeave}>
        <Axis h={H} x={x} minutes={minutes} yTicks={[0, count]} y={y} />
        <polygon className="band s2" points={pts(() => 0, (k) => rows[k].dig)} />
        <polygon className="band s3" points={pts((k) => rows[k].dig, (k) => rows[k].dig + rows[k].haul)} />
        {/* Over the bands: every worker is hauling or digging, so they fill the chart. */}
        {shut.map(([a, b]) => (
          <rect key={a} className="shut-span" x={x(a)} y={PAD.t} width={Math.max(1, x(b) - x(a))} height={H - PAD.t - PAD.b} />
        ))}
        {falls.map((f) => (
          <g key={f.t}>
            <line className="phase-mark" x1={x(f.t)} x2={x(f.t)} y1={PAD.t} y2={H - PAD.b} />
            {f.closes && <text className="axis" x={x(f.t) + 3} y={PAD.t + 9}>road shut</text>}
          </g>
        ))}
        {hover != null && <line className="cross" x1={x(ht)} x2={x(ht)} y1={PAD.t} y2={H - PAD.b} />}
      </svg>
      <ul className="legend-row">
        <li><i className="s3" /> hauling</li>
        <li><i className="s2" /> digging</li>
        <li><i className="shut-key" /> road shut</li>
        <li><i className="fall-key" /> rockfall</li>
      </ul>
      <div className="chart-read" aria-live="polite">
        {hover != null ? (
          <>
            <b>{clock(ht)}</b>
            <span> · {rows[hover].haul} hauling · {rows[hover].dig} digging{shutAt(ht) ? ' · road shut' : ''}</span>
          </>
        ) : (
          <span>Every worker is either hauling or digging, whatever it is doing within that task. Watch the digging rise after each fall that shuts the road, and fall away once it opens. Hover to read it.</span>
        )}
      </div>
    </div>
  );
}
