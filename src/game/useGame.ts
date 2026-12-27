import { useCallback, useEffect, useRef, useState } from 'react';
import { LEVELS, applyConfig, createSim, fleetDefaults, runToEnd, settingsOf, starsFor, step, withDefaults } from '../sim';
import type { Config, Level, Settings, Sim } from '../sim';
import { runFrame } from './frame';
import type { Speed } from './frame';
import { freshDice, mapSeedFor, newSeedLabel } from './seeds';
import { loadFleetSettings, loadSettings, loadStars, saveFleetSettings, saveSettings, saveStars } from './storage';

export type { Speed } from './frame';
/** How often the panels re-render while the sim runs. */
const UI_REFRESH_MS = 120;

/** Saved rules: the player's fleet (A) per mission, and the other fleets (B, C...) per mission. */
interface Saved {
  a: Record<string, Partial<Settings>>;
  others: Record<string, Partial<Settings>[]>;
}

/**
 * Every fleet's config for a mission, from what was saved (or each fleet's defaults the first time). A rival
 * the player does not set always starts on its own defaults, so a change to them reaches every player.
 */
function configsFor(level: Level, saved: Saved): Config[] {
  const others = (level.fleets ?? []).map((spec, j) =>
    withDefaults(level, { ...fleetDefaults(level, j + 1), ...(spec.opponent ? {} : saved.others[level.id]?.[j]) }),
  );
  return [withDefaults(level, saved.a[level.id]), ...others];
}

/** A fresh run of a mission, on the rules last used there (or its defaults the first time), its map and new dice. */
function buildSim(levelIndex: number, seed: number, dice: number, saved: Saved): Sim {
  const level = LEVELS[levelIndex];
  return createSim(level, configsFor(level, saved), seed, dice);
}


export function useGame() {
  const settingsRef = useRef<Saved | null>(null);
  settingsRef.current ??= { a: loadSettings(), others: loadFleetSettings() };
  const simRef = useRef<Sim | null>(null);
  if (simRef.current === null) simRef.current = buildSim(0, mapSeedFor('open', 0, 0), freshDice(), settingsRef.current);

  const [levelIndex, setLevelIndex] = useState(0);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [debriefOpen, setDebriefOpen] = useState(false);
  /** On missions with several fleets: which fleet the controls edit, and whose sightings the map shows (null: all). */
  const [fleet, setFleet] = useState(0);
  const [viewFleet, setViewFleet] = useState<number | null>(null);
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
        acc = runFrame(s, speedRef.current, acc, now - last).acc;
        if (s.over) finish(s);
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
    const w = window as unknown as { swarmSkipToEnd?: () => void; swarmStep?: (n: number) => void };
    w.swarmSkipToEnd = () => {
      const s = simRef.current!;
      runToEnd(s);
      finish(s);
      refresh();
    };
    // Advance the run n ticks, for looking at the map partway through.
    w.swarmStep = (n: number) => {
      const s = simRef.current!;
      for (let k = 0; k < n && !s.over; k++) step(s);
      if (s.over) finish(s);
      refresh();
    };
    return () => {
      delete w.swarmSkipToEnd;
      delete w.swarmStep;
    };
  }, [finish, refresh]);

  /**
   * Builds a fresh run of mission i, on new dice every time: the same rules never play out quite the same way twice.
   * A random map is dealt afresh on opening the mission or asking for a new map, and kept otherwise.
   */
  const startRun = useCallback(
    (i: number, how: 'open' | 'new' | 'again') => {
      const seed = mapSeedFor(how, i, simRef.current!.seed);
      simRef.current = buildSim(i, seed, freshDice(), settingsRef.current!);
      setLevelIndex(i);
      setRunning(false);
      setSelectedId(null);
      setDebriefOpen(false);
      setFleet(0);
      setViewFleet(null);
      refresh();
    },
    [refresh],
  );

  const loadLevel = useCallback((i: number) => startRun(i, 'open'), [startRun]);
  const reset = useCallback(() => startRun(levelIndex, 'again'), [startRun, levelIndex]);
  /** A new map, on the missions whose maps are random. */
  const newMap = useCallback(() => startRun(levelIndex, 'new'), [startRun, levelIndex]);

  const toggleRun = useCallback(() => {
    if (simRef.current!.over) {
      startRun(levelIndex, 'again');
      setRunning(true);
      return;
    }
    setRunning((r) => !r);
  }, [levelIndex, startRun]);

  const retry = useCallback(() => {
    startRun(levelIndex, 'again');
    setRunning(true);
  }, [levelIndex, startRun]);

  // Every change is remembered for this mission, fleet by fleet, so Try again and mission switches keep it.
  const remember = useCallback((s: Sim, reset = false) => {
    const { a, others } = settingsRef.current!;
    const nextA = { ...a };
    const nextOthers = { ...others };
    if (reset) {
      delete nextA[s.level.id];
      delete nextOthers[s.level.id];
    } else {
      nextA[s.level.id] = settingsOf(s.fleets[0].cfg);
      if (s.fleets.length > 1) nextOthers[s.level.id] = s.fleets.slice(1).map((f) => settingsOf(f.cfg));
    }
    settingsRef.current = { a: nextA, others: nextOthers };
    saveSettings(nextA);
    saveFleetSettings(nextOthers);
  }, []);

  /** Change one fleet's rules (the player's own, A, unless another is given). */
  const configure = useCallback(
    (patch: Partial<Config>, fleetIndex = 0) => {
      const s = simRef.current!;
      applyConfig(s, patch, fleetIndex);
      remember(s);
      // Before the start, rebuild the run on its map and dice, so a replay of these rules (in the run
      // report) is exactly what the player is about to watch.
      if (s.tick === 0 && !s.over) simRef.current = createSim(s.level, configsFor(s.level, settingsRef.current!), s.seed, s.dice);
      refresh();
    },
    [refresh, remember],
  );

  /** Back to the mission's own rules, for every fleet. Applies at once, even mid-run. */
  const resetSettings = useCallback(() => {
    const s = simRef.current!;
    for (const f of s.fleets) {
      const d = fleetDefaults(s.level, f.id);
      applyConfig(s, { ...d, crew: { ...d.crew } }, f.id);
    }
    remember(s, true);
    if (s.tick === 0 && !s.over) simRef.current = createSim(s.level, configsFor(s.level, settingsRef.current!), s.seed, s.dice);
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
    newMap,
    newMapLabel: newSeedLabel(levelIndex),
    reset,
    toggleRun,
    retry,
    setSpeed,
    configure,
    resetSettings,
    fleet,
    setFleet: useCallback((k: number) => { setFleet(k); refresh(); }, [refresh]),
    viewFleet,
    setViewFleet: useCallback((k: number | null) => { setViewFleet(k); refresh(); }, [refresh]),
    select,
    closeDebrief: useCallback(() => setDebriefOpen(false), []),
    openDebrief: () => setDebriefOpen(true),
  };
}

export type Game = ReturnType<typeof useGame>;
