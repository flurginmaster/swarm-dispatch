import { useEffect, useRef, useState } from 'react';
import { COMPLEXITY, DIMENSIONS, LESSONS, LEVELS, ROLES } from '../sim';
import type { ComplexityRank, Role } from '../sim';

interface Props {
  current: number;
  onPlay: (i: number) => void;
  onClose: () => void;
}

const ROLE_ORDER: Role[] = ['scout', 'hauler', 'beacon', 'digger'];
const ROLE_JOB: Record<Role, string> = {
  scout: 'Explores. Sees far, carries nothing.',
  hauler: 'Carries ore home. Sees little.',
  beacon: 'Walks out, plants itself, and relays radio.',
  digger: 'Moves rubble out of the way.',
};
const RANKS = [1, 2, 3, 4, 5] as ComplexityRank[];

/**
 * Patterns that keep turning up in feedback systems, named the way System Dynamics names them, with
 * where each one shows in the game. Each claim here is backed by a test or a study (see docs/).
 */
const PATTERNS: { name: string; kind: string; what: string; where: string }[] = [
  {
    name: 'Crowding',
    kind: 'Limits to growth',
    what: 'More haulers bring more ore, until they start blocking each other at a deposit, at base or in a tunnel. Past that point each one added brings less.',
    where: 'The Gap, Sandbox',
  },
  {
    name: 'Late news',
    kind: 'Delay',
    what: 'Agents act on what they last saw or heard. When news arrives late, haulers keep heading for ore that is gone and miss ore that has just surfaced.',
    where: 'Needle Field, Running Dry, Echo Canyon',
  },
  {
    name: 'Herding',
    kind: 'Everyone on the same lead',
    what: 'News draws agents to the same place. Unless they can tell where others are already going, one deposit is mobbed while others sit untouched. Radio lets a hauler hear that and choose another.',
    where: 'Needle Field, Sandbox',
  },
  {
    name: 'Tipping point',
    kind: 'Threshold',
    what: 'When the crew clears rubble at least as fast as the canyon caves in, the road holds. A little below that rate, the canyon fills, and once it is full the short way is lost for good.',
    where: 'Shifting Ground: the run report sets clearing capacity against inflow',
  },
  {
    name: 'Moving the problem',
    kind: 'Fixes that fail',
    what: 'Heaping rubble beside the road is less walking for diggers, but the heap is still in the canyon. Two thirds of it ends up moved again.',
    where: 'Shifting Ground, with the Heap drop rule',
  },
  {
    name: 'All at once',
    kind: 'Synchrony',
    what: 'Agents that react to the same signal by the same rule act together. On one shared radio call, every worker drops its load for every rockfall. When each judges what it meets for itself, the response grows with the job.',
    where: 'All Hands, radio against silent',
  },
  {
    name: 'Gridlock',
    kind: 'Deadlock',
    what: 'Every agent follows a sensible rule, and still two that meet head-on in a tunnel can wait on each other forever. A tie-break every agent shares, not a leader, clears it.',
    where: 'The Gap, with Stubborn right of way',
  },
];

/** `n` pips, the first `on` filled. */
function Pips({ on, n = 5 }: { on: number; n?: number }) {
  return (
    <span className="rank-pips" aria-hidden="true">
      {Array.from({ length: n }, (_, k) => (
        <i key={k} className={k < on ? 'on' : ''} />
      ))}
    </span>
  );
}

/** What the game is, what shapes a swarm, the ways agents affect each other, and what each mission teaches. */
export function Intro({ current, onPlay, onClose }: Props) {
  const [order, setOrder] = useState<'mission' | 'complexity'>('mission');
  const closeBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => closeBtn.current?.focus(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const byRank = LEVELS.map((level, i) => ({ level, i, lesson: LESSONS[level.id] })).sort(
    (a, b) => a.level.complexity.rank - b.level.complexity.rank || a.i - b.i,
  );
  const missions = order === 'complexity' ? byRank : [...byRank].sort((a, b) => a.i - b.i);

  return (
    <div className="report-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <article className="report intro" role="dialog" aria-modal="true" aria-labelledby="intro-title">
        <header className="report-head">
          <div>
            <span className="tag">Introduction</span>
            <h2 id="intro-title">How a swarm gets work done</h2>
          </div>
          <button ref={closeBtn} type="button" className="btn" onClick={onClose}>
            Close
          </button>
        </header>

        <p className="lead">
          No agent here has a plan or sees the whole map, and you cannot steer any of them. You set the rules each one
          follows, then watch what the group does. Every mission isolates one idea from multiagent systems, and the
          run report checks whether your run showed it.
        </p>

        <section>
          <h3>The agents</h3>
          <ul className="roles">
            {ROLE_ORDER.map((r) => (
              <li key={r}>
                <i className={`dot ${r}`} aria-hidden="true" />
                <b>{ROLES[r].name[0].toUpperCase() + ROLES[r].name.slice(1)}s</b>
                <span>{ROLE_JOB[r]}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3>What shapes what a swarm does</h3>
          <p className="section-lead">
            What the group does comes from three things together: the environment, how the agents are built, and what
            they are for. Change one and the same rules can give a different swarm. On top of those, the outcome is
            sensitive to how connected the agents are, and to time. Every mission has a profile on these five.
          </p>
          <ol className="dims">
            {DIMENSIONS.map((d, k) => (
              <li key={d.id} className={k < 3 ? 'triad' : ''}>
                <b>{d.name}</b>
                <span className="asks">{d.asks}</span>
                <ol className="dim-levels">
                  {d.levels.map((text, lv) => (
                    <li key={lv}>
                      <Pips on={lv + 1} n={3} />
                      <span>{text}</span>
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h3>Connectivity: how agents affect each other</h3>
          <div className="ways">
            <div>
              <b>Signals</b>
              <p>
                Something made to inform another agent: a scent trail on the ground, a radio call, a beacon relaying it.
                A trail persists and radio is instant, but both exist only to carry news.
              </p>
            </div>
            <div>
              <b>Sharing space</b>
              <p>
                Agents block each other. A rule every agent follows for who gives way, with no one in charge, decides
                whether a crowd flows or jams.
              </p>
            </div>
            <div>
              <b>Stigmergy</b>
              <p>
                One agent's work changes the ground, and the changed ground prompts the next agent's work. No message is
                sent: rubble left where the rock closes in is simply the next job.
              </p>
            </div>
          </div>
        </section>

        <section>
          <h3>From simple to complex</h3>
          <p className="section-lead">
            A mission's rank follows its profile: the further it goes along the five dimensions together, the higher it
            ranks.
          </p>
          <ol className="scale">
            {RANKS.map((r) => {
              const none = !LEVELS.some((l) => l.complexity.rank === r);
              return (
                <li key={r} className={none ? 'planned' : ''}>
                  <Pips on={r} />
                  <b>{COMPLEXITY[r].name}</b>
                  <span>
                    {COMPLEXITY[r].means}
                    {none && ' Coming in later missions.'}
                  </span>
                </li>
              );
            })}
          </ol>
          <div className="profile-table-wrap">
            <table className="profile-table">
              <caption>Complexity profiles, simple to complex</caption>
              <thead>
                <tr>
                  <th scope="col">Mission</th>
                  <th scope="col">Rank</th>
                  {DIMENSIONS.map((d) => (
                    <th key={d.id} scope="col">
                      {d.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {byRank.map(({ level, i }) => (
                  <tr key={level.id} aria-current={i === current}>
                    <th scope="row">{level.name}</th>
                    <td>
                      <Pips on={level.complexity.rank} />
                    </td>
                    {DIMENSIONS.map((d) => {
                      const p = level.complexity.profile[d.id];
                      return (
                        <td key={d.id} title={p.note}>
                          <Pips on={p.level} n={3} />
                          <span className="sr">
                            {p.level} of 3. {p.note}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h3>Patterns to watch for</h3>
          <p className="section-lead">
            Shapes of behavior that keep turning up wherever parts feed back on each other, in ant colonies, power grids
            and here. None is written into any agent's rules.
          </p>
          <ul className="patterns">
            {PATTERNS.map((p) => (
              <li key={p.name}>
                <div className="pattern-head">
                  <b>{p.name}</b>
                  <small>{p.kind}</small>
                </div>
                <p>{p.what}</p>
                <p className="where">
                  <span>Watch in:</span> {p.where}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <div className="intro-missions-head">
            <h3>The missions</h3>
            <div className="seg" role="group" aria-label="Order missions by">
              <button type="button" aria-pressed={order === 'mission'} onClick={() => setOrder('mission')}>
                Mission order
              </button>
              <button type="button" aria-pressed={order === 'complexity'} onClick={() => setOrder('complexity')}>
                Simple to complex
              </button>
            </div>
          </div>
          <ul className="cards">
            {missions.map(({ level, i, lesson }) => {
              const c = level.complexity;
              return (
                <li key={level.id} className="card" aria-current={i === current}>
                  <div className="card-head">
                    <div>
                      <small>
                        Mission {i + 1}
                        {level.experiment && ' · Experiment'}
                      </small>
                      <b>{level.name}</b>
                    </div>
                    <div className="rank" aria-label={`Complexity ${c.rank} of 5, ${COMPLEXITY[c.rank].name}`}>
                      <Pips on={c.rank} />
                      <span>{COMPLEXITY[c.rank].name}</span>
                    </div>
                  </div>
                  <span className="tag">{lesson.concept}</span>
                  <p>{lesson.idea}</p>
                  {lesson.claim && (
                    <p className="claim">
                      <span>The run report checks:</span> {lesson.claim}
                    </p>
                  )}
                  <dl className="profile" aria-label="Complexity profile">
                    {DIMENSIONS.map((d) => {
                      const p = c.profile[d.id];
                      return (
                        <div key={d.id}>
                          <dt>
                            <Pips on={p.level} n={3} />
                            {d.name}
                            <span className="sr"> {p.level} of 3</span>
                          </dt>
                          <dd>{p.note}</dd>
                        </div>
                      );
                    })}
                  </dl>
                  <button type="button" className="btn" onClick={() => onPlay(i)}>
                    {i === current ? 'Back to this mission' : `Play ${level.name}`}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </article>
    </div>
  );
}
