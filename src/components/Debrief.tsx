import { useEffect, useRef } from 'react';
import { debrief, starsFor, stats } from '../sim';
import type { Sim } from '../sim';
import { formatTicks, pct, starString } from '../game/format';

interface Props {
  sim: Sim;
  hasNext: boolean;
  onRetry: () => void;
  onNext: () => void;
  onClose: () => void;
}

/** End-of-mission card laid over the map. */
export function Debrief({ sim, hasNext, onRetry, onNext, onClose }: Props) {
  const primary = useRef<HTMLButtonElement>(null);
  useEffect(() => primary.current?.focus(), []);

  const stars = starsFor(sim);
  const { explored, waitFrac } = stats(sim);
  const won = sim.over === 'win';
  return (
    <div className="overlay">
      <div className="card" role="dialog" aria-modal="true" aria-labelledby="debrief-title">
        <h2 id="debrief-title">{won ? 'Quota met' : 'The storm hit first'}</h2>
        <div className="stars" aria-label={`${stars} of 3 stars`}>
          {starString(stars)}
        </div>
        <div className="nums">
          {sim.delivered} / {sim.quota} ore · {formatTicks(sim.tick)} elapsed · {pct(explored)} mapped ·{' '}
          {pct(waitFrac)} of agent time waiting
        </div>
        <ul>
          {debrief(sim).map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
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
      </div>
    </div>
  );
}
