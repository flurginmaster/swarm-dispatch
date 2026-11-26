# Shifting Ground: the experiment and its balance

Shifting Ground is an experiment, not a mission to win. A canyon road links the base to the ore, and the ground keeps caving in across it. The run lasts 12 minutes, until the storm. The report then says how much of the time the short way was open, whether it was still open at the end, what that cost, and what to try next.

Rerun the numbers with `npm run study:diggers` (several minutes). Do it after changing digger stats in `src/sim/roles.ts`, the `DIG` tunables in `src/sim/sim.ts`, or the mission map. For runs longer than the mission, use `studies/horizon.study.ts`: `npx vitest run --config studies/vitest.config.ts studies/horizon.study.ts`, with `K` for how many mission lengths to run and `CFGS` for the crews, as `[diggers, cave-ins a minute, drop rule]` triples.

## Why it is set up this way

The mission teaches stigmergy, so nothing in it is a signal:

- **No radio, no scouts.** The ore and the rock were surveyed before the run, so every agent starts knowing where they are. That is prior knowledge, not a message from another agent. From then on an agent's knowledge changes only by what it sees: a hauler that finds a deposit empty learns that by arriving.
- **Diggers react only to rubble in sight, and to the lie of the land.** Under the default drop rule, **Clear out**, a digger takes rubble only where the hard rock closes in, carries it to the nearest open ground it knows of, and drops it there. It judges "closes in" and "open" from the hard rock within 4 cells, which it knows from the survey. Rubble does not count, so whether a spot is open never changes.
- **Diggers keep off worn paths.** A hauler on its way somewhere wears the ground it walks a little, and the wear fades (half-life about 40 s). With "keep off worn paths" on, diggers will not drop rubble on worn ground. Nobody lays the path to inform anyone: it is a by-product of hauling. A hauler wandering with no route wears nothing, since it follows no way.
- **Each hauler picks a deposit for itself.** With nothing to tell it where the others are going, it picks at random, nearer deposits more likely (`HAUL.pull`). See [variation.md](variation.md).
- **The fleet shares one map of rock and rubble, updated by what anyone sees.** Haulers plan around rubble they know of and take the long way when the canyon is cut. This is the same simplification as on every other mission.

Where the stigmergy is: a digger works the thinnest cell of a pile, which is where other diggers have already dug; it heads for open ground with the least rubble in sight, so spoil heaps spread out instead of piling on one spot; and the haulers' worn path, made by work, steers where rubble may go. Cave-ins themselves are not anyone's work, so reacting to fresh cave-in rubble alone is not stigmergy.

## The map, and why it changed

The canyon is 7 cells wide and 26 long. Two spoil chambers, 20 by 10 and 20 by 12, open off its middle through 5-cell doorways, one above and one below. Nobody hauls through them.

The first version of the experiment had no spoil chambers, diggers that dropped each load 2 to 4 cells away, and 4-minute runs. Over 4 minutes diggers seemed to help a little, and on the mission's own seed they did worse than no diggers. Run longer, every crew failed: rubble only moved within the canyon, so the canyon filled no matter how many diggers there were (12 diggers left 990 units in the canyon after 16 minutes). Without diggers the short way closed for good by about the 8th minute in every run. See [lessons.md](lessons.md).

Carrying rubble out needed somewhere to put it. On the old map the only open ground was around the base and on the haulers' routes, so spoil ringed the base. The spoil chambers give it a place off every route, a short walk from anywhere in the canyon.

Getting Clear out to work took several fixes, each found by watching where the rubble and the diggers' time went:

| Problem | Fix |
| --- | --- |
| Diggers set off with a part load as soon as one cell was empty | Fill up from rubble in sight before the long trip |
| A drop at the edge of open ground counted as tight, and was picked up again | Drop only onto open ground itself, never beside it |
| Diggers walked "away from the pickup" into dead-end corners | Head for the nearest open ground known from the survey |
| After a drop, diggers had no work site to return to | Remember every spot dug, not only spots walked to |
| The open middles of the chambers filled to the pile limit, and every drop nearby was refused | Spoil on open ground ignores the pile limit, and may pile 3 cells' worth high (`spoilHeap`) |
| Openness was worked out once, counting only rock seen so far, so the chambers' rims counted as open | Count all hard rock, which diggers know from the survey |
| Haulers trapped between cave-ins wandered into a chamber and "wore paths" there that blocked drops | Only haulers on their way somewhere wear a path |

Two fixes apply to every drop rule: a digger with no free step digs itself out through the thinnest rubble beside it (two diggers could stand in a two-cell pocket for the rest of the run), and a load carried twice too long goes down on any free cell beside the digger, a worn path included.

## Method

The defaults are 6 diggers, 12 haulers, 3 cave-ins a minute (40 units each, spread 10 to a cell), the Clear out drop rule and "keep off worn paths" on. Diggers see 4 cells, carry 4 units and step every 4 ticks (5 when loaded). Like every agent, each digger's time per step and load are drawn within ±20% of those figures when it is made (`VARY`). Deposits hold 150 ore each, so ore lasts the whole run.

The study changes one thing at a time. Each row is the mission's own seed plus 20 more: 21 runs, each 12 minutes.

| Column | Meaning |
| --- | --- |
| Open | Average share of the run the short way through the canyon was open: a walk of 60 steps or less from base to the far ore. The long way round is about 98. |
| End | The same, over the last third of the run (4 minutes). This is what the lesson is judged on. |
| Ore | Average ore home in the run. |
| Fell / moved | Rubble units dropped by cave-ins, and picked up by diggers. Cave-ins only land on open ground, so a canyon full of rubble takes fewer. |
| Churn | Share of rubble picked up that a digger had already moved once. |
| Carry | Average straight-line distance from where a load was picked up to where it was dropped, in cells. |
| Canyon: units / cells | Rubble left in the fault zone (the canyon) when the run ends, in units and in cells it blocks. |
| Digger time | Share spent looking for (or walking to) rubble, digging, carrying, and waiting. |

## Results

| Change | Own seed: open, end | Open | End | Ore | Fell | Moved | Churn | Carry | Canyon: units / cells | Digger time: search / dig / carry / wait |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Defaults (6 diggers, Clear out)** | **100%, 100%** | **97%** | **96%** | **240.6** | **1210** | **1122** | **3%** | **9.4** | **115 / 13** | **62 / 8 / 28 / 2** |
| 0 diggers | 47%, 0% | 41% | 4% | 247.1 | 867 | 0 | — | — | 805 / 80 | — |
| 2 diggers | 74%, 29% | 60% | 20% | 254.0 | 1001 | 502 | 0% | 9.8 | 475 / 49 | 48 / 11 / 40 / 2 |
| 4 diggers | 39%, 0% | 84% | 74% | 260.5 | 1125 | 905 | 1% | 9.6 | 221 / 24 | 54 / 9 / 35 / 1 |
| 8 diggers | 100%, 100% | 99% | 99% | 205.4 | 1248 | 1166 | 1% | 9.5 | 94 / 11 | 69 / 6 / 23 / 2 |
| 10 diggers | 100%, 100% | 100% | 100% | 165.0 | 1275 | 1206 | 1% | 9.4 | 84 / 9 | 75 / 5 / 19 / 1 |
| No cave-ins | 100%, 100% | 100% | 100% | 248.9 | 0 | 0 | — | — | 0 / 0 | — |
| 2 cave-ins a minute | 100%, 100% | 99% | 97% | 245.8 | 815 | 758 | 1% | 9.5 | 63 / 8 | 74 / 5 / 19 / 1 |
| 4 cave-ins a minute | 97%, 90% | 84% | 78% | 222.5 | 1509 | 1294 | 3% | 9.5 | 238 / 26 | 56 / 9 / 33 / 2 |
| 6 cave-ins a minute | 23%, 0% | 45% | 18% | 173.0 | 1956 | 1507 | 3% | 9.5 | 465 / 50 | 49 / 10 / 38 / 3 |
| 4 cave-ins a minute, 10 diggers | 100%, 100% | 97% | 96% | 161.0 | 1640 | 1570 | 3% | 9.4 | 113 / 13 | 67 / 7 / 25 / 2 |
| Drop rule Heap | 77%, 59% | 82% | 64% | 218.4 | 870 | 1833 | 67% | 3.6 | 578 / 51 | 45 / 11 / 37 / 7 |
| Drop rule Spread | 92%, 100% | 87% | 81% | 222.9 | 933 | 1730 | 59% | 4.2 | 445 / 42 | 55 / 11 / 31 / 3 |
| Drop rule Carry off | 64%, 29% | 75% | 55% | 207.7 | 909 | 921 | 41% | 5.7 | 492 / 51 | 59 / 6 / 31 / 4 |
| Diggers ignore worn paths | 100%, 100% | 95% | 92% | 238.9 | 1213 | 1085 | 0% | 9.5 | 126 / 15 | 64 / 8 / 27 / 2 |
| Open means at most 2 rock cells around (`openRock: 2`) | 100%, 100% | 97% | 95% | 240.9 | 1229 | 1138 | 2% | 10.4 | 116 / 13 | 58 / 8 / 33 / 2 |
| Open means at most 8 rock cells around (`openRock: 8`) | 100%, 100% | 97% | 97% | 242.6 | 1145 | 1022 | 1% | 8.0 | 286 / 19 | 69 / 7 / 22 / 2 |
| Spoil no higher than any cell (`spoilHeap: 1`) | 93%, 79% | 90% | 75% | 230.5 | 1186 | 1129 | 16% | 9.0 | 227 / 25 | 60 / 8 / 30 / 2 |
| Spoil up to 5 cells' worth (`spoilHeap: 5`) | 100%, 100% | 96% | 94% | 240.8 | 1237 | 1119 | 0% | 9.6 | 118 / 14 | 62 / 8 / 28 / 2 |
| Vision 2 | 100%, 100% | 91% | 83% | 234.2 | 1206 | 1078 | 2% | 9.2 | 146 / 17 | 65 / 7 / 26 / 1 |
| Vision 6 | 100%, 100% | 99% | 99% | 245.0 | 1197 | 1112 | 1% | 10.0 | 93 / 12 | 58 / 8 / 32 / 3 |
| Capacity 2 | 100%, 100% | 88% | 75% | 227.0 | 1101 | 844 | 1% | 9.5 | 252 / 28 | 53 / 4 / 41 / 2 |
| Capacity 8 | 100%, 100% | 100% | 100% | 247.1 | 1242 | 1189 | 2% | 9.6 | 72 / 8 | 72 / 10 / 17 / 1 |
| Speed 3/4 ticks (hauler speed) | 100%, 100% | 99% | 97% | 244.5 | 1229 | 1146 | 1% | 9.6 | 94 / 11 | 69 / 6 / 24 / 1 |
| Speed 6/8 ticks | 98%, 100% | 83% | 73% | 219.0 | 1115 | 879 | 0% | 9.6 | 232 / 27 | 53 / 9 / 35 / 2 |
| Take the nearest cell (`pick: 'near'`) | 100%, 100% | 96% | 97% | 240.5 | 1225 | 1134 | 1% | 9.5 | 101 / 13 | 63 / 8 / 28 / 1 |
| No memory of where it dug (`remember` off) | 21%, 0% | 55% | 16% | 187.2 | 1025 | 522 | 1% | 9.2 | 491 / 52 | 83 / 4 / 12 / 1 |
| Heap, pile limit 20 | 65%, 53% | 82% | 67% | 216.1 | 888 | 1453 | 61% | 3.8 | 532 / 52 | 40 / 9 / 45 / 6 |
| Heap, pile limit 80 | 75%, 29% | 75% | 53% | 209.4 | 870 | 1648 | 67% | 3.6 | 640 / 56 | 54 / 10 / 30 / 6 |
| Spread, take any rubble (`pickDense: 0`) | 98%, 100% | 89% | 82% | 224.8 | 951 | 1914 | 63% | 4.1 | 449 / 43 | 49 / 12 / 36 / 3 |
| Spread, take only thicker rubble (`pickDense: 24`) | 75%, 100% | 85% | 77% | 219.6 | 950 | 1329 | 50% | 4.3 | 490 / 48 | 66 / 9 / 23 / 3 |
| Carry off, up to 60 steps | 94%, 100% | 72% | 52% | 205.0 | 893 | 792 | 37% | 5.6 | 509 / 53 | 56 / 5 / 32 / 7 |

`clearMax` at 30 or 120 steps changes nothing: a Clear-out digger always reaches the open ground it heads for well within 30 steps.

Read differences under about 5 points as noise. One run on one seed varies far more: with 4 diggers the mission's own seed ends with the road shut, against 74% open at the end on average.

## What it shows

1. **Left alone, the canyon closes for good; a big enough crew holds it open indefinitely.** With no diggers the short way is open 4% of the last 4 minutes. Six diggers hold it open 96% of that time. In an earlier 32-minute test (2 cave-ins a minute, before the deposits were enlarged), six Clear-out diggers still held the road about 90% open in the last 4 minutes, while six heaping diggers had fallen to 9%: heaping only slowed the canyon filling.
2. **There is a crew size below which the road fails slowly, and a cave-in rate above which it fails fast.** At 3 cave-ins a minute, 2 diggers keep the road open 20% of the last third and 4 diggers 74%. At 6 cave-ins a minute even 6 diggers fall behind (18%). Ten diggers hold 4 cave-ins a minute.
3. **Keeping the road open and delivering ore are different goals.** Each digger takes a hauler's place, and the long way round still works. No diggers bring home 247 ore, the defaults 241, 4 diggers 261, 10 diggers 165. The colony is not starved by a closed road, only slowed. Stigmergy buys upkeep, not throughput.
4. **Carrying rubble out wins by not moving it twice.** Clear out moves less rubble than Heap (1122 units against 1833) but only 3% of it twice, against 67%, and leaves a seventh as much in the canyon. Heaping is quicker work, but rubble heaped beside the road is still in the canyon.
5. **Memory and load matter most.** A digger that forgets where it dug cannot find its way back from the spoil chambers: the road ends 16% open. Capacity 2 (75%) and slow diggers (73%) hurt; vision and openness thresholds barely matter.
6. **Spoil needs room.** If spoil may pile no higher than any cell, the chambers' open middles fill and the road ends 75% open, with churn up to 16% as overflow lands in tight ground and is moved again.

## Back and forth between two piles

A digger takes from the biggest pile it sees and, under Heap, drops on the biggest pile it may join. Once it only remembered the pile it had just dropped on, so after one drop elsewhere the pile it had built became the biggest target again: it carried A to B, then B back to A. Now it drops nothing on the piles of its last 4 pickups, or within a cell of those spots (`DIG.recall`). Under Clear out the problem cannot arise, since rubble on open ground is never picked up. A test checks that fewer than 3% of trips go back, under every drop rule.

The older drop rules are held to the 4-minute, 4-digger runs they were tuned for in that test. In 12-minute runs with 6 diggers, Carry off now and then leaves a digger stood beside a wall for a minute; Clear out never does.

## The older drop rules

They remain player settings, as a comparison:

- **Heap (`'heap'`).** Drop 2 to 4 cells away, onto the biggest pile the pile limit allows.
- **Spread (`'spread'`).** Drop 2 to 4 cells away where the least rubble lies within 2 cells. Only take rubble where at least `pickDense` units lie within 2 cells, or from a worn path.
- **Carry off (`'carry'`).** Walk away from the pickup until fewer than `dropDense` units lie within 2 cells, then drop. Only take rubble where at least `carryPick` units lie, or from a worn path. Drop anyway after `carryMax` steps.

All three keep rubble in or near the canyon, so in a long run they slow the canyon filling but do not stop it. The pile limit only applies to them.

## Tuning

- **Defaults:** 6 diggers and 3 cave-ins a minute sit inside what the crew can hold for the whole run, with a clear failure below: no diggers, or 2, lose the road for good.
- **Player settings:** the cave-in rate, diggers, pile limit, "keep off worn paths" and the drop rule are all player settings, since varying them is the experiment.
- **Fixed settings:** radio range, relay hops, trail memory and curiosity are fixed by the mission, because nothing on it communicates.
