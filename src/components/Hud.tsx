import { TPS, stats } from '../sim';
import type { Sim } from '../sim';
import { formatTicks, pct } from '../game/format';

/** Mission status strip above the map. */
export function Hud({ sim }: { sim: Sim }) {
  const { explored, waitFrac } = stats(sim);
  const minutes = Math.max(sim.tick / TPS / 60, 1 / 60);
  const deadlocked = sim.stuck >= 2;
  return (
    <div className="hud">
      <div className="stat">
        <span className="stat-label">Ore delivered</span>
        <output>
          {sim.delivered} <small>/ {sim.quota}</small>
        </output>
        <div className="bar" aria-hidden="true">
          <i style={{ width: `${Math.min(100, (sim.delivered / sim.quota) * 100)}%` }} />
        </div>
      </div>
      <div className="stat">
        <span className="stat-label">Time left</span>
        <output>{formatTicks(sim.limit - sim.tick)}</output>
      </div>
      <div className="stat">
        <span className="stat-label">Ore / min</span>
        <output>{sim.tick ? (sim.delivered / minutes).toFixed(1) : '0.0'}</output>
      </div>
      <div className="stat">
        <span className="stat-label">Mapped</span>
        <output>{pct(explored)}</output>
      </div>
      <div className={`stat${deadlocked ? ' warn' : ''}`}>
        <span className="stat-label">Waiting</span>
        <output>{deadlocked ? `Deadlock ×${sim.stuck}` : pct(waitFrac)}</output>
      </div>
    </div>
  );
}
