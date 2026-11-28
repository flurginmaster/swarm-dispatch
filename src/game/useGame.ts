import { useCallback, useEffect, useRef, useState } from 'react';
import { LEVELS, TPS, applyConfig, createSim, levelSeed, runToEnd, settingsOf, starsFor, step, withDefaults, player } from '../sim';
import type { Config, Settings, Sim } from '../sim';
import { loadSettings, loadStars, saveSettings, saveStars } from './storage';

export type Speed = 1 | 2 | 4 | 8;
/** Max sim steps per animation frame, so a slow frame cannot snowball. */
const MAX_STEPS_PER_FRAME = 12;
/** How often the panels re-render while the sim runs. */
const UI_REFRESH_MS = 120;

/** A fresh run of a mission, on the rules last used there (or its defaults the first time). */
function buildSim(levelIndex: number, seed: number, saved: Record<string, Partial<Settings>>): Sim {
  const level = LEVELS[levelIndex];
  return createSim(level, withDefaults(level, saved[level.id]), seed);
}

/** Random maps, and maps where the ground falls in, are different every run; the rest keep their own seed. */
const everyRunNew = (levelIndex: number) => {
  const l = LEVELS[levelIndex];
  return !!(l.random || l.faults || l.rockfalls);
};
const seedFor = (levelIndex: number) => (everyRunNew(levelIndex) ? (Math.random() * 1e9) | 0 : levelSeed(levelIndex));

export function useGame() {
  const settingsRef = useRef<Record<string, Partial<Settings>> | null>(null);
  settingsRef.current ??= loadSettings();
  const simRef = useRef<Sim | null>(null);
  if (simRef.current === null) simRef.current = buildSim(0, seedFor(0), settingsRef.current);

  const [levelIndex, setLevelIndex] = useState(0);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [debriefOpen, setDebriefOpen] = useState(false);
  const [stars, setStars] = useState<Record<string, number>>(loadStars);
  const [, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  const runningRef = useRef(running);
  const speedRef = useRef(speed);
  runningRef.current = running;
  speedRef.current = speed;

  const finish = useCallback((s: Sim) => {
    setRunning(false);
    setDebriefOpen(true);
    const earned = starsFor(s);
    setStars((prev) => {
      if (earned <= (prev[s.level.id] ?? 0)) return prev;
      const next = { ...prev, [s.level.id]: earned };
      saveStars(next);
      return next;
    });
  }, []);

  // Fixed-step simulation loop driven by animation frames.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const frame = (now: number) => {
      const s = simRef.current!;
      if (runningRef.current && !s.over) {
        acc += (Math.min(100, now - last) / 1000) * TPS * speedRef.current;
        let n = 0;
        while (acc >= 1 && n < MAX_STEPS_PER_FRAME && !s.over) {
          step(s);
          acc--;
          n++;
        }
        if (s.over) {
          acc = 0;
          finish(s);
        }
      }
      last = now;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [finish]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(refresh, UI_REFRESH_MS);
    return () => window.clearInterval(id);
  }, [running, refresh]);

  // Development only: finish the current run instantly, for checking the run report.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const w = window as unknown as { swarmSkipToEnd?: () => void };
    w.swarmSkipToEnd = () => {
      const s = simRef.current!;
      runToEnd(s);
      finish(s);
      refresh();
    };
    return () => {
      delete w.swarmSkipToEnd;
    };
  }, [finish, refresh]);

  const loadLevel = useCallback(
    (i: number, freshSeed = true) => {
      const seed = freshSeed || everyRunNew(i) ? seedFor(i) : levelSeed(i);
      simRef.current = buildSim(i, seed, settingsRef.current!);
      setLevelIndex(i);
      setRunning(false);
      setSelectedId(null);
      setDebriefOpen(false);
      refresh();
    },
    [refresh],
  );

  const reset = useCallback(() => loadLevel(levelIndex, false), [loadLevel, levelIndex]);

  const toggleRun = useCallback(() => {
    if (simRef.current!.over) {
      loadLevel(levelIndex, false);
      setRunning(true);
      return;
    }
    setRunning((r) => !r);
  }, [levelIndex, loadLevel]);

  const retry = useCallback(() => {
    loadLevel(levelIndex, false);
    setRunning(true);
  }, [levelIndex, loadLevel]);

  // Every change is remembered for this mission, so Try again and mission switches keep it.
  const remember = useCallback((s: Sim, settings: Settings | null) => {
    const all = { ...settingsRef.current! };
    if (settings) all[s.level.id] = settings;
    else delete all[s.level.id];
    settingsRef.current = all;
    saveSettings(all);
  }, []);

  const configure = useCallback(
    (patch: Partial<Config>) => {
      const s = simRef.current!;
      applyConfig(s, patch);
      const settings = settingsOf(player(s).cfg);
      remember(s, settings);
      // Before the start, rebuild the run from its seed, so a replay of these rules (in the run
      // report) is exactly what the player is about to watch.
      if (s.tick === 0 && !s.over) simRef.current = createSim(s.level, withDefaults(s.level, settings), s.seed);
      refresh();
    },
    [refresh, remember],
  );

  /** Back to the mission's own rules. Applies at once, even mid-run. */
  const resetSettings = useCallback(() => {
    const s = simRef.current!;
    const d = s.level.defaults;
    applyConfig(s, { ...d, crew: { ...d.crew } });
    remember(s, null);
    if (s.tick === 0 && !s.over) simRef.current = createSim(s.level, withDefaults(s.level), s.seed);
    refresh();
  }, [refresh, remember]);

  const select = useCallback(
    (id: number | null) => {
      setSelectedId(id);
      refresh();
    },
    [refresh],
  );

  return {
    sim: simRef.current,
    simRef,
    levelIndex,
    running,
    speed,
    selectedId,
    debriefOpen,
    stars,
    loadLevel,
    reset,
    toggleRun,
    retry,
    setSpeed,
    configure,
    resetSettings,
    select,
    closeDebrief: useCallback(() => setDebriefOpen(false), []),
    openDebrief: () => setDebriefOpen(true),
  };
}

export type Game = ReturnType<typeof useGame>;
