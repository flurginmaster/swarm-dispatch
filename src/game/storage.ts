const KEY = 'swarm-dispatch-stars';

/** Best stars per mission, kept in this browser only. Storage can be blocked, so every access is guarded. */
export function loadStars(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, number>;
  } catch {
    return {};
  }
}

export function saveStars(stars: Record<string, number>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(stars));
  } catch {
    /* private window or blocked storage: progress just is not remembered */
  }
}
