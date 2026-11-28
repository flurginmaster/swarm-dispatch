import type { Sim } from '../sim';
import { formatTicks } from '../game/format';

/**
 * Recent fleet messages, newest first: every fleet's, each in its own color. On Contested Ground the
 * rival sends none, so what it does that the player should know of (raids, mining a deposit out) is
 * logged under RIVAL.
 */
export function ChatterLog({ sim }: { sim: Sim }) {
  const items = sim.log.slice(-40).reverse();
  const title = sim.rivalBase ? 'Fleet chatter and the rival' : 'Fleet chatter';
  return (
    <section className="panel logbox" aria-live="polite">
      <h3>
        <em>LOG</em>{title}
      </h3>
      <ol>
        {items.length === 0 && <li className="empty">Nothing yet. Start the mission.</li>}
        {items.map((e, i) => (
          <li key={`${e.t}-${i}`} className={e.fleet ? 'fleet-b' : e.kind === 'r' ? 'rival' : undefined}>
            <time>{formatTicks(e.t)}</time>
            <b className={e.fleet ? 'fb' : e.kind}>{e.who}</b>
            <span>{e.text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
