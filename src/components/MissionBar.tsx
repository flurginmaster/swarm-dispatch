import { LEVELS } from '../sim';
import { starString } from '../game/format';

interface Props {
  current: number;
  stars: Record<string, number>;
  onPick: (i: number) => void;
  onIntro: () => void;
}

export function MissionBar({ current, stars, onPick, onIntro }: Props) {
  return (
    <nav className="missions" aria-label="Missions">
      <button type="button" className="mission intro-btn" onClick={onIntro}>
        <small>Start here</small>
        <b>Introduction</b>
      </button>
      {LEVELS.map((l, i) => {
        const st = stars[l.id] ?? 0;
        return (
          <button key={l.id} type="button" className="mission" aria-current={i === current} onClick={() => onPick(i)}>
            <small>Mission {i + 1}</small>
            <b>{l.name}</b>{' '}
            {l.experiment ? (
              <span className="st lab">Experiment</span>
            ) : (
              <span className="st" aria-label={`${st} stars`}>
                {starString(st)}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
