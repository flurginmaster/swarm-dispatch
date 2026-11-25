# Shifting Ground: the experiment and its balance

Shifting Ground is an experiment, not a mission to win. A canyon road links the base to the ore, and the ground keeps caving in across it. The run lasts until the storm. The report then says how much of the time the short way was open, what that cost, and what to try next.

Rerun the numbers with `npm run study:diggers` (a few minutes). Do it after changing digger stats in `src/sim/roles.ts`, the `DIG` tunables in `src/sim/sim.ts`, or the mission map.

## Why it is set up this way

The mission teaches stigmergy, so nothing in it is a signal:

- **No radio, no scouts.** The ore was surveyed before the run, so every agent starts knowing where it is. That is prior knowledge, not a message from another agent. From then on an agent's knowledge changes only by what it sees: a hauler that finds a deposit empty learns that by arriving.
- **Diggers react only to rubble in sight.** They work the biggest pile they can see and take from its thinnest cell. They drop each load a few cells away, never onto or next to a pile bigger than the pile limit.
- **Diggers keep off worn paths.** Every hauler that walks a cell wears it a little, and the wear fades (half-life about 40 s). With "keep off worn paths" on, diggers will not drop rubble on worn ground. Nobody lays the path to inform anyone: it is a by-product of hauling.
- **Each hauler picks a deposit for itself.** With nothing to tell it where the others are going, it picks at random, nearer deposits more likely (`HAUL.pull`). Picking the nearest sent every hauler to the same deposit in one long line. See [variation.md](variation.md).
- **The fleet shares one map of rock and rubble, updated by what anyone sees.** Haulers plan around rubble they know of and take the long way when the canyon is cut. This is the same simplification as on every other mission.

Stigmergy is slow and wasteful as a strategy. The experiment shows where it does work: in upkeep, where the environment is always the up-to-date to-do list. Rubble that falls is a job, rubble that has been moved is a smaller job, and the haulers' path marks where not to put it.

## Method

The defaults are 4 diggers, 14 haulers, 4 cave-ins a minute (40 units each, spread 10 to a cell) and a pile limit of 40. Diggers see 4 cells, carry 4 units and step every 4 ticks (5 when loaded). Like every agent, each digger's time per step and load are drawn within ±20% of those figures when it is made (`VARY`, see [variation.md](variation.md)).

The study changes one thing at a time. Each row is the mission's own seed plus 20 more: 21 runs, each 240 s.

| Column | Meaning |
| --- | --- |
| Open | Average share of the run the short way through the canyon was open: a walk of 60 steps or less from base to the far ore. The long way round is about 98. |
| Ore | Average ore home in the run. |
| Fell / moved | Rubble units dropped by cave-ins, and picked up by diggers. |
| Churn | Share of rubble picked up that a digger had already moved once. |
| On path | Loads dropped on ground haulers had worn into a path. |
| Piles | New piles started on open ground. |
| Carry | Average straight-line distance from where a load was picked up to where it was dropped, in cells. |
| Canyon: units / cells | Rubble left in the fault zone (the canyon) when the run ends, in units and in cells it blocks. |
| Digger time | Share spent looking for (or walking to) rubble, digging, carrying, and waiting. |

## Results

| Change | Open | Ore | Fell | Moved | Churn | On path | Piles | Carry | Canyon: units / cells | Digger time: search / dig / carry / wait |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Defaults (4 diggers)** | **81%** | **80.7** | **465** | **358** | **46%** | **0** | **9** | **3.7** | **395 / 40** | **55 / 10 / 32 / 3** |
| 0 diggers | 78% | 100.8 | 459 | 0 | — | 0 | 0 | — | 434 / 43 | — |
| 2 diggers | 85% | 95.0 | 455 | 179 | 28% | 0 | 6 | 3.6 | 409 / 42 | 53 / 11 / 35 / 2 |
| 3 diggers | 88% | 89.8 | 456 | 254 | 37% | 0 | 7 | 3.7 | 396 / 42 | 57 / 10 / 30 / 3 |
| 5 diggers | 89% | 77.9 | 453 | 477 | 53% | 0 | 12 | 3.6 | 369 / 37 | 54 / 11 / 31 / 4 |
| 6 diggers | 89% | 72.0 | 460 | 516 | 52% | 0 | 11 | 3.6 | 390 / 38 | 56 / 10 / 29 / 6 |
| 8 diggers | 91% | 60.5 | 446 | 722 | 63% | 0 | 16 | 3.5 | 358 / 36 | 56 / 10 / 28 / 7 |
| No cave-ins | 100% | 92.9 | 0 | 0 | — | 0 | 0 | — | 0 / 0 | — |
| 2 cave-ins a minute | 100% | 92.0 | 253 | 332 | 58% | 0 | 10 | 3.6 | 207 / 22 | 67 / 10 / 21 / 2 |
| 9 cave-ins a minute | 40% | 59.0 | 839 | 321 | 33% | 0 | 10 | 3.8 | 720 / 73 | 46 / 9 / 41 / 4 |
| 12 cave-ins a minute | 26% | 53.2 | 982 | 339 | 33% | 0 | 11 | 3.8 | 844 / 85 | 45 / 10 / 42 / 3 |
| Diggers ignore worn paths | 86% | 80.9 | 431 | 369 | 50% | 65 | 9 | 3.4 | 371 / 43 | 57 / 10 / 29 / 4 |
| Pile limit 8 | 80% | 80.9 | 431 | 235 | 40% | 0 | 19 | 4.2 | 345 / 40 | 46 / 7 / 43 / 5 |
| Pile limit 20 | 86% | 83.8 | 439 | 298 | 40% | 0 | 11 | 3.8 | 367 / 40 | 46 / 9 / 41 / 4 |
| Pile limit 80 | 85% | 82.9 | 457 | 337 | 44% | 0 | 7 | 3.7 | 406 / 40 | 60 / 10 / 25 / 5 |
| Pile limit 160 | 79% | 80.5 | 457 | 323 | 49% | 0 | 8 | 3.6 | 411 / 42 | 65 / 9 / 22 / 3 |
| Vision 2 | 84% | 81.4 | 443 | 403 | 50% | 0 | 14 | 3.1 | 377 / 40 | 65 / 12 / 22 / 1 |
| Vision 6 | 89% | 83.7 | 460 | 347 | 43% | 0 | 8 | 3.8 | 399 / 40 | 51 / 10 / 33 / 5 |
| Vision 8 | 88% | 84.7 | 443 | 304 | 35% | 0 | 10 | 4.0 | 366 / 38 | 54 / 9 / 32 / 5 |
| Capacity 2 | 77% | 79.4 | 452 | 265 | 40% | 0 | 8 | 3.6 | 401 / 45 | 57 / 5 / 34 / 4 |
| Capacity 8 | 93% | 86.5 | 465 | 492 | 49% | 0 | 10 | 3.7 | 380 / 36 | 50 / 17 / 30 / 3 |
| Speed 3/4 ticks (hauler speed) | 92% | 85.8 | 466 | 505 | 54% | 0 | 11 | 3.7 | 385 / 39 | 53 / 11 / 32 / 4 |
| Speed 6/8 ticks | 83% | 82.2 | 460 | 198 | 35% | 0 | 7 | 3.8 | 399 / 42 | 60 / 9 / 29 / 2 |
| Drop reach 2 | 85% | 81.6 | 467 | 414 | 47% | 0 | 12 | 3.2 | 391 / 41 | 52 / 12 / 33 / 3 |
| Take the nearest cell (`pick: 'near'`) | 76% | 77.8 | 460 | 450 | 53% | 0 | 11 | 3.7 | 364 / 44 | 54 / 13 / 31 / 2 |
| No memory of where rubble was (`remember` off) | 80% | 79.2 | 446 | 320 | 42% | 0 | 9 | 3.7 | 384 / 40 | 58 / 9 / 30 / 2 |
| Remember only the current pickup (`recall: 1`) | 83% | 81.5 | 463 | 332 | 46% | 0 | 9 | 3.5 | 405 / 42 | 56 / 9 / 32 / 3 |
| Remember 8 pickups (`recall: 8`) | 79% | 79.9 | 468 | 333 | 43% | 0 | 9 | 3.7 | 402 / 41 | 55 / 10 / 30 / 5 |
| Drop on open ground only (`gather` off) | 86% | 82.4 | 467 | 372 | 45% | 0 | 24 | 3.7 | 386 / 40 | 56 / 11 / 31 / 3 |
| Spread, take any rubble (drop rule Spread, `pickDense: 0`) | 79% | 79.7 | 439 | 386 | 50% | 0 | 41 | 4.0 | 340 / 37 | 57 / 11 / 30 / 2 |
| Spread, take only thick rubble (`pickDense: 12`) | 84% | 82.1 | 464 | 339 | 37% | 0 | 18 | 4.2 | 368 / 38 | 61 / 10 / 27 / 2 |
| Spread, take only thicker rubble (`pickDense: 24`) | 84% | 81.2 | 473 | 258 | 27% | 0 | 13 | 4.2 | 384 / 41 | 71 / 8 / 19 / 2 |
| Drop rule Carry off | 90% | 84.2 | 459 | 191 | 17% | 0 | 14 | 5.7 | 357 / 39 | 63 / 6 / 29 / 2 |
| Carry off, up to 60 steps | 81% | 80.5 | 462 | 185 | 14% | 0 | 14 | 6.2 | 358 / 39 | 60 / 5 / 30 / 4 |

Read differences under about 5 to 8 points as noise. Over 61 runs the defaults give 86% open, against 81% in this table, and anything that draws a few extra random numbers reshuffles every run (see [variation.md](variation.md)). Earlier versions of this table showed the defaults at 91% to 96% open with the same rules; the hauler change moved the numbers that much. One run on one seed varies far more: the mission's own seed gives 39% open with the defaults, against 81% on average.

## What it shows

1. **There is a collapse rate the crew can absorb, and past it the road fails quickly.** Four diggers keep the short way open 81% to 86% of the time at 4 cave-ins a minute, and all the time at 2. At 9 a minute it is open 40% of the time, and at 12 about a quarter. The diggers do not move more rubble at higher rates (about 330 units, against 360 at 4 a minute); they just fall behind. That is the balance point between collapse and repair.
2. **Keeping the road open and delivering ore are different goals.** Each digger takes a hauler's place. Going from 0 to 4 diggers raises the road from 78% to 81–86% open, and 8 diggers to 91%, but ore falls from 101 to 81, and with 8 diggers to 60. Two or three diggers keep the road as open as four, within noise, and bring home more ore. Each hauler delivers more, because the road is open more often, but there are fewer of them. Stigmergy buys upkeep, not throughput.
3. **The worn path is a second stigmergic loop, and it matters.** When diggers ignore it, about 65 loads a run land on the haulers' path, and the canyon ends with more blocked cells (43 against 40). When they keep off it, none do. The effect on how often the road is open is now within noise: the haulers walk round a load dropped on the path. The haulers never mean to mark the road: walking it does, and the diggers respond.
4. **No single digger stat stands out.** Capacity spans the widest range (77% open at 2 units, 93% at 8). At 2 cells of vision diggers spend 65% of their time searching, yet the road is open 84%, within noise of the defaults. Capacity and speed matter less than on the old wall map, because cave-ins are scattered small jobs, not one big one.
5. **Churn is high and mostly harmless.** About half of all rubble picked up had already been moved once, as diggers shuffle small piles around the canyon. More diggers means more churn: 63% with 8. Churn counts rubble any digger had moved before; one digger carrying its own load straight back is a different thing, and is ruled out (see below). That is the cost of having no plan for where rubble should end up.
6. **A low pile limit makes many small piles; a high one makes diggers idle.** At 8, diggers start 19 new piles and spend 43% of their time carrying, hunting for somewhere legal to drop. At 160, piles stay big and few and diggers spend two thirds of their time searching. The limit shapes what the canyon looks like more than whether the road stays open.

## Back and forth between two piles

A digger takes from the biggest pile it sees and, under Heap, drops on the biggest pile it may join. Once it only remembered the pile it had just dropped on, so after one drop elsewhere the pile it had built became the biggest target again: it carried A to B, then B back to A. About 11% of heap trips (4% under Spread) carried a load back toward where the same digger had just brought it from, and players saw diggers shuttle between two piles every run.

Two fixes were tried, both a digger's own memory and nothing else. This table was measured before agents varied in speed and load:

| Fix | Open | Moved | Back-and-forth trips | Digger time: search |
| --- | --- | --- | --- | --- |
| None (remember only the last drop) | 91% | 341 | 11% | 59% |
| Leave alone the piles of its last 4 drops when picking up | 83% | 240 | 2% | 69% |
| **Drop nothing on the piles of its last 4 pickups, or within a cell of those spots** | **91%** | **371** | **1%** | **55%** |

Skipping recent drop piles at pickup hides most of the small canyon's piles from the digger, so it searches more and the road suffers. Refusing to drop back where it took costs nothing: it only narrows where a load goes. That is the rule now (`DIG.recall`, 4 pickups). The "within a cell" part matters because a cell dug clear stops belonging to any pile, and without it a digger dropped loads back into the hole it had just dug. A test checks that fewer than 3% of trips go back, under every drop rule.

A digger with a load could also wall itself in with its own pile and stand there for the rest of the run, with others queued behind it. After `carryMax` steps with no legal drop and no way to move, it now puts the load on the roomiest cell beside it (never on a worn path while "keep off worn paths" is on).

## Where to drop: heap, spread or carry away

Watching a run, diggers seem to build a new heap two cells from the one they took it from. Three drop rules were tried against that, all still stigmergic (a digger reacts only to rubble it sees, its own memory and the haulers' worn path). They are the player's **Drop rule** setting (`Config.drop`), with thresholds in `DIG` in `src/sim/sim.ts`.

- **Heap (`'heap'`, the default).** Drop 2 to 4 cells away, onto the biggest pile the pile limit allows.
- **Spread (`'spread'`).** Drop 2 to 4 cells away where the least rubble lies within 2 cells, so loads thin out. Only take rubble where at least `pickDense` units lie within 2 cells, or from a worn path. Thin scatterings are left alone, so nobody carries them back.
- **Carry off (`'carry'`).** A density rule: walk away from the pickup, by walking distance and toward the side with less rubble, until fewer than `dropDense` units lie within 2 cells. Drop there, then go back to the last work site. Only take rubble where at least `carryPick` units lie, or from a worn path. Drop anyway after `carryMax` steps.

A fourth rule, carrying loads to open ground (few rock or rubble cells around), did no better than Carry off and was removed. So was a crowding rule (a pile looks smaller for every other digger already at it). It made no measurable difference, and it would be the one rule where a digger reacts to other agents instead of to the work.

Differences of a few points need more runs than the main table, so these rows are the mission's own seed plus 60 more (61 runs each):

| Drop rule | Open | Ore | Moved | Churn | Piles | Carry | Canyon: units / cells | Digger time: search / dig / carry / wait |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Heap (default)** | **86%** | **83.1** | **364** | **47%** | **9** | **3.7** | **402 / 40** | **55 / 10 / 31 / 4** |
| Heap, `gather` off | 89% | 84.1 | 392 | 47% | 24 | 3.7 | 379 / 40 | 55 / 11 / 31 / 3 |
| Spread, `pickDense` 12 | 89% | 84.3 | 343 | 38% | 18 | 4.1 | 370 / 38 | 62 / 10 / 26 / 2 |
| Carry off | 89% | 84.2 | 186 | 17% | 15 | 5.9 | 368 / 41 | 65 / 5 / 27 / 2 |
| Carry off, up to 60 steps | 83% | 81.6 | 178 | 16% | 15 | 6.1 | 365 / 41 | 62 / 5 / 29 / 3 |

What this shows:

1. **The rules change where the rubble goes, not how often the road is open.** Spreading leaves about 8% less rubble in the canyon and cuts churn from 47% to 38%. Carrying off cuts churn to 17% and carries loads about 60% farther. Yet the road is open 83% to 89% of the time under every rule, a spread within noise, and the canyon ends with about 40 blocked cells under each. Heaping packs the same rubble into fewer, bigger piles. With "keep off worn paths" on, those piles sit beside the road, not on it.
2. **Carrying far is paid for in rubble not moved.** Carry off moves about half as much rubble as heaping, because each load takes a long walk. Rubble that would close the road waits longer for a digger. Raising the carry limit to 60 steps changes nothing: the ground thins out within 5 to 6 cells, long before the canyon ends.
3. **Moving rubble back is real but cheap to stop.** With spreading and no pickup threshold (`pickDense` 0) churn is back at 50%, and diggers start 41 new piles a run, shuffling scatterings around. Ignoring thin rubble off the path stops that, at no cost to the road.
4. **Crowding is not what holds diggers back.** Diggers spend 2 to 4% of their time waiting on others, against 55 to 65% looking for rubble. Finding new cave-ins sooner (vision, memory) matters more than any drop or crowding rule.

## Tuning

- **Defaults:** 4 diggers and 4 cave-ins a minute sit inside what the crew can absorb (81% to 86% open). Two fewer diggers barely hurt the road at this rate; more cave-ins do, and by 9 a minute it is open less than half the time.
- **Player settings:** the cave-in rate, diggers, pile limit, "keep off worn paths" and the drop rule are all player settings, since varying them is the experiment.
- **Fixed settings:** radio range, relay hops, trail memory and curiosity are fixed by the mission, because nothing on it communicates.
