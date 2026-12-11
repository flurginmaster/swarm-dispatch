import type { ReactNode } from 'react';
import { hasRival, played, rivalFleet, rolesOf, player } from '../sim';
import type { Sim } from '../sim';

/** One legend icon, drawn the way drawMap draws it, in a 16 × 16 box. */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg className="legend-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      {children}
    </svg>
  );
}

const tri = (fill: string) => <polygon points="15,8 2,14 2,2" fill={fill} />;
const dot = (fill: string, core?: string) => (
  <>
    <circle cx="8" cy="8" r="5.5" fill={fill} />
    {core && <rect x="5" y="5" width="6" height="6" fill={core} />}
  </>
);

interface Item {
  icon: ReactNode;
  label: string;
}

/** What every mark on the map means, for the agents and features this mission has. */
export function AgentLegend({ sim }: { sim: Sim }) {
  const roles = rolesOf(sim.level);
  const has = (r: string) => roles.includes(r as (typeof roles)[number]) || (r === 'digger' && !!sim.level.switching);
  const rival = rivalFleet(sim);
  const evolves = !!player(sim).cfg.evolve;
  // On a mission that fixes how agents share news, the other way's marks never appear.
  const fixed = sim.level.fixed?.comm;
  const trails = fixed ? fixed === 'trails' : player(sim).cfg.comm === 'trails' || has('scout');
  const radio = fixed ? fixed === 'radio' : true;
  const yours: Item[] = [];
  if (has('scout')) yours.push({ icon: <Icon>{tri('var(--scout)')}</Icon>, label: 'Scout: sees 7 cells, carries nothing' });
  if (evolves)
    yours.push(
      { icon: <Icon><circle cx="8" cy="8" r="4" fill="var(--type-0)" /></Icon>, label: 'Light hauler, empty: the lighter the type, the smaller and paler' },
      { icon: <Icon><circle cx="8" cy="8" r="6.5" fill="var(--type-3)" /></Icon>, label: 'Heavy hauler, empty' },
      { icon: <Icon>{dot('var(--type-2)', 'var(--ore)')}</Icon>, label: 'Hauler carrying ore home' },
    );
  else
    yours.push(
      { icon: <Icon>{dot('var(--hauler)')}</Icon>, label: sim.level.switching ? 'Worker hauling, empty' : 'Hauler, empty' },
      {
        icon: <Icon>{dot('var(--lead)')}</Icon>,
        label: `Hauler heading out on a lead (${[trails && 'a trail', radio && 'the radio'].filter(Boolean).join(' or ')})`,
      },
      { icon: <Icon>{dot('var(--hauler)', 'var(--ore)')}</Icon>, label: 'Hauler carrying ore home' },
    );
  if (has('beacon'))
    yours.push(
      {
        icon: (
          <Icon>
            <polygon points="8,4 12,8 8,12 4,8" fill="var(--beacon)" />
            <circle cx="8" cy="8" r="7" fill="none" stroke="var(--beacon)" strokeWidth="1" />
          </Icon>
        ),
        label: 'Beacon, set out at the start, relaying radio',
      },
    );
  if (has('digger'))
    yours.push(
      { icon: <Icon><rect x="3" y="3" width="10" height="10" fill="var(--digger)" /></Icon>, label: sim.level.switching ? 'Worker digging' : 'Digger' },
      {
        icon: (
          <Icon>
            <rect x="3" y="3" width="10" height="10" fill="var(--digger)" />
            <rect x="5.5" y="5.5" width="5" height="5" fill="var(--rubble)" />
          </Icon>
        ),
        label: 'Digger carrying rubble',
      },
    );
  if (has('guard'))
    yours.push({ icon: <Icon><polygon points="3,3 13,3 13,9 8,14 3,9" fill="var(--guard)" /></Icon>, label: 'Guard: knocks ore out of rival haulers' });
  yours.push({
    icon: (
      <Icon>
        <circle cx="8" cy="8" r="4" fill={evolves ? 'var(--type-1)' : 'var(--hauler)'} />
        <circle cx="8" cy="8" r="7" fill="none" stroke="var(--danger)" strokeWidth="1.5" />
      </Icon>
    ),
    label: 'Red ring: blocked by another agent for a while',
  });

  const rivals: Item[] = hasRival(sim.level)
    ? [
        { icon: <Icon><circle cx="8" cy="8" r="5" fill="none" stroke="var(--danger)" strokeWidth="2" /></Icon>, label: 'Rival hauler, empty' },
        {
          icon: (
            <Icon>
              <circle cx="8" cy="8" r="5" fill="none" stroke="var(--danger)" strokeWidth="2" />
              <rect x="6" y="6" width="4" height="4" fill="var(--ore)" />
            </Icon>
          ),
          label: 'Rival hauler carrying ore',
        },
        ...(rival?.roles.includes('scout')
          ? [{ icon: <Icon><polygon points="14,8 3,3 3,13" fill="none" stroke="var(--danger)" strokeWidth="1.5" /></Icon>, label: 'Rival scout' }]
          : []),
        { icon: <Icon><polygon points="3,3 13,3 13,9 8,14 3,9" fill="var(--danger)" stroke="var(--ink)" strokeWidth="1.2" /></Icon>, label: rival?.cfg.breed ? 'Rival guard' : 'Rival guard (pushy or hostile only)' },
        { icon: <Icon><rect x="6" y="6" width="4" height="4" fill="var(--ore)" /></Icon>, label: 'Ore a guard knocked loose' },
        { icon: <Icon><rect x="1.5" y="1.5" width="13" height="13" fill="none" stroke="var(--danger)" strokeDasharray="3 2" /></Icon>, label: 'Rival base' },
        ...(rival?.cfg.comm === 'trails'
          ? [{ icon: <Icon><rect x="2" y="2" width="12" height="12" fill="var(--danger)" opacity="0.5" /></Icon>, label: "Rival's scent trail" }]
          : []),
      ]
    : [];

  const map: Item[] = [
    { icon: <Icon><rect x="1.5" y="1.5" width="13" height="13" fill="none" stroke="var(--ink)" strokeWidth="1.5" /></Icon>, label: 'Your base' },
    {
      icon: (
        <Icon>
          <circle cx="8" cy="8" r="6.5" fill="none" stroke="var(--ore)" strokeOpacity="0.6" strokeDasharray="2 2" />
          <rect x="5" y="6" width="2" height="2" fill="var(--ore)" /><rect x="9" y="8" width="2" height="2" fill="var(--ore)" />
        </Icon>
      ),
      label: 'Deposit, with ore left (empty once mined out)',
    },
  ];
  if (trails) map.push({ icon: <Icon><rect x="2" y="2" width="12" height="12" fill="var(--trail)" opacity="0.5" /></Icon>, label: 'Scent trail' });
  if (radio) map.push({ icon: <Icon><circle cx="8" cy="8" r="6.5" fill="none" stroke="var(--radio)" strokeWidth="1.5" opacity="0.7" /></Icon>, label: 'Radio ring: someone heard news' });
  if (sim.hasRubble)
    map.push(
      { icon: <Icon><rect x="3" y="3" width="10" height="10" fill="var(--rubble)" /></Icon>, label: 'Rubble (block size: how much)' },
      { icon: <Icon><rect x="1" y="1" width="14" height="14" fill="var(--line)" /></Icon>, label: 'Path worn by haulers' },
    );
  if (sim.level.groundOre)
    map.push({ icon: <Icon><rect x="6" y="6" width="4" height="4" fill="var(--ore)" /></Icon>, label: 'Ore a worker set down to dig, until someone picks it up' });
  if (sim.level.board)
    map.push({ icon: <Icon><circle cx="8" cy="8" r="6.5" fill="none" stroke="var(--radio)" strokeDasharray="3 2" /></Icon>, label: 'Live link reach (Common Picture)' });

  const fleets: Item[] =
    played(sim).length > 1
      ? played(sim).map((f) => ({
          icon: f.id ? (
            <Icon>
              <circle cx="8" cy="8" r="4" fill="var(--hauler)" />
              <circle cx="8" cy="8" r="7" fill="none" stroke="var(--fleet-b)" strokeWidth="1.5" />
            </Icon>
          ) : (
            <Icon>{dot('var(--hauler)')}</Icon>
          ),
          label: f.id
            ? `${f.name}: the same marks, ringed in green; its base, trails and radio rings are green`
            : `${f.name} (A): the marks above, as on every mission`,
        }))
      : [];

  const group = (title: string, items: Item[]) =>
    items.length > 0 && (
      <div className="legend-group">
        <h4>{title}</h4>
        <ul>
          {items.map((it) => (
            <li key={it.label}>
              {it.icon}
              <span>{it.label}</span>
            </li>
          ))}
        </ul>
      </div>
    );

  return (
    <details className="panel agent-legend" open>
      <summary>
        <em>K</em>Legend
      </summary>
      <div className="legend-groups">
        {group('Your fleet', yours)}
        {group('The rival fleet', rivals)}
        {group('The fleets', fleets)}
        {group('The map', map)}
      </div>
      <p className="note">Zoomed far out, every agent is a small square in its color. A red square is {rival ? 'a rival, or ' : ''}one of yours blocked for a while.</p>
    </details>
  );
}
