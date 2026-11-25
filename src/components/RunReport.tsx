import { useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  ACTIVITY_LABEL, DIG_ACTIVITY_LABEL, MINE, TRACE_EVERY, activityShares, clock, debrief, digShares, extraSeeds, replay,
  starsFor, stats, story, variantsFor,
} from '../sim';
import type { Activity, DigActivity, Moment, Replay, Sim, Variant } from '../sim';
import { pct, starString } from '../game/format';

interface Props {
  sim: Sim;
  hasNext: boolean;
  onRetry: () => void;
  onNext: () => void;
  onClose: () => void;
}

/** The end-of-run report: what happened, why, and what one different rule would have done. */
export function RunReport({ sim, hasNext, onRetry, onNext, onClose }: Props) {
  const primary = useRef<HTMLButtonElement>(null);
  useEffect(() => primary.current?.focus(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const won = sim.over === 'win';
  const stars = starsFor(sim);
  const { explored, waitFrac } = stats(sim);
  const lines = useMemo(() => story(sim), [sim]);
  const tips = useMemo(() => debrief(sim), [sim]);

  return (
    <div className="report-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <article className="report" role="dialog" aria-modal="true" aria-labelledby="report-title">
        <header className="report-head">
          <div>
            <span className="tag">{sim.level.name} · run report</span>
            <h2 id="report-title">{won ? 'Quota met' : 'The storm hit first'}</h2>
          </div>
          <div className="stars" aria-label={`${stars} of 3 stars`}>
            {starString(stars)}
          </div>
        </header>

        <div className="tiles">
          <Tile label="Ore home" value={`${sim.delivered} / ${sim.quota}`} />
          <Tile label={won ? 'Finished at' : 'Ran for'} value={clock(sim.tick)} />
          <Tile label="Mapped" value={pct(explored)} />
          <Tile label="Agent time waiting" value={pct(waitFrac)} />
        </div>

        <section>
          <h3>What happened</h3>
          <ul className="story">
            {lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </section>

        <section>
          <h3>Ore home over time</h3>
          <OreChart sim={sim} />
        </section>

        <section>
          <h3>Where the haulers' time went</h3>
          <ActivityBar sim={sim} />
        </section>

        {digShares(sim).length > 0 && (
          <section>
            <h3>Where the diggers' time went</h3>
            <DigBar sim={sim} />
          </section>
        )}

        <section>
          <h3>Each deposit</h3>
          <DepositTable sim={sim} />
        </section>

        <section>
          <h3>Same map, one change</h3>
          <WhatIf sim={sim} />
        </section>

        <section>
          <h3>What to try</h3>
          <ul className="story">
            {tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>

        <div className="btns">
          <button ref={primary} type="button" className="btn primary" onClick={onRetry}>
            Try again
          </button>
          {won && hasNext && (
            <button type="button" className="btn" onClick={onNext}>
              Next mission
            </button>
          )}
          <button type="button" className="btn" onClick={onClose}>
            Look at the map
          </button>
        </div>
      </article>
    </div>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="tile">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

// ---------------------------------------------------------------- ore over time

const MOMENT_SHOWN: Moment['kind'][] = ['found', 'known', 'first-ore', 'emptied', 'surfaced', 'deadlock', 'planted', 'dug', 'opened'];
const CW = 640;
const CH = 210;
const PAD = { l: 34, r: 12, t: 12, b: 34 };

/** Ore delivered against the clock, with the quota as a reference line and key moments on a lane below. */
function OreChart({ sim }: { sim: Sim }) {
  const series = sim.trace.delivered;
  const moments = sim.trace.moments.filter((m) => MOMENT_SHOWN.includes(m.kind));
  const yMax = Math.max(sim.quota, sim.delivered, 1) * 1.08;
  const x = (t: number) => PAD.l + (t / sim.limit) * (CW - PAD.l - PAD.r);
  const y = (v: number) => CH - PAD.b - (v / yMax) * (CH - PAD.t - PAD.b);
  const pts = series.map((v, i) => `${x(Math.min(i * TRACE_EVERY, sim.tick)).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const onMove = (e: ReactPointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * CW;
    const t = ((px - PAD.l) / (CW - PAD.l - PAD.r)) * sim.limit;
    const i = Math.round(t / TRACE_EVERY);
    setHover(i >= 0 && i < series.length ? i : null);
  };
  const ht = hover != null ? Math.min(hover * TRACE_EVERY, sim.tick) : 0;
  const near = hover != null ? moments.filter((m) => Math.abs(m.t - ht) <= 25) : [];
  const minutes = Array.from({ length: Math.floor(sim.limit / 600) + 1 }, (_, k) => k * 600);
  const yTicks = [0, Math.round(sim.quota / 2), sim.quota];

  return (
    <div className="chart">
      <svg
        ref={svgRef} viewBox={`0 0 ${CW} ${CH}`} role="img"
        aria-label={`Ore delivered over time: ${sim.delivered} of ${sim.quota} by ${clock(sim.tick)}`}
        onPointerMove={onMove} onPointerLeave={() => setHover(null)}
      >
        {yTicks.map((v) => (
          <g key={v}>
            <line className="grid" x1={PAD.l} x2={CW - PAD.r} y1={y(v)} y2={y(v)} />
            {v > 0 && <text className="axis" x={PAD.l - 6} y={y(v) + 4} textAnchor="end">{v}</text>}
          </g>
        ))}
        {minutes.map((t) => (
          <text key={t} className="axis" x={x(t)} y={CH - PAD.b + 14} textAnchor="middle">{clock(t)}</text>
        ))}
        <line className="quota" x1={PAD.l} x2={CW - PAD.r} y1={y(sim.quota)} y2={y(sim.quota)} />
        <text className="axis" x={CW - PAD.r} y={y(sim.quota) - 5} textAnchor="end">quota {sim.quota}</text>
        <polyline className="series" points={pts} />
        <circle className="series-end" cx={x(sim.tick)} cy={y(sim.delivered)} r={4} />
        {/* Key moments, as ticks on a lane under the axis. */}
        {moments.map((m, k) => (
          <line
            key={k} className={`moment${near.includes(m) ? ' on' : ''}`}
            x1={x(m.t)} x2={x(m.t)} y1={CH - PAD.b + 20} y2={CH - PAD.b + 28}
          />
        ))}
        {hover != null && <line className="cross" x1={x(ht)} x2={x(ht)} y1={PAD.t} y2={CH - PAD.b} />}
      </svg>
      <div className="chart-read" aria-live="polite">
        {hover != null ? (
          <>
            <b>{series[hover]} ore</b> at {clock(ht)}
            {near.map((m, k) => (
              <span key={k}> · {m.text}</span>
            ))}
          </>
        ) : (
          <span>Hover the chart to read it. Ticks under the time axis mark key moments.</span>
        )}
      </div>
      <details>
        <summary>Every key moment ({moments.length})</summary>
        <ol className="moments">
          {moments.map((m, k) => (
            <li key={k}>
              <time>{clock(m.t)}</time> {m.text}
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}

// ---------------------------------------------------------------- hauler time

const ACTIVITY_SLOT: Record<Activity, string> = { search: 's1', lead: 's2', ore: 's3', wait: 's4' };
const DIG_SLOT: Record<DigActivity, string> = { search: 's1', dig: 's2', carry: 's3', wait: 's4' };

function ActivityBar({ sim }: { sim: Sim }) {
  return <StackBar shares={activityShares(sim)} slot={ACTIVITY_SLOT} label={ACTIVITY_LABEL} />;
}

function DigBar({ sim }: { sim: Sim }) {
  return <StackBar shares={digShares(sim)} slot={DIG_SLOT} label={DIG_ACTIVITY_LABEL} />;
}

/** One stacked bar of time shares, with a legend that names every part. */
function StackBar<K extends string>({
  shares, slot, label,
}: { shares: { key: K; share: number }[]; slot: Record<K, string>; label: Record<K, string> }) {
  return (
    <div className="activity">
      <div className="stack" role="img" aria-label={shares.map((a) => `${pct(a.share)} ${label[a.key]}`).join(', ')}>
        {shares.map((a) =>
          a.share > 0.004 ? (
            <i key={a.key} className={slot[a.key]} style={{ flexGrow: a.share }} title={`${pct(a.share)} ${label[a.key]}`}>
              {a.share >= 0.08 ? pct(a.share) : ''}
            </i>
          ) : null,
        )}
      </div>
      <ul className="legend-row">
        {shares.map((a) => (
          <li key={a.key}>
            <i className={slot[a.key]} />
            <b>{pct(a.share)}</b> {label[a.key]}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------- deposits

function DepositTable({ sim }: { sim: Sim }) {
  const when = (t: number) => (t >= 0 ? clock(t) : '—');
  const HOW = { radio: 'radio', trail: 'trail', 'saw it': 'saw it', '': '' };
  return (
    <div className="table-scroll">
      <table className="deps">
        <thead>
          <tr>
            <th>Deposit</th>
            <th>Ore</th>
            <th>Spotted</th>
            <th>A hauler knew</th>
            <th>First ore home</th>
            <th>Ran out</th>
            <th>Brought home</th>
          </tr>
        </thead>
        <tbody>
          {sim.trace.deposits.map((d) => (
            <tr key={d.id}>
              <td>
                ({d.x},{d.y}){d.surfaced > 0 && <small> surfaced {clock(d.surfaced)}</small>}
              </td>
              <td>{d.amt0}</td>
              <td>{d.seen >= 0 ? `${clock(d.seen)} ${d.seenBy}` : 'never'}</td>
              <td>{d.known >= 0 ? `${clock(d.known)} ${HOW[d.knownHow]}` : '—'}</td>
              <td>{when(d.firstOre)}</td>
              <td>{when(d.emptied)}</td>
              <td>{d.delivered}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------------- what if

interface Row {
  v: Variant;
  mine: boolean;
  here?: Replay;
  more: Replay[];
}

/**
 * Replays the run with one rule changed at a time, a run per browser task so the page stays
 * responsive. Same seed first (the true counterfactual), then a few new seeds to show luck.
 */
function WhatIf({ sim }: { sim: Sim }) {
  const variants = useMemo(() => [MINE, ...variantsFor(sim)], [sim]);
  const seeds = useMemo(() => extraSeeds(sim), [sim]);
  const [rows, setRows] = useState<Row[]>(() => variants.map((v, i) => ({ v, mine: i === 0, more: [] })));
  const total = variants.length * (1 + seeds.length);
  const [done, setDone] = useState(0);

  useEffect(() => {
    let cancelled = false;
    // Start clean whenever the replays (re)start, so results never stack up.
    setRows(variants.map((v, i) => ({ v, mine: i === 0, more: [] })));
    setDone(0);
    const jobs: [number, number][] = [];
    variants.forEach((_, i) => jobs.push([i, sim.seed]));
    variants.forEach((_, i) => seeds.forEach((seed) => jobs.push([i, seed])));
    let k = 0;
    const next = () => {
      if (cancelled || k >= jobs.length) return;
      const [i, seed] = jobs[k++];
      const r = replay(sim, variants[i], seed, i === 0);
      setRows((prev) =>
        prev.map((row, j) => (j !== i ? row : seed === sim.seed ? { ...row, here: r } : { ...row, more: [...row.more, r] })),
      );
      setDone(k);
      window.setTimeout(next, 0);
    };
    window.setTimeout(next, 30);
    return () => {
      cancelled = true;
    };
  }, [sim, variants, seeds]);

  const max = Math.max(sim.quota, ...rows.map((r) => r.here?.delivered ?? 0)) || 1;
  // Rows keep their place while replays come in, then sort best first once every bar is known.
  const sorted = rows.every((r) => r.here) ? [rows[0], ...rows.slice(1).sort((a, b) => score(b) - score(a))] : rows;
  const random = sim.level.random;
  return (
    <div className="whatif">
      <p className="note">
        Each row reruns this {random ? 'map' : 'mission'} from the rules you started with, changing one thing. The bar is the same
        map and the same dice as your run, so any difference comes from that one rule. The last column reruns it {seeds.length} more
        times with new dice{random ? ' on new random maps' : ''}, to show whether the result was luck.
        {sim.changes > 0 && ' You changed rules mid-run, so "Your rules" replays your opening rules and may not match what you watched.'}
      </p>
      <div className="wi-rows" role="table" aria-label="One-change replays">
        <div className="wi-row wi-headrow" role="row">
          <span role="columnheader">Change</span>
          <span role="columnheader">Ore home, this map and dice</span>
          <span role="columnheader">Result</span>
          <span role="columnheader">Wins, {seeds.length} more runs</span>
        </div>
        {sorted.map((row) => (
          <div key={row.v.label} className={`wi-row${row.mine ? ' mine' : ''}`} role="row">
            <span role="cell">{row.v.label}</span>
            <span role="cell" className="wi-bar">
              {row.here && (
                <>
                  <i style={{ width: `${(row.here.delivered / max) * 100}%` }} />
                  <em style={{ left: `${(sim.quota / max) * 100}%` }} aria-hidden="true" />
                </>
              )}
            </span>
            <span role="cell">
              {!row.here ? '…' : row.here.over === 'win' ? `won at ${clock(row.here.tick)}` : `lost, ${row.here.delivered} ore`}
            </span>
            <span role="cell">
              {row.more.length < seeds.length ? '…' : `${row.more.filter((r) => r.over === 'win').length} of ${seeds.length}`}
            </span>
          </div>
        ))}
      </div>
      {done < total && (
        <p className="note">
          Running replays: {done} of {total}
        </p>
      )}
    </div>
  );
}

/** Wins first, sooner wins higher; then losses by ore home. */
const score = (r: Row) => (!r.here ? -1 : r.here.over === 'win' ? 1e6 - r.here.tick : r.here.delivered);
