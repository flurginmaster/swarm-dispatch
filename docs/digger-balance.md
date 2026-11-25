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
| **Defaults (4 diggers)** | **96%** | **84.2** | **445** | **378** | **47%** | **0** | **9** | **3.7** | **374 / 39** | **54 / 11 / 31 / 4** |
| 0 diggers | 73% | 93.2 | 445 | 0 | — | 0 | 0 | — | 420 / 42 | — |
| 2 diggers | 78% | 86.5 | 442 | 189 | 37% | 0 | 6 | 3.8 | 398 / 42 | 51 / 11 / 36 / 3 |
| 3 diggers | 81% | 82.9 | 453 | 259 | 39% | 0 | 8 | 3.7 | 390 / 41 | 57 / 10 / 30 / 2 |
| 5 diggers | 90% | 76.6 | 454 | 484 | 53% | 0 | 11 | 3.6 | 382 / 38 | 54 / 11 / 30 / 5 |
| 6 diggers | 91% | 69.8 | 442 | 510 | 56% | 0 | 11 | 3.6 | 374 / 39 | 57 / 10 / 27 / 6 |
| 8 diggers | 92% | 60.4 | 447 | 685 | 62% | 0 | 14 | 3.6 | 362 / 36 | 56 / 10 / 26 / 8 |
| No cave-ins | 100% | 88.8 | 0 | 0 | — | 0 | 0 | — | 0 / 0 | — |
| 2 cave-ins a minute | 100% | 86.8 | 248 | 303 | 58% | 0 | 10 | 3.7 | 208 / 22 | 69 / 9 / 20 / 2 |
| 9 cave-ins a minute | 45% | 62.4 | 815 | 291 | 33% | 0 | 9 | 3.7 | 707 / 73 | 51 / 9 / 39 / 2 |
| 12 cave-ins a minute | 29% | 57.7 | 963 | 313 | 29% | 0 | 10 | 3.9 | 824 / 83 | 48 / 9 / 40 / 2 |
| Diggers ignore worn paths | 91% | 81.4 | 418 | 345 | 51% | 59 | 9 | 3.4 | 369 / 44 | 58 / 10 / 27 / 5 |
| Pile limit 8 | 84% | 78.2 | 446 | 274 | 47% | 0 | 23 | 4.2 | 354 / 40 | 45 / 8 / 44 / 2 |
| Pile limit 20 | 88% | 80.1 | 443 | 322 | 45% | 0 | 12 | 3.7 | 371 / 40 | 48 / 9 / 39 / 4 |
| Pile limit 80 | 89% | 81.6 | 450 | 344 | 48% | 0 | 9 | 3.6 | 397 / 40 | 61 / 10 / 25 / 3 |
| Pile limit 160 | 85% | 80.2 | 451 | 297 | 43% | 0 | 9 | 3.6 | 413 / 41 | 67 / 9 / 21 / 3 |
| Vision 2 | 76% | 74.8 | 453 | 348 | 44% | 0 | 12 | 3.1 | 382 / 41 | 69 / 10 / 20 / 1 |
| Vision 6 | 87% | 79.9 | 441 | 322 | 43% | 0 | 10 | 3.8 | 375 / 39 | 56 / 9 / 30 / 5 |
| Vision 8 | 91% | 81.7 | 448 | 291 | 35% | 0 | 9 | 4.0 | 377 / 40 | 55 / 8 / 31 / 6 |
| Capacity 2 | 81% | 78.4 | 442 | 254 | 40% | 0 | 9 | 3.7 | 387 / 44 | 59 / 5 / 32 / 4 |
| Capacity 8 | 90% | 82.3 | 462 | 439 | 47% | 0 | 9 | 3.7 | 383 / 37 | 56 / 15 / 26 / 4 |
| Speed 3/4 ticks (hauler speed) | 93% | 82.6 | 443 | 474 | 53% | 0 | 12 | 3.7 | 368 / 37 | 56 / 10 / 30 / 3 |
| Speed 6/8 ticks | 88% | 81.5 | 449 | 232 | 36% | 0 | 7 | 3.7 | 393 / 41 | 59 / 10 / 27 / 3 |
| Drop reach 2 | 87% | 81.0 | 449 | 392 | 46% | 0 | 11 | 3.1 | 384 / 39 | 54 / 12 / 31 / 3 |
| Take the nearest cell (`pick: 'near'`) | 80% | 78.5 | 438 | 457 | 56% | 0 | 12 | 3.7 | 353 / 44 | 50 / 14 / 34 / 2 |
| No memory of where rubble was (`remember` off) | 88% | 81.1 | 448 | 303 | 43% | 0 | 8 | 3.8 | 388 / 40 | 60 / 9 / 29 / 3 |
| Remember only the current pickup (`recall: 1`) | 91% | 82.2 | 445 | 341 | 49% | 0 | 9 | 3.5 | 385 / 40 | 59 / 10 / 27 / 5 |
| Remember 8 pickups (`recall: 8`) | 90% | 82.0 | 443 | 374 | 48% | 0 | 11 | 3.7 | 373 / 37 | 53 / 11 / 32 / 3 |
| Drop on open ground only (`gather` off) | 84% | 78.6 | 450 | 416 | 50% | 0 | 22 | 3.7 | 370 / 40 | 52 / 12 / 32 / 3 |
| Spread, take any rubble (drop rule Spread, `pickDense: 0`) | 89% | 80.4 | 446 | 398 | 49% | 0 | 41 | 4.0 | 354 / 38 | 54 / 11 / 31 / 3 |
| Spread, take only thick rubble (`pickDense: 12`) | 84% | 78.6 | 441 | 325 | 37% | 0 | 21 | 4.2 | 343 / 38 | 64 / 10 / 25 / 2 |
| Spread, take only thicker rubble (`pickDense: 24`) | 90% | 81.7 | 442 | 280 | 29% | 0 | 15 | 4.2 | 354 / 38 | 69 / 8 / 21 / 2 |
| Drop rule Carry off | 80% | 77.2 | 455 | 176 | 14% | 0 | 14 | 6.3 | 361 / 40 | 63 / 5 / 29 / 2 |
| Carry off, up to 60 steps | 76% | 75.2 | 463 | 167 | 16% | 0 | 14 | 6.1 | 371 / 41 | 62 / 5 / 29 / 3 |

The defaults row comes out a few points above several one-change rows that should make little difference, such as pile limit 80 against 40: over 61 runs the defaults give 91% open, not 96%. Read differences under about 5 points as noise. One run on one seed varies far more: the mission's own seed gives 10% open with no diggers, against 73% on average.

## What it shows

1. **There is a collapse rate the crew can absorb, and past it the road fails quickly.** Four diggers keep the short way open about 90% of the time at up to 4 cave-ins a minute. At 9 a minute it is open less than half the time, and at 12 barely a quarter. The diggers do not move more rubble at higher rates (about 300 units, against 380 at 4 a minute); they just fall behind. That is the balance point between collapse and repair.
2. **Keeping the road open and delivering ore are different goals.** Each digger takes a hauler's place. Going from 0 to 4 diggers raises the road from 73% to 91% open, but ore falls from 93 to 82, and with 8 diggers to 60. Each hauler delivers more, because the road is open more often, but there are fewer of them. Stigmergy buys upkeep, not throughput.
3. **The worn path is a second stigmergic loop, and it matters.** When diggers ignore it, about 60 loads a run land on the haulers' path, and the canyon ends with more blocked cells (44 against 39). When they keep off it, none do. The effect on how often the road is open is now within noise: the haulers walk round a load dropped on the path. The haulers never mean to mark the road: walking it does, and the diggers respond.
4. **Too little vision is the worst digger handicap.** At 2 cells the road is open 76% of the time and diggers spend 69% of their time searching. Past the default 4 cells, more vision adds little. Capacity and speed matter less than on the old wall map, because cave-ins are scattered small jobs, not one big one.
5. **Churn is high and mostly harmless.** About half of all rubble picked up had already been moved once, as diggers shuffle small piles around the canyon. More diggers means more churn: 62% with 8. Churn counts rubble any digger had moved before; one digger carrying its own load straight back is a different thing, and is ruled out (see below). That is the cost of having no plan for where rubble should end up.
6. **A low pile limit makes many small piles; a high one makes diggers idle.** At 8, diggers start 23 new piles and spend 44% of their time carrying, hunting for somewhere legal to drop. At 160, piles stay big and few and diggers spend two thirds of their time searching. The limit shapes what the canyon looks like more than whether the road stays open.

## Back and forth between two piles

A digger takes from the biggest pile it sees and, under Heap, drops on the biggest pile it may join. Once it only remembered the pile it had just dropped on, so after one drop elsewhere the pile it had built became the biggest target again: it carried A to B, then B back to A. About 11% of heap trips (4% under Spread) carried a load back toward where the same digger had just brought it from, and players saw diggers shuttle between two piles every run.

Two fixes were tried, both a digger's own memory and nothing else:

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
| **Heap (default)** | **91%** | **82.1** | **371** | **48%** | **9** | **3.7** | **394 / 40** | **55 / 11 / 30 / 4** |
| Heap, `gather` off | 89% | 80.5 | 407 | 49% | 23 | 3.7 | 369 / 40 | 54 / 12 / 31 / 4 |
| Spread, `pickDense` 12 | 87% | 79.9 | 321 | 38% | 20 | 4.2 | 354 / 39 | 65 / 10 / 24 / 2 |
| Carry off | 86% | 79.8 | 177 | 16% | 14 | 6.0 | 360 / 41 | 65 / 5 / 26 / 3 |
| Carry off, up to 60 steps | 83% | 78.8 | 167 | 17% | 14 | 6.0 | 367 / 41 | 64 / 5 / 27 / 4 |

What this shows:

1. **The rules change where the rubble goes, not how often the road is open.** Spreading leaves about 10% less rubble in the canyon and cuts churn from 48% to 38%. Carrying off cuts churn to 16% and carries loads 60% farther. Yet the road is open slightly less under both, and the canyon ends with about 40 blocked cells under every rule. Heaping packs the same rubble into fewer, bigger piles. With "keep off worn paths" on, those piles sit beside the road, not on it.
2. **Carrying far is paid for in rubble not moved.** Carry off moves about half as much rubble as heaping, because each load takes a long walk. Rubble that would close the road waits longer for a digger. Raising the carry limit to 60 steps changes nothing: the ground thins out within 5 to 6 cells, long before the canyon ends.
3. **Moving rubble back is real but cheap to stop.** With spreading and no pickup threshold (`pickDense` 0) churn is back at 50%, and diggers start 39 new piles a run, shuffling scatterings around. Ignoring thin rubble off the path stops that, at no cost to the road.
4. **Crowding is not what holds diggers back.** Diggers spend 2 to 5% of their time waiting on others, against about 60% looking for rubble. Finding new cave-ins sooner (vision, memory) matters more than any drop or crowding rule.

## Tuning

- **Defaults:** 4 diggers and 4 cave-ins a minute sit just inside what the crew can absorb (91% open). One more cave-in a minute, or two fewer diggers, shows the road starting to fail.
- **Player settings:** the cave-in rate, diggers, pile limit, "keep off worn paths" and the drop rule are all player settings, since varying them is the experiment.
- **Fixed settings:** radio range, relay hops, trail memory and curiosity are fixed by the mission, because nothing on it communicates.
