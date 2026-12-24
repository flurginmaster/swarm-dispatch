import type { ReactNode } from 'react';
import type { Role } from '../sim';

/** One icon, drawn the way drawMap draws it, in a 16 × 16 box. */
export function Icon({ children }: { children: ReactNode }) {
  return (
    <svg className="legend-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      {children}
    </svg>
  );
}

export const tri = (fill: string) => <polygon points="15,8 2,14 2,2" fill={fill} />;
export const dot = (fill: string, core?: string) => (
  <>
    <circle cx="8" cy="8" r="5.5" fill={fill} />
    {core && <rect x="5" y="5" width="6" height="6" fill={core} />}
  </>
);

/** A forger: a hook in your trail color, edged in red. */
export const forgerIcon = (
  <Icon>
    <path d="M10 2 V10 A3.5 3.5 0 0 1 3 10 L3 7" fill="none" stroke="var(--danger)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M10 2 V10 A3.5 3.5 0 0 1 3 10 L3 7" fill="none" stroke="var(--trail)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </Icon>
);

/** A mimic: a house in your trail color, edged in red; smaller and faint while it putters by its nest. */
export const house = (faint: boolean) => (
  <Icon>
    <path d={faint ? 'M8 4.5 L11 7 V11 H5 V7 Z' : 'M8 2.5 L13.5 7 V13.5 H2.5 V7 Z'} fill="var(--trail)" stroke="var(--danger)" strokeWidth="1.4" strokeLinejoin="round" opacity={faint ? 0.6 : 1} />
  </Icon>
);

/** A miner (Symbiosis): a hexagon in the miners' color, with a core of what it carries. */
export const hex = (core?: string) => (
  <Icon>
    <polygon points="12.3,5.5 12.3,10.5 8,13 3.7,10.5 3.7,5.5 8,3" fill="var(--miner)" transform="translate(8 8) scale(1.25) translate(-8 -8)" />
    {core && <polygon points="10.2,6.7 10.2,9.3 8,10.6 5.8,9.3 5.8,6.7 8,5.4" fill={core} />}
  </Icon>
);

/** Each agent type as the 2D map draws it, in its usual state: empty-handed, out working. */
export const ROLE_ICON: Record<Role, ReactNode> = {
  scout: <Icon>{tri('var(--scout)')}</Icon>,
  hauler: <Icon>{dot('var(--hauler)')}</Icon>,
  beacon: (
    <Icon>
      <polygon points="8,4 12,8 8,12 4,8" fill="var(--beacon)" />
      <circle cx="8" cy="8" r="7" fill="none" stroke="var(--beacon)" strokeWidth="1" />
    </Icon>
  ),
  digger: <Icon><rect x="3" y="3" width="10" height="10" fill="var(--digger)" /></Icon>,
  guard: <Icon><polygon points="3,3 13,3 13,9 8,14 3,9" fill="var(--guard)" /></Icon>,
  forger: forgerIcon,
  mimic: house(false),
  miner: hex(),
};

/** A hauler heading out on a lead. */
export const leadIcon = <Icon>{dot('var(--lead)')}</Icon>;
