import { COMPLEXITY, LEVELS } from '../sim';
import { Pips } from './Pips';

interface Props {
  current: number;
  onPick: (i: number) => void;
  onIntro: () => void;
}

/**
 * The missions, in order. Each box names what its mission teaches (`Level.concept`, as its brief panel does) and its
 * complexity rank, as the Intro's table shows it. Quotas, stars and storms are only the means a mission teaches by,
 * so the bar does not show them.
 */
export function MissionBar({ current, onPick, onIntro }: Props) {
  return (
    <nav className="missions" aria-label="Missions">
      <button type="button" className="mission intro-btn" onClick={onIntro}>
        <small>Start here</small>
        <b>Introduction</b>
      </button>
      {LEVELS.map((l, i) => {
        const rank = l.complexity.rank;
        return (
          <button key={l.id} type="button" className="mission" aria-current={i === current} onClick={() => onPick(i)}>
            <span className="mhead">
              <small>Mission {i + 1}</small>
              <span className="mrank" title={`Complexity ${rank} of 5: ${COMPLEXITY[rank].name}`} aria-label={`Complexity ${rank} of 5, ${COMPLEXITY[rank].name}`}>
                <Pips on={rank} />
              </span>
            </span>
            <b>{l.name}</b>
            <span className="concept">{l.concept}</span>
          </button>
        );
      })}
    </nav>
  );
}
