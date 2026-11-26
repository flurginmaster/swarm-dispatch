import { useEffect, useRef, useState } from 'react';
import { COMPLEXITY, LESSONS, LEVELS, ROLES } from '../sim';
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

/** Five pips, the first `rank` filled. */
function Pips({ rank }: { rank: ComplexityRank }) {
  return (
    <span className="rank-pips" aria-hidden="true">
      {RANKS.map((r) => (
        <i key={r} className={r <= rank ? 'on' : ''} />
      ))}
    </span>
  );
}

/** What the game is, the ways agents affect each other, and what each mission teaches. */
export function Intro({ current, onPlay, onClose }: Props) {
  const [order, setOrder] = useState<'mission' | 'complexity'>('mission');
  const closeBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => closeBtn.current?.focus(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const missions = LEVELS.map((level, i) => ({ level, i, lesson: LESSONS[level.id] }));
  if (order === 'complexity') missions.sort((a, b) => a.level.complexity.rank - b.level.complexity.rank || a.i - b.i);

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
          <h3>How agents affect each other</h3>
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
          <ol className="scale">
            {RANKS.map((r) => (
              <li key={r} className={r === 5 ? 'planned' : ''}>
                <Pips rank={r} />
                <b>{COMPLEXITY[r].name}</b>
                <span>
                  {COMPLEXITY[r].means}
                  {r === 5 && ' Coming in later missions.'}
                </span>
              </li>
            ))}
          </ol>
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
                      <Pips rank={c.rank} />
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
                  <ul className="layers" aria-label="What is in play">
                    {c.layers.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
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
