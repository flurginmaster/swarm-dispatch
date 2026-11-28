import { TPS, fleetLetter, routeOpen, stats, player } from '../sim';
import type { Sim } from '../sim';
import { formatTicks, pct } from '../game/format';

/** Mission status strip above the map. */
export function Hud({ sim }: { sim: Sim }) {
  const { explored, waitFrac } = stats(sim);
  const minutes = Math.max(sim.tick / TPS / 60, 1 / 60);
  const deadlocked = sim.stuck >= 2;
  const route = sim.level.route;
  const last = sim.trace.route[sim.trace.route.length - 1];
  const total = sim.fleets.reduce((n, f) => n + f.delivered, 0);
  const multi = sim.fleets.length > 1;
  const rate = (n: number) => (sim.tick ? (n / minutes).toFixed(1) : '0.0');
  // With a rival, its ore counts toward all the ore taken from the field.
  const field = total + sim.rivalDelivered;
  return (
    <div className="hud">
      {sim.fleets.length > 1 &&
        sim.fleets.map((f) => (
          <div key={f.id} className={`stat fleet-stat${f.id ? ' fleet-b' : ''}`}>
            <span className="stat-label">{fleetLetter(f.id)}: {f.name}</span>
            <output>
              {f.delivered} <small>{total ? Math.round((f.delivered / total) * 100) : 0}% of all ore</small>
            </output>
            <div className="bar" aria-hidden="true">
              <i style={{ width: `${total ? (f.delivered / total) * 100 : 0}%` }} />
            </div>
          </div>
        ))}
      {sim.fleets.length === 1 && (
      <div className="stat">
        <span className="stat-label">Ore delivered</span>
        {sim.quota > 0 ? (
          <>
            <output>
              {player(sim).delivered} <small>/ {sim.quota}</small>
            </output>
            <div className="bar" aria-hidden="true">
              <i style={{ width: `${Math.min(100, (player(sim).delivered / sim.quota) * 100)}%` }} />
            </div>
          </>
        ) : (
          <output>{player(sim).delivered}</output>
        )}
      </div>
      )}
      {route && last !== undefined && (
        <div className={`stat${last > route.open ? ' warn' : ''}`}>
          <span className="stat-label">Short way</span>
          <output>
            {last > route.open ? 'Closed' : 'Open'} {sim.tick > 0 && <small>{pct(routeOpen(sim))}</small>}
          </output>
        </div>
      )}
      <div className="stat">
        <span className="stat-label">Time left</span>
        <output>{formatTicks(sim.limit - sim.tick)}</output>
      </div>
      <div className="stat">
        <span className="stat-label">Ore / min</span>
        <output>
          {multi
            ? sim.fleets.map((f) => `${fleetLetter(f.id)} ${rate(f.delivered)}`).join(' · ')
            : rate(player(sim).delivered)}
          {sim.rivalBase && <small> rival {rate(sim.rivalDelivered)}</small>}
        </output>
      </div>
      {sim.rivalBase && (
        <div className={`stat${sim.spilled ? ' warn' : ''}`}>
          <span className="stat-label">Rival's ore</span>
          <output>
            {sim.rivalDelivered}{' '}
            <small>
              {field ? Math.round((sim.rivalDelivered / field) * 100) : 0}% of all ore
              {sim.spilled > 0 && `, ${sim.spilled} of yours lost`}
            </small>
          </output>
        </div>
      )}
      {!route && (
        <div className="stat">
          <span className="stat-label">{multi ? 'Mapped, both' : sim.rivalBase ? 'Mapped by you' : 'Mapped'}</span>
          <output>{pct(explored)}</output>
        </div>
      )}
      <div className={`stat${deadlocked ? ' warn' : ''}`}>
        <span className="stat-label">{multi ? 'Waiting, A' : 'Waiting'}</span>
        <output>{deadlocked ? `Deadlock ×${sim.stuck}` : pct(waitFrac)}</output>
      </div>
    </div>
  );
}
