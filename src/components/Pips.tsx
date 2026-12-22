/** `n` pips, the first `on` filled: a mission's complexity rank, in the Intro's table and the mission bar. */
export function Pips({ on, n = 5 }: { on: number; n?: number }) {
  return (
    <span className="rank-pips" aria-hidden="true">
      {Array.from({ length: n }, (_, k) => (
        <i key={k} className={k < on ? 'on' : ''} />
      ))}
    </span>
  );
}
