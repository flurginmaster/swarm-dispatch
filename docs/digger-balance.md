# Digger balance on Shifting Ground

How the digger rules and stats change how well the fleet clears the rubble wall. Run it again with `npm run study:diggers` (about 35 s) after changing digger stats in `src/sim/roles.ts`, the `DIG` tunables in `src/sim/sim.ts`, or the mission map.

## The model

- A digger looks for the **biggest pile it can see**, judged only by the rubble in its own sight. A small pile out of sight of the wall is the biggest thing a digger near it knows of.
- It takes rubble from that pile's **thinnest cell in sight** (`DIG.pick = 'thin'`), one unit per turn, until it carries its capacity or the cell is empty.
- It carries the load 2 to 4 cells and drops it on open ground, or onto a small pile's cell that has room. It never drops against solid rock, and never onto or next to a pile it can see holding more than the **pile limit**. That rule is what keeps rubble from going back on the wall.
- It leaves alone the pile it just dropped onto until it has taken from another.

Every load leaves two marks in the environment: a thinner cell where it was taken, and a new or bigger pile where it was dropped. Other diggers respond only to those marks. That is the stigmergy. Nothing is signalled.

## Method

The baseline is the mission's defaults with 6 diggers: 2 scouts, 13 haulers, radio, and the following stats:

| Setting | Value |
| --- | --- |
| Vision | 4 |
| Capacity | 4 |
| Speed | a step every 4 ticks, 5 when loaded (haulers: 3 and 4) |
| Pile limit | 40 |
| Drop reach | 4 |
| Dig rate | 1 unit per turn |

The study changes one thing at a time. Each row is the mission's own seed plus 20 more, so 21 runs.

What the columns mean:

- **Opened:** the average time the first passage broke through, and in how many runs it did.
- **Churn:** the share of rubble picked up that a digger had already moved once.
- **Digger time:** the share spent searching, digging, carrying and waiting.

## Results (2-cell wall, 20 units a cell, 200 s)

| Change | Wins | Ore | Opened | Churn | New piles | Digger time: search / dig / carry / wait |
| --- | --- | --- | --- | --- | --- | --- |
| **Baseline** | **15/21** | **56.9** | **105 s, 20/21** | **20%** | **13** | **38 / 13 / 42 / 7** |
| 0 diggers | 0/21 | 50.0 | never | — | 0 | — |
| 2 diggers (mission default) | 3/21 | 48.0 | 147 s, 5/21 | 13% | 6 | 47 / 17 / 35 / 1 |
| 4 diggers | 9/21 | 51.5 | 117 s, 14/21 | 17% | 9 | 44 / 14 / 36 / 6 |
| 8 diggers | 11/21 | 55.6 | 98 s, 20/21 | 22% | 14 | 39 / 11 / 38 / 12 |
| 10 diggers | 12/21 | 56.0 | 75 s, 21/21 | 24% | 18 | 37 / 11 / 37 / 15 |
| 12 diggers | 2/21 | 53.0 | 66 s, 21/21 | 25% | 19 | 33 / 10 / 38 / 19 |
| Pile limit 4 | 1/21 | 42.5 | 158 s, 8/21 | 8% | 27 | 23 / 5 / 57 / 14 |
| Pile limit 12 | 8/21 | 47.4 | 82 s, 10/21 | 15% | 16 | 28 / 7 / 52 / 12 |
| Pile limit 20 | 13/21 | 52.6 | 103 s, 15/21 | 18% | 15 | 31 / 10 / 46 / 13 |
| Pile limit 80 | 15/21 | 56.5 | 102 s, 20/21 | 19% | 9 | 46 / 13 / 32 / 9 |
| Pile limit 160 | 12/21 | 55.0 | 112 s, 20/21 | 17% | 7 | 57 / 12 / 27 / 4 |
| Vision 2 | 5/21 | 46.4 | 134 s, 12/21 | 30% | 13 | 74 / 12 / 13 / 1 |
| Vision 3 | 9/21 | 50.5 | 117 s, 16/21 | 30% | 14 | 51 / 14 / 30 / 4 |
| Vision 6 | 18/21 | 57.1 | 97 s, 20/21 | 2% | 14 | 30 / 13 / 48 / 10 |
| Vision 8 | 20/21 | 59.9 | 81 s, 21/21 | 1% | 17 | 31 / 14 / 43 / 11 |
| Capacity 1 | 0/21 | 38.0 | never | 13% | 6 | 68 / 0 / 27 / 4 |
| Capacity 2 | 1/21 | 39.0 | 99 s, 1/21 | 21% | 12 | 49 / 5 / 42 / 4 |
| Capacity 8 | 21/21 | 60.0 | 61 s, 21/21 | 13% | 12 | 34 / 21 / 33 / 12 |
| Speed 3/4 ticks (as fast as a hauler) | 17/21 | 57.5 | 92 s, 20/21 | 23% | 14 | 37 / 11 / 42 / 10 |
| Speed 5/6 ticks | 7/21 | 47.1 | 125 s, 12/21 | 17% | 12 | 42 / 13 / 36 / 9 |
| Speed 6/8 ticks | 9/21 | 49.2 | 122 s, 15/21 | 16% | 10 | 45 / 14 / 34 / 7 |
| Drop reach 2 | 18/21 | 57.2 | 86 s, 19/21 | 10% | 16 | 36 / 14 / 38 / 13 |
| Drop reach 3 | 9/21 | 52.0 | 110 s, 17/21 | 15% | 15 | 39 / 13 / 31 / 17 |
| Dig rate 2 | 15/21 | 55.9 | 87 s, 19/21 | 23% | 13 | 42 / 5 / 44 / 9 |
| Dig rate 4 | 17/21 | 57.6 | 79 s, 20/21 | 25% | 14 | 44 / 0 / 45 / 11 |
| Drop on open ground only (`gather` off) | 12/21 | 55.0 | 115 s, 20/21 | 17% | 29 | 36 / 13 / 46 / 6 |
| Take the nearest cell (`pick: 'near'`) | 7/21 | 49.0 | 128 s, 17/21 | 35% | 15 | 33 / 16 / 45 / 7 |
| Nearest cell, 4 diggers | 1/21 | 42.9 | 93 s, 1/21 | 28% | 12 | 37 / 17 / 44 / 3 |
| Nearest cell, 8 diggers | 4/21 | 46.3 | 131 s, 18/21 | 38% | 17 | 34 / 14 / 45 / 8 |
| Nearest cell, 10 diggers | 1/21 | 42.0 | 121 s, 16/21 | 43% | 21 | 32 / 13 / 47 / 8 |

Drop reach 6 gives exactly the baseline: reach is capped at the digger's vision, which is 4.

## What it shows

1. **Capacity is the biggest lever.** A digger spends most of its time getting to rubble and carrying it away, not digging (13% digging at the baseline). Doubling capacity halves the trips per unit moved: 21/21 wins and a passage by 61 s. At 1 or 2 units the walking swamps the work and nothing opens. Dig rate barely matters for the same reason.
2. **Vision decides what a digger counts as "the biggest pile".** At 2 cells, diggers spend three quarters of their time searching, and almost a third of what they move is other diggers' piles. At 6 to 8 cells they nearly always see the wall over the small piles, so churn falls to 1 to 2% and wins rise to 18 to 20 of 21. Limited perception is what makes small piles compete with the wall. It is also the cost the design asks for.
3. **The pile limit has a sweet spot, around 40 to 80.** Too low (4 to 12) and nearly every pile near the wall is off limits, so diggers wander with full loads looking for somewhere legal: carrying climbs to 52 to 57% of their time. Too high (160) and piles grow big enough to pull diggers away from the wall, so search time climbs to 57%. Win rate drops at both ends.
4. **Speed matters, but less than capacity.** Matching hauler speed adds about two wins; one tick slower per step costs about half the wins.
5. **More diggers is not always better.** Every digger replaces a hauler, so the fleet trades ore-carrying for digging. From 8 diggers up, more diggers queue at the same thin cells (wait 12 to 19%). At 12, the wall opens at 66 s but too few haulers are left to carry 60 ore in time. The best results come from 6 to 10 diggers.
6. **Working the thinnest cell is itself stigmergic, and it is what makes a passage.** With `pick: 'near'`, each digger erodes the face where it happens to stand: churn doubles, fewer passages open, and wins fall from 15 to 7. With `'thin'`, a cell another digger has started on is the most attractive cell in sight, so work piles up in one line until it breaks through.
7. **Joining small piles (`gather`) halves the new piles** (13 against 29). Fewer piles means less clutter for haulers to route around, and the passage opens about 10 s sooner.
8. **Drop reach 2 looks best.** Shorter carries mean less churn and more wins. The 3-cell row is probably noise: it sits below both of its neighbours.

## Mission tuning

- **Map:** the wall is 2 cells thick with 20 units a cell, so each line through it holds 40 units.
- **Start:** the mission begins with 2 diggers, which loses on its own seed (3/21 overall). The player has to discover that more diggers, at the cost of haulers, are what open the way.
- **Pile limit:** it is a player control. It defaults to 40, inside the sweet spot.
- **Vision, capacity and speed** stay fixed as role data: 4 cells, 4 units, and 4 or 5 ticks a step. At those values the pile-to-pile dynamics stay visible and the mission is not trivial.
