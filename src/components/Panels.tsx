import type { CSSProperties } from 'react';
import { FILLER, RADIO_COST, ROLES, ROLE_LIST, agentLabel, fleetPlan, fleetSize, vision } from '../sim';
import type { Comm, Config, Level, Policy, Report, Role, Sim } from '../sim';
import { Segmented } from './Segmented';

const COMM_NOTE: Record<Comm, string> = {
  silent: 'No sharing. Each agent only knows what it has seen and remembers its own last deposit.',
  trails: 'Haulers leave a scent on the way home and scouts walk their finds back. Others follow it outward. The scent fades.',
  radio: `Agents radio what they see to anyone within range, and repeat it every second. Nobody relays news they only heard. Costs ${RADIO_COST} fleet slots.`,
};

const LEAD_TEXT = {
  trail: 'following a trail out',
  radio: 'answering a radio call',
} as const;

const POLICY_NOTE: Record<Policy, string> = {
  0: 'Wait for the cell to clear, however long it takes. Two agents facing each other will wait forever.',
  1: 'After a short wait, step to a random free cell and try again. Slow and messy, but nothing locks up.',
  2: 'Loaded haulers outrank empty haulers, which outrank scouts. When two meet head-on, the lower rank gives way.',
};

const STATE_TEXT: Record<string, string> = {
  seek: 'searching for ore',
  return: 'hauling ore home',
  mining: 'loading ore',
  explore: 'exploring the dark',
  recruit: 'walking a find home, laying a trail',
};

function knownText(known: Map<unknown, Report>) {
  let seen = 0;
  let heard = 0;
  for (const r of known.values()) if (r.has) r.first ? seen++ : heard++;
  if (!seen && !heard) return 'no deposits';
  return [seen && `${seen} seen`, heard && `${heard} heard on radio`].filter(Boolean).join(', ');
}

const plural =(n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function BriefPanel({ level }: { level: Level }) {
  return (
    <section className="panel brief">
      <span className="tag">{level.concept}</span>
      <h2>{level.name}</h2>
      <p className="goal">{level.goal}</p>
      <p className="note">{level.brief}</p>
    </section>
  );
}

interface ConfigProps {
  sim: Sim;
  configure: (patch: Partial<Config>) => void;
}

/** Above this budget, one square per slot gets too busy and a proportional bar reads better. */
const PIP_LIMIT = 24;

export function FleetPanel({ sim, configure }: ConfigProps) {
  const c = sim.cfg;
  const fs = fleetSize(sim);
  const plan = fleetPlan(sim);
  const radio = c.comm === 'radio' ? RADIO_COST : 0;
  const slots: { key: string; slots: number }[] = [
    ...ROLE_LIST.map((d) => ({ key: d.role, slots: plan[d.role] * d.cost })),
    { key: 'radio', slots: radio },
  ];
  const adjustable = ROLE_LIST.filter((d) => d.role !== FILLER);
  // The most of one type the budget allows, given what the other types already use.
  const maxFor = (role: Role) => {
    const def = ROLES[role];
    const others = adjustable.reduce((sum, d) => sum + (d.role === role ? 0 : plan[d.role] * d.cost), 0);
    return Math.floor((fs - ROLES[FILLER].cost - others) / def.cost);
  };
  const total = ROLE_LIST.reduce((sum, d) => sum + plan[d.role], 0);
  return (
    <section className="panel">
      <h3>
        <em>A</em>Fleet
      </h3>
      {sim.level.budget <= PIP_LIMIT ? (
        <div className="pips" aria-hidden="true">
          {slots.flatMap(({ key, slots: n }) =>
            Array.from({ length: n }, (_, i) => <i key={`${key}${i}`} className={`pip-${key}`} />),
          )}
        </div>
      ) : (
        <div className="budget" aria-hidden="true">
          {slots.map(({ key, slots: n }) =>
            n ? <i key={key} className={`pip-${key}`} style={{ flexGrow: n }} /> : null,
          )}
        </div>
      )}
      <div className="legend">
        {ROLE_LIST.map((d) => (
          <span key={d.role} style={{ '--c': `var(--${d.role})` } as CSSProperties}>
            {d.name}s: {d.blurb}
          </span>
        ))}
        <span style={{ '--c': 'var(--lead)' } as CSSProperties}>hauler on a lead</span>
      </div>
      {adjustable.map((d) => (
        <div className="ctl" key={d.role}>
          <div className="row">
            <label htmlFor={`crew-${d.role}`}>{capitalize(d.name)}s</label>
            <b>{plan[d.role]}</b>
          </div>
          <input
            type="range" id={`crew-${d.role}`} min={0} max={maxFor(d.role)} step={1} value={plan[d.role]}
            onChange={(e) => configure({ crew: { ...c.crew, [d.role]: Number(e.target.value) } })}
          />
        </div>
      ))}
      <div className="note">
        {total} agents in total: {ROLE_LIST.map((d) => plural(plan[d.role], d.name)).join(', ')}.
        {radio > 0 && ` Radio takes ${RADIO_COST} of the budget.`}
      </div>
    </section>
  );
}

const capitalize = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

export function CommsPanel({ sim, configure }: ConfigProps) {
  const c = sim.cfg;
  const memLabel = c.memory < 34 ? 'short' : c.memory < 67 ? 'medium' : 'long';
  return (
    <section className="panel">
      <h3>
        <em>B</em>How they share news
      </h3>
      <Segmented<Comm>
        label="Communication"
        value={c.comm}
        onChange={(comm) => configure({ comm })}
        options={[
          { value: 'silent', label: 'Silent' },
          { value: 'trails', label: 'Trails' },
          { value: 'radio', label: `Radio −${RADIO_COST}` },
        ]}
      />
      <div className="note">{COMM_NOTE[c.comm]}</div>
      <div className={`ctl${c.comm === 'trails' ? '' : ' dim'}`}>
        <div className="row">
          <label htmlFor="mem">Trail memory</label>
          <b>{memLabel}</b>
        </div>
        <input
          type="range" id="mem" min={0} max={100} step={1} value={c.memory}
          onChange={(e) => configure({ memory: Number(e.target.value) })}
        />
      </div>
      <div className={`ctl${c.comm === 'radio' ? '' : ' dim'}`}>
        <div className="row">
          <label htmlFor="range">Radio range</label>
          <b>{c.range} cells</b>
        </div>
        <input
          type="range" id="range" min={3} max={30} step={1} value={c.range}
          onChange={(e) => configure({ range: Number(e.target.value) })}
        />
      </div>
      <div className="ctl">
        <div className="row">
          <label htmlFor="cur">Curiosity</label>
          <b>{Math.round(c.curiosity * 100)}%</b>
        </div>
        <input
          type="range" id="cur" min={0} max={60} step={1} value={Math.round(c.curiosity * 100)}
          onChange={(e) => configure({ curiosity: Number(e.target.value) / 100 })}
        />
        <div className="note">Chance a hauler ignores a lead and wanders instead.</div>
      </div>
    </section>
  );
}

export function PolicyPanel({ sim, configure }: ConfigProps) {
  const p = sim.cfg.policy;
  return (
    <section className="panel">
      <h3>
        <em>C</em>Right of way
      </h3>
      <Segmented<Policy>
        label="Right of way"
        value={p}
        onChange={(policy) => configure({ policy })}
        options={[
          { value: 0, label: 'Stubborn' },
          { value: 1, label: 'Shuffle' },
          { value: 2, label: 'Priority' },
        ]}
      />
      <div className="note">{POLICY_NOTE[p]}</div>
    </section>
  );
}

export function Inspector({ sim, selectedId }: { sim: Sim; selectedId: number | null }) {
  const a = selectedId != null ? sim.byId.get(selectedId) : undefined;
  if (!a) {
    return (
      <section className="panel inspect">
        <h3>
          <em>ID</em>Inspector
        </h3>
        <p className="note">Click any agent on the map.</p>
      </section>
    );
  }
  const target = a.target
    ? `deposit at (${a.target.x},${a.target.y})`
    : a.mem && a.mem.amt > 0
      ? `remembers (${a.mem.x},${a.mem.y})`
      : 'none';
  return (
    <section className="panel inspect">
      <h3>
        <em>ID</em>
        {capitalize(ROLES[a.role].name)} {agentLabel(a)}
      </h3>
      <dl>
        <dt>Doing</dt>
        <dd>
          {a.blocked > 3
            ? 'blocked by another agent'
            : a.lead && !a.carry && a.state !== 'mining'
              ? LEAD_TEXT[a.lead]
              : STATE_TEXT[a.state]}
        </dd>
        <dt>Carrying</dt>
        <dd>{a.carry ? `${a.carry} ore` : 'nothing'}</dd>
        <dt>Target</dt>
        <dd>{target}</dd>
        <dt>Waiting</dt>
        <dd>{a.blocked ? `${a.blocked} ticks` : 'no'}</dd>
        <dt>Sees</dt>
        <dd>{vision(a)} cells around it</dd>
        {sim.cfg.comm === 'radio' && (
          <>
            <dt>Knows of</dt>
            <dd>{knownText(a.known)}</dd>
          </>
        )}
      </dl>
    </section>
  );
}
