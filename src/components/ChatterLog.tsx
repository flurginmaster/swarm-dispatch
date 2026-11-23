import type { Sim } from '../sim';
import { formatTicks } from '../game/format';

/** Recent fleet messages, newest first. */
export function ChatterLog({ sim }: { sim: Sim }) {
  const items = sim.log.slice(-40).reverse();
  return (
    <section className="panel logbox" aria-live="polite">
      <h3>
        <em>LOG</em>Fleet chatter
      </h3>
      <ol>
        {items.length === 0 && <li className="empty">Nothing yet. Start the mission.</li>}
        {items.map((e, i) => (
          <li key={`${e.t}-${i}`}>
            <time>{formatTicks(e.t)}</time>
            <b className={e.kind}>{e.who}</b>
            <span>{e.text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
