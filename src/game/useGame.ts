import { useCallback, useEffect, useRef, useState } from 'react';
import { LEVELS, TPS, applyConfig, createSim, decayOf, levelSeed, starsFor, step } from '../sim';
import type { Config, Sim } from '../sim';
import { loadStars, saveStars } from './storage';

export type Speed = 1 | 2 | 4 | 8;
/** Max sim steps per animation frame, so a slow frame cannot snowball. */
const MAX_STEPS_PER_FRAME = 12;
/** How often the panels re-render while the sim runs. */
const UI_REFRESH_MS = 120;

function buildSim(levelIndex: number, seed: number): Sim {
  const level = LEVELS[levelIndex];
  const d = level.defaults;
  return createSim(level, { ...d, decay: decayOf(d.memory) }, seed);
}

const seedFor = (levelIndex: number) =>
  LEVELS[levelIndex].random ? (Math.random() * 1e9) | 0 : levelSeed(levelIndex);

export function useGame() {
  const simRef = useRef<Sim | null>(null);
  if (simRef.current === null) simRef.current = buildSim(0, seedFor(0));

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

  const loadLevel = useCallback(
    (i: number, freshSeed = true) => {
      const seed = freshSeed || LEVELS[i].random ? seedFor(i) : levelSeed(i);
      simRef.current = buildSim(i, seed);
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

  const configure = useCallback(
    (patch: Partial<Config>) => {
      applyConfig(simRef.current!, patch);
      refresh();
    },
    [refresh],
  );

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
    select,
    closeDebrief: () => setDebriefOpen(false),
  };
}

export type Game = ReturnType<typeof useGame>;
