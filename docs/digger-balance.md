# Shifting Ground: the experiment and its balance

Shifting Ground is an experiment, not a mission to win. A canyon road links the base to the ore, and the ground keeps caving in across it. The run lasts until the storm. The report then says how much of the time the short way was open, what that cost, and what to try next.

Rerun the numbers with `npm run study:diggers` (a few minutes). Do it after changing digger stats in `src/sim/roles.ts`, the `DIG` tunables in `src/sim/sim.ts`, or the mission map.

## Why it is set up this way

The mission teaches stigmergy, so nothing in it is a signal:

- **No radio, no scouts.** The ore was surveyed before the run, so every agent starts knowing where it is. That is prior knowledge, not a message from another agent. From then on an agent's knowledge changes only by what it sees: a hauler that finds a deposit empty learns that by arriving.
- **Diggers react only to rubble in sight.** They work the biggest pile they can see and take from its thinnest cell. They drop each load a few cells away, never onto or next to a pile bigger than the pile limit.
- **Diggers keep off worn paths.** Every hauler that walks a cell wears it a little, and the wear fades (half-life about 40 s). With "keep off worn paths" on, diggers will not drop rubble on worn ground. Nobody lays the path to inform anyone: it is a by-product of hauling.
- **The fleet shares one map of rock and rubble, updated by what anyone sees.** Haulers plan around rubble they know of and take the long way when the canyon is cut. This is the same simplification as on every other mission.

Stigmergy is slow and wasteful as a strategy. The experiment shows where it does work: in upkeep, where the environment is always the up-to-date to-do list. Rubble that falls is a job, rubble that has been moved is a smaller job, and the haulers' path marks where not to put it.

## Method

The defaults are 4 diggers, 14 haulers, 4 cave-ins a minute (40 units each, spread 10 to a cell) and a pile limit of 40. Diggers see 4 cells, carry 4 units and step every 4 ticks (5 when loaded).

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
| **Defaults (4 diggers)** | **91%** | **82.1** | **445** | **342** | **49%** | **0** | **8** | **3.5** | **385 / 40** | **59 / 10 / 27 / 5** |
| 0 diggers | 73% | 93.2 | 445 | 0 | — | 0 | 0 | — | 420 / 42 | — |
| 2 diggers | 76% | 85.6 | 457 | 174 | 36% | 0 | 5 | 3.3 | 411 / 44 | 61 / 10 / 27 / 2 |
| 3 diggers | 79% | 82.0 | 452 | 220 | 40% | 0 | 6 | 3.5 | 407 / 43 | 56 / 9 / 31 / 3 |
| 5 diggers | 83% | 73.6 | 448 | 432 | 54% | 0 | 9 | 3.4 | 387 / 40 | 57 / 10 / 28 / 5 |
| 6 diggers | 88% | 69.6 | 452 | 489 | 56% | 0 | 10 | 3.4 | 381 / 40 | 58 / 9 / 27 / 6 |
| 8 diggers | 92% | 59.2 | 443 | 653 | 63% | 0 | 13 | 3.4 | 377 / 38 | 57 / 9 / 27 / 7 |
| No cave-ins | 100% | 88.8 | 0 | 0 | — | 0 | 0 | — | 0 / 0 | 100 / 0 / 0 / 0 |
| 2 cave-ins a minute | 96% | 85.7 | 245 | 309 | 62% | 0 | 7 | 3.4 | 213 / 24 | 68 / 9 / 20 / 3 |
| 9 cave-ins a minute | 46% | 62.9 | 807 | 324 | 35% | 0 | 9 | 3.6 | 701 / 71 | 48 / 9 / 38 / 4 |
| 12 cave-ins a minute | 28% | 56.3 | 959 | 331 | 37% | 0 | 8 | 3.6 | 827 / 84 | 43 / 10 / 42 / 5 |
| Diggers ignore worn paths | 80% | 77.6 | 428 | 314 | 47% | 46 | 7 | 3.4 | 374 / 45 | 60 / 9 / 27 / 4 |
| Pile limit 8 | 83% | 79.3 | 438 | 276 | 48% | 0 | 21 | 3.8 | 353 / 40 | 45 / 8 / 44 / 3 |
| Pile limit 20 | 80% | 78.0 | 432 | 283 | 44% | 0 | 10 | 3.5 | 368 / 40 | 47 / 8 / 40 / 5 |
| Pile limit 80 | 79% | 76.6 | 447 | 292 | 48% | 0 | 7 | 3.5 | 408 / 42 | 67 / 9 / 21 / 4 |
| Pile limit 160 | 75% | 76.0 | 461 | 231 | 43% | 0 | 6 | 3.5 | 435 / 45 | 74 / 7 / 17 / 2 |
| Vision 2 | 73% | 74.5 | 455 | 262 | 38% | 0 | 8 | 2.9 | 411 / 45 | 78 / 8 / 14 / 1 |
| Vision 6 | 85% | 78.5 | 459 | 320 | 40% | 0 | 8 | 3.7 | 398 / 41 | 55 / 9 / 31 / 5 |
| Vision 8 | 97% | 84.5 | 432 | 303 | 35% | 0 | 9 | 3.7 | 378 / 39 | 56 / 9 / 29 / 6 |
| Capacity 2 | 83% | 77.6 | 426 | 208 | 41% | 0 | 8 | 3.6 | 380 / 44 | 60 / 4 / 32 / 4 |
| Capacity 8 | 84% | 80.0 | 460 | 400 | 50% | 0 | 7 | 3.4 | 393 / 38 | 58 / 13 / 25 / 4 |
| Speed 3/4 ticks (hauler speed) | 90% | 81.7 | 446 | 410 | 53% | 0 | 9 | 3.5 | 382 / 39 | 55 / 9 / 31 / 5 |
| Speed 6/8 ticks | 83% | 79.3 | 434 | 212 | 40% | 0 | 5 | 3.5 | 386 / 42 | 56 / 9 / 30 / 5 |
| Drop reach 2 | 82% | 77.9 | 436 | 394 | 52% | 0 | 13 | 2.9 | 383 / 41 | 63 / 11 / 23 / 3 |
| Take the nearest cell (`pick: 'near'`) | 84% | 78.8 | 437 | 436 | 53% | 0 | 10 | 3.6 | 361 / 45 | 52 / 13 / 32 / 3 |
| No memory of where rubble was (`remember` off) | 89% | 82.1 | 434 | 303 | 50% | 0 | 7 | 3.5 | 388 / 40 | 64 / 9 / 24 / 3 |
| Drop on open ground only (`gather` off) | 85% | 78.8 | 444 | 413 | 48% | 0 | 19 | 3.6 | 368 / 40 | 54 / 12 / 29 / 5 |
| Spread, take any rubble (drop rule Spread, `pickDense: 0`) | 85% | 79.2 | 460 | 394 | 49% | 0 | 36 | 4.0 | 371 / 40 | 55 / 11 / 31 / 3 |
| Spread, take only thick rubble (`pickDense: 12`) | 85% | 79.2 | 451 | 343 | 39% | 0 | 19 | 4.1 | 356 / 38 | 64 / 10 / 24 / 2 |
| Spread, take only thicker rubble (`pickDense: 24`) | 86% | 79.9 | 460 | 291 | 31% | 0 | 14 | 4.0 | 373 / 39 | 70 / 9 / 19 / 2 |
| Drop rule Carry off | 76% | 75.4 | 456 | 192 | 19% | 0 | 14 | 5.6 | 362 / 41 | 63 / 6 / 27 / 4 |
| Carry off, up to 60 steps | 75% | 75.4 | 463 | 184 | 18% | 0 | 14 | 5.7 | 374 / 42 | 60 / 6 / 30 / 4 |

The defaults row comes out a few points above several one-change rows that should make little difference, such as pile limit 80 against 40. Read differences under about 5 points as noise. One run on one seed varies far more: the mission's own seed gives 10% open with no diggers, against 73% on average.

## What it shows

1. **There is a collapse rate the crew can absorb, and past it the road fails quickly.** Four diggers keep the short way open about 90% of the time at up to 4 cave-ins a minute. At 9 a minute it is open less than half the time, and at 12 barely a quarter. The diggers do not move more rubble at higher rates (about 330 units either way); they just fall behind. That is the balance point between collapse and repair.
2. **Keeping the road open and delivering ore are different goals.** Each digger takes a hauler's place. Going from 0 to 4 diggers raises the road from 73% to 91% open, but ore falls from 93 to 82, and with 8 diggers to 59. Each hauler delivers more, because the road is open more often, but there are fewer of them. Stigmergy buys upkeep, not throughput.
3. **The worn path is a second stigmergic loop, and it matters.** When diggers ignore it, about 46 loads a run land on the haulers' path, and the road is open 11 points less. When they keep off it, none do. The haulers never mean to mark the road: walking it does, and the diggers respond.
4. **Vision is still the strongest digger stat.** At 8 cells diggers see more rubble and the road is open 97% of the time; at 2 cells they spend 78% of their time searching. Capacity and speed matter less than on the old wall map, because cave-ins are scattered small jobs, not one big one.
5. **Churn is high and mostly harmless.** About half of all rubble picked up had already been moved once, as diggers shuffle small piles around the canyon. More diggers means more churn: 63% with 8. That is the cost of having no plan for where rubble should end up.
6. **A low pile limit makes many small piles; a high one makes diggers idle.** At 8, diggers start 21 new piles and spend 44% of their time carrying, hunting for somewhere legal to drop. At 160, piles stay big and few and diggers spend three quarters of their time searching. The limit shapes what the canyon looks like more than whether the road stays open.

## Where to drop: heap, spread or carry away

Watching a run, diggers seem to build a new heap two cells from the one they took it from. Three drop rules were tried against that, all still stigmergic (a digger reacts only to rubble it sees, its own memory and the haulers' worn path). They are the player's **Drop rule** setting (`Config.drop`), with thresholds in `DIG` in `src/sim/sim.ts`.

- **Heap (`'heap'`, the default).** Drop 2 to 4 cells away, onto the biggest pile the pile limit allows.
- **Spread (`'spread'`).** Drop 2 to 4 cells away where the least rubble lies within 2 cells, so loads thin out. Only take rubble where at least `pickDense` units lie within 2 cells, or from a worn path. Thin scatterings are left alone, so nobody carries them back.
- **Carry off (`'carry'`).** A density rule: walk away from the pickup, by walking distance and toward the side with less rubble, until fewer than `dropDense` units lie within 2 cells. Drop there, then go back to the last work site. Only take rubble where at least `carryPick` units lie, or from a worn path. Drop anyway after `carryMax` steps.

A fourth rule, carrying loads to open ground (few rock or rubble cells around), did no better than Carry off and was removed. So was a crowding rule (a pile looks smaller for every other digger already at it). It made no measurable difference, and it would be the one rule where a digger reacts to other agents instead of to the work.

Differences of a few points need more runs than the main table, so these rows are the mission's own seed plus 60 more (61 runs each):

| Drop rule | Open | Ore | Moved | Churn | Piles | Carry | Canyon: units / cells | Digger time: search / dig / carry / wait |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Heap (default)** | **90%** | **81.4** | **327** | **49%** | **8** | **3.5** | **397 / 41** | **59 / 10 / 27 / 4** |
| Heap, `gather` off | 88% | 80.0 | 408 | 49% | 18 | 3.6 | 374 / 40 | 55 / 12 / 29 / 5 |
| Spread, `pickDense` 12 | 87% | 79.8 | 351 | 40% | 19 | 4.1 | 361 / 39 | 62 / 11 / 25 / 2 |
| Carry off | 83% | 78.6 | 201 | 19% | 15 | 5.6 | 367 / 41 | 64 / 6 / 27 / 3 |
| Carry off, up to 60 steps | 82% | 78.2 | 181 | 18% | 14 | 5.5 | 374 / 42 | 62 / 5 / 29 / 4 |

What this shows:

1. **The rules change where the rubble goes, not how often the road is open.** Spreading leaves about 10% less rubble in the canyon and cuts churn from 49% to 40%. Carrying off cuts churn to 19% and carries loads 60% farther. Yet the road is open slightly less under both, and the canyon ends with about 40 blocked cells under every rule. Heaping packs the same rubble into fewer, bigger piles. With "keep off worn paths" on, those piles sit beside the road, not on it.
2. **Carrying far is paid for in rubble not moved.** Carry off moves about 40% less rubble than heaping, because each load takes a long walk. Rubble that would close the road waits longer for a digger. Raising the carry limit to 60 steps changes nothing: the ground thins out within 5 to 6 cells, long before the canyon ends.
3. **Moving rubble back is real but cheap to stop.** With spreading and no pickup threshold (`pickDense` 0) churn is back at 49%, and diggers start 36 new piles a run, shuffling scatterings around. Ignoring thin rubble off the path stops that, at no cost to the road.
4. **Crowding is not what holds diggers back.** Diggers spend 2 to 5% of their time waiting on others, against about 60% looking for rubble. Finding new cave-ins sooner (vision, memory) matters more than any drop or crowding rule.

## Tuning

- **Defaults:** 4 diggers and 4 cave-ins a minute sit just inside what the crew can absorb (91% open). One more cave-in a minute, or two fewer diggers, shows the road starting to fail.
- **Player settings:** the cave-in rate, diggers, pile limit, "keep off worn paths" and the drop rule are all player settings, since varying them is the experiment.
- **Fixed settings:** radio range, relay hops, trail memory and curiosity are fixed by the mission, because nothing on it communicates.
