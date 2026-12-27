# A colony that grows and dies

Phase 4 of the Evolution plan: births, deaths and ore that comes back, so a run can show the feedback loops
behind overshoot, boom and bust, and collapse. Boom and Bust (Phase 5, below) is the first mission to use it.
Everything here is off unless a level sets `growth` (and `ore`), so every other mission plays exactly as before
(the fingerprint test is unchanged for them).

## The rules

Each fleet has its own birth and death rules, `Config.growth` (`Growth` in `src/sim/types.ts`):

| Field | Meaning |
|---|---|
| `cost` | Ore in store one new agent costs. |
| `upkeep` | Ore each agent eats from the store per minute. Beacons eat nothing. |
| `life` | Working life in seconds, on average; each agent's is drawn within a quarter either way. 0: no ageing. The starting crew is of every age: each has 20% to 100% of a life still to run. |
| `cap` | The most agents the fleet may have at once, beacons apart. |
| `start` | Ore in the store at the start. |
| `regrow` | A setting of the world, kept on the player's fleet: how fast ore regrows in place. |
| `seep` | A setting of the world, kept on the player's fleet: ore that seeps back into every deposit each minute. Unset: the level's own (`OreSupply.seep`). |

- **Store.** Ore taken home counts toward the score and goes into the store.
- **Births.** At most one a tick, while the store pays for it, the fleet is under its cap, and a cell at base is free to
  build it on (no two agents share a cell, so a crowd at base holds births back). A newborn is whichever type
  is furthest below its share of the crew mix (`nextRole`). The budget sets only the starting crew; changing the crew
  mid-run changes what is born next, never who is alive.
- **Deaths of age.** An agent dies where it stands. Ore it carried falls to the ground there, as ore anyone may pick
  up; rubble it carried is left as a pile.
- **Deaths of hunger.** Upkeep the store cannot pay is owed as hunger, and every `cost` owed kills one agent, the one
  with least life left. So a starving colony shrinks at a rate set by its own size.
- **Newborns know nothing** but base and the survey, if their fleet has one (see world-models.md). Knowledge dies with
  the agent that held it.
- An experiment whose colony has died out (no agents, and too little in store for a birth) ends there.

## How ore comes back

`Level.ore` (`OreSupply`):

| Rule | What happens |
|---|---|
| `regrow` | Each deposit grows back toward its starting size: per minute, `regrow × ore × (1 − ore / size)`, so fastest half full. `work` makes a thin deposit slower to work (seconds a load takes from a full deposit; half full takes twice as long), up to `WORK_CAP` (8) times as long, however thin. A hauler loading sees the deposit it stands at: if the deposit grows back meanwhile it loads sooner, and if the deposit runs out it leaves at once rather than waiting out its time. `seep` adds a little every minute even to a deposit mined out; without it, a deposit mined out stays empty for good. |
| `surface` | Deposits never grow back; a new one surfaces on open ground every `every` seconds, holding `amt` ore. |
| `buried` | As `surface`, but under rubble (`units` per cell). Nobody sees or reaches it until diggers have cleared every cell over it; then it is an ordinary deposit. A map can also bury ore from the start (`MapBuilder.buried`). |

Where and when ore surfaces is drawn with dice of its own (`Sim.oreRand`), apart from the agents' dice.

### Buried ore, and why diggers see it

Diggers normally work only rubble that matters: piles in tight ground ('clear'), thick ones ('spread'), and so on. A
mound in open ground over buried ore would never qualify, so nothing would ever uncover it. A digger therefore sees ore
glinting through rubble within its own vision (`oreBelow`), counts that rubble worth working whatever its drop rule,
and never drops spoil onto or beside it. Scouts and haulers do not see through rubble. Uncovering is stigmergic:
one agent's digging becomes another's hauling, and nobody is told (ontology.md).

Foraging diggers keep near rock, so a mound far out in open ground can wait a long time to be seen. The mission
should bury ore where diggers go, or accept that some stays buried.

## The loops

- **Births (reinforcing).** More agents bring more ore home, which pays for more agents.
- **Depletion (balancing, stigmergic).** More agents work deposits down; trips grow longer and thin deposits slower to
  work, so less ore comes home per agent.
- **Upkeep (balancing).** Every agent eats from the store.
- **Delays.** Agents born in a boom live on after it; a birth waits for the store to fill; trips take time; and the
  agents' own maps lag the ground, since a hauler that saw a deposit empty does not know it has grown back until it
  sees it again.

## Why thin deposits are slow to work

With regrowth alone, every setting tried collapsed to extinction. A hauler took ore at the same rate down to the last
unit, so any harvest above the regrowth rate drove a deposit to zero, and a deposit at zero never regrows. Making a
thin deposit slower to work (harvest per hauler falls as ore runs low) gives a stable level the colony can settle at.
Seepage lets a deposit mined out recover slowly, so a crash can be followed by a recovery. Both are world rules a
mission chooses; leaving them out is how a mission shows a collapse with no way back.

## Study

`studies/growth.study.ts`, on its own medium map (six deposits of 60 ore, base at the left, 12 agents to start,
radio, two scouts in the mix), 900 s runs, 40 seeds (`1000 + k × 7919`). Regrowth rows use `work: 2, seep: 0.03`
unless they say otherwise; the buried row has four diggers in the mix. Run it with:

```
SEEDS=40 STUDY_OUT=growth.out npx vitest run --config studies/vitest.config.ts studies/growth.study.ts
```

A run's shape, from its population (`cycles` in `src/sim/cycles.ts`, shared with Boom and Bust's report): **extinct**
(nobody left); **cycles** (two booms or more, each followed by a bust); **collapse** (one boom, and it ended below a third
of its peak); **steady** (none of these). A boom is a peak the colony then falls from by a swing, and a bust a trough it
then climbs back from by a swing; a swing is a quarter of the last peak, and at least 3 agents.

| Rules | Peak | Peak at (s) | End | Ore left | Born | Starved | Steady | Cycles | Collapse | Extinct | Uncovered |
|---|---|---|---|---|---|---|---|---|---|---|---|
| regrow, defaults {"cost":3,"upkeep":0.4,"life":300,"cap":80,"start":20,"regrow":1} | 80.0 | 199.9 | 20.0 | 63.4 | 165.3 | 1.2 | 0 | 0 | 40 | 0 | 0.0 |
| regrow, thin deposits no slower, no seep | 80.0 | 132.7 | 0.0 | 0.0 | 101.6 | 21.4 | 0 | 0 | 0 | 40 | 0.0 |
| regrow, no seep: a mined-out deposit stays empty | 80.0 | 208.6 | 0.0 | 0.0 | 120.6 | 24.1 | 0 | 0 | 0 | 40 | 0.0 |
| regrow, slow regrowth 0.3 | 79.9 | 260.1 | 8.2 | 37.0 | 119.6 | 1.2 | 0 | 0 | 40 | 0 | 0.0 |
| regrow, fast regrowth 2 | 80.0 | 158.4 | 80.0 | 77.8 | 251.7 | 0.0 | 40 | 0 | 0 | 0 | 0.0 |
| regrow, cheap births 2 | 80.0 | 103.2 | 26.6 | 7.3 | 204.3 | 8.4 | 19 | 0 | 21 | 0 | 0.0 |
| regrow, dear births 8 | 23.2 | 247.5 | 5.3 | 251.8 | 40.2 | 0.0 | 5 | 0 | 35 | 0 | 0.0 |
| regrow, light upkeep 0.25 | 80.0 | 176.0 | 17.3 | 15.0 | 186.3 | 0.3 | 2 | 0 | 38 | 0 | 0.0 |
| regrow, heavy upkeep 1 | 58.1 | 259.7 | 8.3 | 190.4 | 89.2 | 8.9 | 0 | 0 | 40 | 0 | 0.0 |
| regrow, long life 600 | 80.0 | 185.9 | 53.9 | 4.8 | 127.7 | 4.1 | 40 | 0 | 0 | 0 | 0.0 |
| regrow, cap 20 | 20.0 | 23.4 | 20.0 | 207.9 | 64.2 | 0.0 | 40 | 0 | 0 | 0 | 0.0 |
| surface | 80.0 | 120.6 | 78.7 | 10.4 | 255.8 | 1.4 | 40 | 0 | 0 | 0 | 0.0 |
| buried, with 4 diggers | 79.7 | 391.9 | 55.4 | 149.3 | 206.6 | 1.8 | 40 | 0 | 0 | 0 | 27.7 |

What it shows (rerun 2026-12-02, after agents stopped sharing cells and the slowdown on thin deposits was capped at 8 times; before, a hauler could stand two minutes over the last unit of a deposit):

- **Overshoot and collapse is the rule on regrowth.** With nothing holding it back, the colony reaches its cap of 80 inside four minutes and works the deposits down faster than they regrow: by the end only 63 of 360 ore is left in the ground, and the colony has fallen to a quarter of its peak (collapse in 40 of 40). The colony and the ore crash together.
- **Collapse with no way back.** Where a deposit mined out stays empty (no seep), every run dies out: 40 of 40.
- **A steady colony** comes from a limit the ore cannot overrun: a cap of 20, or ore that surfaces at a steady rate (40 of 40 each); from ore that regrows twice as fast (40 of 40, the colony held at its cap); or from agents that live twice as long (40 of 40, fewer births to pay for). Buried ore, uncovered by diggers, holds the colony steady in 40 of 40.
- **Booms and busts** appear in no setting here. Fifteen minutes is too short for a second boom, and making thin deposits slow to work holds a colony at a low level after its first crash, a stable level it cannot climb out of. (Shapes were first counted with a looser test, one fall of a quarter then a climb of a quarter, which called a few of these runs oscillating.)

These are the study's own map and settings, not a mission's. Boom and Bust has its own study, below.

## Boom and Bust

The first mission where the colony grows (`boom-and-bust` in `src/sim/levels.ts`): an experiment with no quota,
25 minutes long, on the growth study's map (six deposits of 60 ore). The player sets only the colony's growth: most
agents, birth cost, upkeep, working life, regrowth and seepage (`GrowthPanel`); communication and right of way are fixed
(radio, Shuffle, two scouts in every nine built). Its defaults are `{ cost: 3, upkeep: 0.4, life: 300, cap: 150, start: 20, regrow: 2, seep: 0.06 }`,
and ore regrows with no `work`: a thin deposit is as quick to work as a full one, so haulers strip deposits bare.

### Finding it

With `work: 2` (thin deposits slow to work), a second boom was rare: at most 2 runs in 8 in any setting tried, even
over 40 minutes. A colony that strips a deposit slowly leaves ore to regrow, settles low after its first crash, and stays there. With `work` off and seepage around 6%
a minute, the colony booms, strips the deposits, starves down to a few, and booms again once they have grown back. A
cycle takes about 12 minutes, so a run needs 25 to show two. The cap matters: at 150 the colony overshoots far enough
for a deep bust and a strong rebound, and all 40 runs cycle; at 120, only 19 of 40 do, even over 30 minutes.

Why it cycles, as loops: births reinforce (more agents, more ore, more births); depletion balances (more agents strip the
deposits, and less comes home); and the delays make it overshoot. Agents built in a boom live on after it and keep eating;
the store runs dry only after the deposits are stripped; and a deposit stripped bare comes back slowly, by seepage, until
it holds enough for regrowth (fastest half full) to take over.

### Study

`studies/boom.study.ts`, 40 seeds (`1000 + k × 7919`) and the mission's own seed (1219), one change at a time from the defaults:

The sensitivity sweep below predates Shuffle becoming the default, so its per-setting figures are historical. The current
lesson comparison was rerun under Shuffle and is reported below.

| Change | Cycles | Steady | Collapse | Extinct | Booms | Period (s) | Lowest after first boom | Peak | Mean | End | Ore home | Own seed |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| defaults | 40 | 0 | 0 | 0 | 2.0 | 723 | 10.9 | 150 | 57.7 | 38.5 | 1363 | cycles |
| most agents 100 | 36 | 0 | 4 | 0 | 1.9 | 694 | 16.4 | 100 | 52.4 | 26.2 | 1269 | cycles |
| most agents 70 | 16 | 23 | 1 | 0 | 1.4 | 621 | 22.8 | 70 | 48.7 | 30.7 | 1195 | steady |
| most agents 50 | 0 | 40 | 0 | 0 | 0.1 | - | 33.5 | 50 | 48.9 | 44.3 | 1247 | steady |
| most agents 40 | 0 | 40 | 0 | 0 | 0 | - | - | 40 | 39.5 | 40 | 1609 | steady |
| most agents 30 | 0 | 40 | 0 | 0 | 0 | - | - | 30 | 29.8 | 30 | 1403 | steady |
| most agents 20 | 0 | 40 | 0 | 0 | 0 | - | - | 20 | 20 | 20 | 1175 | steady |
| birth cost 6 | 0 | 39 | 1 | 0 | 1.0 | - | 19.9 | 65.1 | 34.0 | 28.9 | 1388 | steady |
| working life 150 s | 15 | 10 | 15 | 0 | 1.4 | 790 | 17.4 | 93.4 | 37.4 | 29.6 | 1482 | steady |
| working life 450 s | 35 | 0 | 5 | 0 | 1.9 | 802 | 14.8 | 150 | 72.4 | 29.3 | 1252 | cycles |
| upkeep 0.8 | 40 | 0 | 0 | 0 | 2.0 | 880 | 9.1 | 119.1 | 49.5 | 16.6 | 1460 | cycles |
| regrowth 1 | 18 | 0 | 22 | 0 | 1.4 | 642 | 18.1 | 134.2 | 44.8 | 25.7 | 1031 | cycles |
| regrowth 4 | 40 | 0 | 0 | 0 | 2.0 | 773 | 14.5 | 150 | 85.2 | 20.4 | 1999 | cycles |
| seepage 0.12 | 2 | 21 | 17 | 0 | 1.1 | 494 | 48.7 | 150 | 67.0 | 49.6 | 1651 | collapse |
| no seepage | 0 | 0 | 0 | 40 | 1.0 | - | 0 | 138.2 | 70.8 | 0 | 515 | extinct |

What it shows:

- **A colony that grows as big as its store allows booms and busts**: all 40 runs, two booms each, falling each time to
  about 11 agents from 150.
- **Held to 40, it is steady and brings home the most**: 1667.2 ore against 1380.3 in the current lesson comparison. That is about the most the deposits can
  feed for good. Ore home rises toward it from below (20, 30) and falls past it (50, 70): a limit a little above what the
  ore can feed does worse than none, because the colony holds there and keeps the deposits thin without ever having a
  boom's windfall.
- **Dearer births** also settle the colony (39 of 40), at a smaller size; **a shorter working life** half settles it.
- **Faster regrowth** brings home the most of anything (1999), still booming and busting: richer ore makes bigger booms.
  **Slower regrowth** turns half the runs into a single crash.
- **More seepage** damps the cycles (2 of 40 cycle) but the colony often ends low; **no seepage** kills every colony,
  as on the growth study's map.

### Lesson check

The claim: *a colony held to 40 agents brings home more ore than one that grows as big as its store allows*, judged on
ore home (30 ore counts as even). From the Shuffle defaults, against a colony held to 40: 40 shown, 0 against, 0 even
(1380.3 vs 1667.2 ore home on average), and shown on the mission's own seed (1406 vs 1653). From a colony held to 40, against one that may
grow to 150: 40 shown, 0 against, 0 even. Recounted on December 6, after haulers began giving up on a deposit they could
not get any nearer to (docs/lessons.md). The test suite (`src/sim/lessons-growth.slow.test.ts`) checks 8 pairs from each side and
the own seed, since a run takes about 4 s.

### What the player sees

The report says how the colony went (`colonyStory` in `src/sim/report.ts`): how many booms, how big, how far it fell,
and how long a cycle took; any pinch the colony lived through (`pinch`: a fall to a fifth or less of the most it had been, from 30 agents or more), with a note that in animals that breed, a pinch leaves later generations with less genetic variety; then births and deaths, and the ore left in the deposits. Its tiles are ore home, the colony at
its peak, booms, and ore left. The colony chart and the phase plot show the colony against its ore, and **Same map, one
change** compares ore home under six changes to the colony's growth. A 16× speed runs the 25 minutes in about 95 s, 64× in about 23 s, and Max as fast as the computer allows.
