# Next phases: loose ends, a review, and Co-evolution

Written 6 December 2026, after Evolution shipped (PRs 36 to 39). Three stages, in order:

1. **Loose ends** (phases A to E): small, independent fixes left open in the handoffs of 29 November and 2 December.
2. **A review of the whole simulation** (phase F): inconsistencies, information leaks, and efficiency.
3. **Co-evolution** (phases G and H): a mission where the rival fleet and its guards are the selective pressure, and the rival evolves too.

Each phase is its own branch and pull request, and starts with a plan the user agrees. A phase that changes how agents behave
changes fingerprints; it says so up front, and its PR lists every mission whose fingerprint moved and why.

## Stage 1: loose ends

### Phase A: the plan's phase table (docs only)

`docs/competing-fleets-plan.md` section 6 still lists phase 5 as Genomes and inheritance and phase 6 as Evolution, leaves out
Boom and Bust, and has no "what was done" sections after phase 3.

- **Numbering** (agreed with the user on 6 December): 4 Growth (PR 27); 4b Boom and Bust (PR 28); 5 Hauler types and inheritance
  (PR 36); 6 Evolution, live charts and fast-forward (PRs 37 to 39); 7 Co-evolution (this plan, phases G and H).
- Add "what was done" sections for 4, 4b, 5 and 6, each a few lines with its PRs, and point section 5 at `docs/evolution.md`.
- Mark the design choices section 5 left open as settled: which trait (speed against capacity), the pressure (near ore that
  fades), one fleet with no rival.

**Done when** the table matches what shipped. No code.

### Phase B: faster what-if replays

The run report replays the run on new seeds and under one-change variants: about 35 replays at about 3 s each on Boom and Bust
and Evolution, one to two minutes in all. They run on the page's main thread, one per `setTimeout`, in three batches in
`RunReport.tsx`. With Max a run now ends in seconds, so the report is the slowest part.

- **Run the replays in Web Workers.** A worker receives what a replay needs as plain data (the mission's id, each fleet's
  starting config, the seed, the variant) and rebuilds the mission from `LEVELS` itself, since a `Level` holds functions and
  cannot be posted. It sends back the `Replay` record.
- **Run two to four at once**, one per worker, up to `navigator.hardwareConcurrency - 1`.
- **Keep the order and the results.** Rows fill in as they finish, but each lands in its own place in the table. A replay in a
  worker must equal the same replay on the main thread: a test runs both and compares.
- **Fallback:** where workers fail to start, the current main-thread path runs.
- Measure the wait before and after on Boom and Bust and Evolution, in a browser, and put the numbers in the PR.

**Done when** the table fills several times faster and the page stays responsive while it does.

### Phase C: "Reset map" keeps the map

On four missions, "Reset map" deals a new map or new dice: Free Play and Sandbox (`random`), Shifting Ground (`faults`) and
All Hands (`rockfalls`). A player who changes one setting and resets is then comparing two different maps.

- "Reset map" restarts on the same seed, on every mission.
- A separate "New map" button, shown only on those four missions, deals a new seed.
- The run report already replays on new seeds, so the report needs no change. Check its wording still fits.

**Done when** a reset on each of the four gives the same map and the same falls, and "New map" gives a different one.
Fingerprints unchanged (they use fixed seeds).

### Phase D: claims for Free Play and Sandbox

Both missions have no claim, so their reports have nothing to check. Candidates from 29 November:

- **Free Play:** "sharing finds works on any map, not just one built for it": trails and scouts against haulers alone, silent,
  no scouts. 29 shown, 1 against, 10 even over 40 seeds. A second candidate, "a right-of-way rule keeps traffic moving on any
  map", scored 27/2/11.
- **Sandbox:** "at scale, a right-of-way rule decides the run": Priority against Stubborn, 40/0/0. Ideally measure the pattern
  itself (peak stuck agents, share of time spent waiting), not only ore home.

Rerun both on current `main` first: those figures predate several behaviour changes. Then add each lesson, its observed check
on the run itself, a row in `docs/lessons.md`, and the test over 40 seeds plus the own seed that the other missions have.
Two Fleets also has no claim; it needs a map redesign and stays out of this phase.

**Done when** both claims hold over 40 new seeds and on the own seed, and the tests pass.

### Phase E: Shifting Ground with no diggers

With no diggers, haulers are trapped in rubble for minutes on 14 of 21 seeds (once for 672 s of a 720 s run). The canyon
closing is the lesson, but agents frozen in place read as a bug.

- First find out what the trapped haulers are doing: stuck in a cell walled in by rubble, or looping between two plans.
- Likely fixes, smallest first: a hauler walled in steps out over the thinnest rubble, as a digger already does; or a hauler
  whose way home is shut waits at the edge of the rubble rather than inside it.
- The fix must not open the canyon by itself: with no diggers the road still shuts, and the lesson check still shows it.

**Done when** no hauler is trapped for more than a short time over the same 21 seeds, and Shifting Ground's lesson still holds
over 40 seeds. This changes Shifting Ground's fingerprint, and possibly All Hands'.

## Stage 2: Phase F, a review of the whole simulation

The sim is about 8,900 lines across `src/sim/`, most of it in `sim.ts`. The review reads all of it against three questions, and
writes its findings into `docs/review-2026-12.md` before fixing anything. Each finding gets a severity, a place in the code, and
evidence: a test, a probe or a measurement, not a reading alone.

### What it looks for

1. **Information leaks.** The rule in `docs/world-models.md`: an agent acts only on what it has sensed itself or been told.
   Known suspects:
   - `senseRivals` checks a rival it sees against every deposit in the world, including deposits the agent has never seen.
   - `homeField` and similar helpers may be built from the true terrain rather than the agent's own map.
   - Anything else that reads `s.grid`, `s.deposits` or another fleet's state from inside an agent's decision.

   Each leak is either fixed, or written up as a deliberate simplification with a reason, as the world-models doc already does
   for the few it keeps.
2. **Inconsistencies:**
   - between the code and the docs (`ontology.md`, `world-models.md`, each mission's doc);
   - between the in-game text (briefs, claims, caveats, the chatter) and what the sim does;
   - between missions that should share a rule but implement it twice;
   - between fleet A and the others, where the report still counts only fleet A (activity and waiting figures).
3. **Efficiency.** Profile `step` on the heaviest missions (Boom and Bust at its peak of 150 agents, Sandbox, Evolution) and
   find where the time goes: pathfinding, sensing, the board, the trace. Fix what is cheap to fix and leaves every fingerprint
   unchanged. List the rest with an estimate.

### How it ships

- One PR for the findings document.
- Then one PR per fix or per group of related fixes. Leak fixes change behaviour and fingerprints, and each needs its lesson
  checks rerun; efficiency fixes must leave fingerprints exactly as they are.
- The user decides which findings to fix, in what order, and which to accept as simplifications.

## Stage 3: Co-evolution

Built, to a changed design: both colonies breed guards by alarm, and the lesson is that their guard numbers race. See
[coevolution.md](coevolution.md). The plan below is kept as it was.

### What it should show

Two populations that are each other's selective pressure. When one adapts, the pressure on the other changes, so neither
settles: the classic name is the Red Queen ("it takes all the running you can do to keep in the same place"). Evolution showed
a colony adapting to a world that changed on a schedule. Co-evolution shows a colony adapting to an opponent that adapts back.

### A design to start from

It builds on what exists: hauler types and inheritance (phase 5), the rival fleet, and hostile guards that knock the whole load
out of a hauler they catch.

- **Your colony evolves hauler types, as in Evolution.** A guard's knock costs a heavy hauler 4 ore and a light one 1, and a
  fast hauler crosses guarded ground quicker. So guards favour light, quick haulers; with no guards, heavy ones bring home more.
- **The rival colony evolves how much it invests in guards.** Each birth is a guard or a hauler, and the chance follows what
  each brought its fleet lately: ore its haulers hauled home, against ore its guards knocked loose from yours and its haulers
  then picked up.
- **The expected cycle:**
  1. Your colony is heavy, so a knock pays well, and the rival breeds guards.
  2. Guards make your colony turn light, so a knock now pays little.
  3. The rival breeds haulers instead.
  4. With fewer guards, heavy haulers pay again, and the cycle repeats.

  The map, the timings and whether the cycle shows at all are for a study to find, as Evolution's were.
- **The control.** The same run with the rival's guard share fixed: your colony settles, light or heavy, instead of cycling.

### Questions to settle with the user, one at a time

1. **Does the rival evolve, or only yours?** If only yours evolves, against a fixed rival, it is selection by a predator, not
   co-evolution. The design above has both evolve.
2. **What the rival evolves:** its guard share, as above, or its guards' aggression (pushy against hostile), or both.
3. **Which map:** Contested Ground's, or a new one with ore that forces both fleets to cross the same ground.
4. **What the player sets:** mutation on each side, the rival's starting guard share, and whether the player can freeze either
   side for the control.
5. **What counts as the lesson shown:** a cycle (at least one swing each way, on each side, in step), or only a response (your
   colony tracks the rival's guard share).

### Phase G: the engine and a study

- Inheritance on the rival fleet: a role at birth chosen by credit, as hauler types are now.
- Credit for guards: ore knocked loose and recovered by their own fleet. This needs tracking of which knock a pile came from.
- A headless study over many seeds that finds a map and timings where the cycle shows, with the fixed-rival control beside it.
- Every existing fingerprint must match: all of it is off unless a mission sets it.

### Phase H: the mission

- The mission itself: map, rank, briefs, the player's settings, the lesson with its observed check, and what-if rows.
- Live charts: your colony's make-up over time and the rival's guard share on the same time axis, so the player sees one
  chase the other.
- The test over 40 seeds plus the own seed, a row in `docs/lessons.md`, and the docs.

**Done when** the cycle shows on the own seed and over most of 40 new seeds, the fixed-rival control does not cycle, and the
user has played it.
