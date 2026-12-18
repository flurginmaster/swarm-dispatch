import { TPS, fleetLetter, onLure, played, population, rivalFleet, routeOpen, stats, player } from '../sim';
import type { Sim } from '../sim';
import { formatTicks, pct } from '../game/format';

/** Mission status strip above the map. */
export function Hud({ sim }: { sim: Sim }) {
  const { explored, waitFrac } = stats(sim);
  const minutes = Math.max(sim.tick / TPS / 60, 1 / 60);
  const deadlocked = sim.stuck >= 2;
  const route = sim.level.route;
  const last = sim.trace.route[sim.trace.route.length - 1];
  // The fleets the player sets get a tile each; a rival the player does not set gets its own tile.
  const tiles = played(sim);
  // Lure's rival forges trails and carries nothing: its tile counts what the forgeries cost instead.
  const lure = !!sim.level.lure;
  const rival = rivalFleet(sim);
  const total = tiles.reduce((n, f) => n + f.delivered, 0);
  const multi = tiles.length > 1;
  const rate = (n: number) => (sim.tick ? (n / minutes).toFixed(1) : '0.0');
  // With a rival, its ore counts toward all the ore taken from the field.
  const field = total + (rival?.delivered ?? 0);
  return (
    <div className="hud">
      {multi &&
        tiles.map((f) => (
          <div key={f.id} className={`stat fleet-stat${f.id ? ' fleet-b' : ''}`}>
            <span className="stat-label">{fleetLetter(f.id)}: {f.name}</span>
            <output>
              {f.delivered} <small>{(total ? (f.delivered / total) * 100 : 0).toFixed(1)}% of all ore</small>
            </output>
            <div className="bar" aria-hidden="true">
              <i style={{ width: `${total ? (f.delivered / total) * 100 : 0}%` }} />
            </div>
          </div>
        ))}
      {!multi && (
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
      {sim.level.growth && (
        <div className={`stat wide${player(sim).hunger > 0 ? ' warn' : ''}`}>
          <span className="stat-label">Colony</span>
          <output>
            {population(sim)}{' '}
            <small>
              {Math.floor(player(sim).store)} ore in store · {player(sim).born} born · {player(sim).aged + player(sim).starved} died
            </small>
          </output>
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
            ? tiles.map((f) => `${fleetLetter(f.id)} ${rate(f.delivered)}`).join(' · ')
            : rate(player(sim).delivered)}
          {rival && <small> rival {rate(rival.delivered)}</small>}
        </output>
      </div>
      {rival && (
        <div className={`stat wide${player(sim).lost ? ' warn' : ''}`}>
          <span className="stat-label">Rival's ore</span>
          <output>
            {rival.delivered}{' '}
            <small>
              {(field ? (rival.delivered / field) * 100 : 0).toFixed(1)}% of all ore
              {player(sim).lost > 0 && `, ${player(sim).lost} of yours knocked loose`}
            </small>
          </output>
        </div>
      )}
      {sim.level.camo && (
        <div className="stat wide">
          <span className="stat-label">Slipped past guards / caught</span>
          <output>
            {sim.trace.evaded} / {sim.trace.caught.shown + sim.trace.caught.hidden}{' '}
            <small>
              caught {sim.trace.caught.shown} standing out · {sim.trace.caught.hidden} matching · {sim.fleets[0].lost} ore knocked loose
            </small>
          </output>
        </div>
      )}
      {lure && (
        <div className={`stat wide${onLure(sim) ? ' warn' : ''}`}>
          <span className="stat-label">On false trails</span>
          <output>
            {onLure(sim)}{' '}
            <small>
              haulers now · {Math.round(sim.trace.lureTicks / TPS / 60)} hauler-min lost · {sim.trace.misled} led to nothing
            </small>
          </output>
        </div>
      )}
      {!route && (
        <div className="stat">
          <span className="stat-label">{multi ? 'Mapped, both' : rival || lure ? 'Mapped by you' : 'Mapped'}</span>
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
