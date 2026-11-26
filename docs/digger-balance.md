# Shifting Ground: the experiment and its balance

Shifting Ground is an experiment, not a mission to win. A canyon road links the base to the ore, and the ground keeps caving in across it. The run lasts 12 minutes, until the storm. The report then says how much of the time the short way was open, whether it was still open at the end, what that cost, and what to try next.

Rerun the numbers with `npm run study:diggers` (several minutes). Do it after changing digger stats in `src/sim/roles.ts`, the `DIG` tunables in `src/sim/sim.ts`, or the mission map. For runs longer than the mission, use `studies/horizon.study.ts`: `npx vitest run --config studies/vitest.config.ts studies/horizon.study.ts`, with `K` for how many mission lengths to run and `CFGS` for the crews, as `[diggers, cave-ins a minute, drop rule]` triples.

## Why it is set up this way

The mission teaches stigmergy, so nothing in it is a signal:

- **No radio, no scouts.** The ore and the rock were surveyed before the run, so every agent starts knowing where they are. That is prior knowledge, not a message from another agent. From then on an agent's knowledge changes only by what it sees: a hauler that finds a deposit empty learns that by arriving.
- **Diggers react only to rubble in sight, and to the lie of the land.** Under the default drop rule, **Clear out**, a digger takes rubble only where the hard rock closes in, carries it to the nearest open ground it knows of, and drops it there. It judges "closes in" and "open" from the hard rock within 4 cells, which it knows from the survey. Rubble does not count, so whether a spot is open never changes.
- **Diggers keep off worn paths.** A hauler on its way somewhere wears the ground it walks a little, and the wear fades (half-life about 40 s). With "keep off worn paths" on, diggers will not drop rubble on worn ground. Nobody lays the path to inform anyone: it is a by-product of hauling. A hauler wandering with no route wears nothing, since it follows no way.
- **Each hauler picks a deposit for itself.** With nothing to tell it where the others are going, it picks at random, nearer deposits more likely (`HAUL.pull`). On the way, ore it can see beats the deposit it picked (`HAUL.sight`). See [variation.md](variation.md).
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
| **Defaults (6 diggers, Clear out)** | **100%, 100%** | **94%** | **96%** | **237.3** | **1204** | **1082** | **2%** | **9.5** | **140 / 16** | **63 / 8 / 28 / 2** |
| 0 diggers | 14%, 0% | 42% | 8% | 258.8 | 866 | 0 | — | — | 800 / 80 | — |
| 2 diggers | 56%, 29% | 64% | 34% | 264.9 | 999 | 515 | 1% | 9.6 | 461 / 48 | 48 / 11 / 40 / 1 |
| 4 diggers | 68%, 28% | 84% | 72% | 260.0 | 1116 | 866 | 1% | 9.5 | 248 / 27 | 57 / 9 / 33 / 1 |
| 8 diggers | 100%, 100% | 98% | 95% | 203.9 | 1244 | 1176 | 2% | 9.4 | 92 / 11 | 70 / 6 / 23 / 1 |
| 10 diggers | 100%, 100% | 99% | 100% | 164.4 | 1263 | 1206 | 1% | 9.4 | 72 / 8 | 75 / 5 / 19 / 1 |
| No cave-ins | 100%, 100% | 100% | 100% | 249.0 | 0 | 0 | — | — | 0 / 0 | — |
| 2 cave-ins a minute | 100%, 100% | 100% | 99% | 247.4 | 817 | 748 | 0% | 9.7 | 71 / 8 | 74 / 5 / 20 / 1 |
| 4 cave-ins a minute | 84%, 52% | 80% | 70% | 217.9 | 1472 | 1270 | 3% | 9.4 | 228 / 25 | 57 / 9 / 32 / 2 |
| 6 cave-ins a minute | 24%, 0% | 43% | 16% | 171.9 | 1949 | 1502 | 4% | 9.5 | 470 / 50 | 49 / 10 / 38 / 3 |
| 4 cave-ins a minute, 10 diggers | 100%, 100% | 98% | 97% | 161.8 | 1620 | 1555 | 3% | 9.4 | 106 / 12 | 67 / 6 / 24 / 2 |
| Drop rule Heap | 92%, 85% | 82% | 65% | 218.5 | 869 | 1776 | 67% | 3.7 | 586 / 51 | 46 / 11 / 37 / 6 |
| Drop rule Spread | 65%, 73% | 85% | 73% | 221.0 | 958 | 1753 | 59% | 4.2 | 455 / 43 | 54 / 11 / 32 / 3 |
| Drop rule Carry off | 63%, 29% | 74% | 47% | 208.2 | 938 | 894 | 38% | 5.8 | 512 / 53 | 63 / 6 / 30 / 2 |
| Diggers ignore worn paths | 100%, 100% | 93% | 90% | 235.0 | 1217 | 1086 | 0% | 9.5 | 131 / 15 | 63 / 8 / 28 / 2 |
| Open means at most 2 rock cells around (`openRock: 2`) | 96%, 97% | 96% | 96% | 240.2 | 1237 | 1142 | 2% | 10.4 | 120 / 14 | 58 / 8 / 33 / 2 |
| Open means at most 8 rock cells around (`openRock: 8`) | 98%, 100% | 99% | 99% | 244.3 | 1140 | 1023 | 1% | 8.0 | 265 / 20 | 69 / 7 / 22 / 2 |
| Spoil no higher than any cell (`spoilHeap: 1`) | 100%, 100% | 89% | 81% | 230.7 | 1190 | 1132 | 15% | 9.0 | 226 / 25 | 60 / 8 / 30 / 2 |
| Spoil up to 5 cells' worth (`spoilHeap: 5`) | 100%, 100% | 94% | 91% | 237.0 | 1204 | 1093 | 0% | 9.5 | 113 / 13 | 63 / 8 / 28 / 1 |
| Vision 2 | 100%, 100% | 95% | 88% | 237.6 | 1201 | 1070 | 2% | 9.4 | 140 / 15 | 65 / 7 / 27 / 1 |
| Vision 6 | 100%, 100% | 97% | 96% | 240.7 | 1193 | 1072 | 1% | 10.0 | 124 / 15 | 60 / 8 / 30 / 2 |
| Capacity 2 | 100%, 100% | 81% | 69% | 218.7 | 1079 | 829 | 0% | 9.4 | 244 / 27 | 55 / 4 / 39 / 2 |
| Capacity 8 | 100%, 100% | 96% | 96% | 241.8 | 1260 | 1202 | 2% | 9.6 | 74 / 9 | 72 / 10 / 17 / 1 |
| Speed 3/4 ticks (hauler speed) | 93%, 80% | 96% | 95% | 242.1 | 1243 | 1163 | 2% | 9.4 | 105 / 12 | 69 / 6 / 24 / 1 |
| Speed 6/8 ticks | 69%, 28% | 79% | 63% | 216.6 | 1112 | 871 | 1% | 9.6 | 243 / 27 | 54 / 9 / 35 / 2 |
| Take the nearest cell (`pick: 'near'`) | 100%, 100% | 94% | 96% | 238.4 | 1218 | 1125 | 1% | 9.5 | 101 / 13 | 62 / 8 / 29 / 1 |
| No memory of where it dug (`remember` off) | 100%, 100% | 58% | 26% | 191.8 | 1049 | 535 | 0% | 9.2 | 497 / 52 | 83 / 4 / 13 / 0 |
| Heap, pile limit 20 | 73%, 47% | 82% | 61% | 217.6 | 859 | 1393 | 62% | 3.8 | 535 / 53 | 40 / 8 / 45 / 7 |
| Heap, pile limit 80 | 95%, 100% | 83% | 68% | 218.9 | 892 | 1841 | 68% | 3.6 | 628 / 52 | 51 / 11 / 33 / 5 |
| Spread, take any rubble (`pickDense: 0`) | 98%, 100% | 88% | 76% | 224.8 | 930 | 1923 | 64% | 4.1 | 439 / 43 | 48 / 12 / 37 / 3 |
| Spread, take only thicker rubble (`pickDense: 24`) | 98%, 94% | 89% | 83% | 225.2 | 950 | 1396 | 49% | 4.3 | 466 / 43 | 64 / 9 / 24 / 3 |
| Carry off, up to 60 steps | 55%, 29% | 75% | 53% | 208.4 | 916 | 849 | 39% | 5.8 | 520 / 53 | 58 / 6 / 34 / 2 |

`clearMax` at 30 or 120 steps changes nothing: a Clear-out digger always reaches the open ground it heads for well within 30 steps.

Read differences under about 5 points as noise. One run on one seed varies far more: with 4 diggers the mission's own seed has the road open 28% of the last third, against 72% on average.

## What it shows

1. **Left alone, the canyon closes for good; a big enough crew holds it open indefinitely.** With no diggers the short way is open 8% of the last 4 minutes. Six diggers hold it open 96% of that time. In an earlier 32-minute test (2 cave-ins a minute, before the deposits were enlarged), six Clear-out diggers still held the road about 90% open in the last 4 minutes, while six heaping diggers had fallen to 9%: heaping only slowed the canyon filling.
2. **There is a crew size below which the road fails slowly, and a cave-in rate above which it fails fast.** At 3 cave-ins a minute, 2 diggers keep the road open 34% of the last third and 4 diggers 72%. At 6 cave-ins a minute even 6 diggers fall behind (16%). Ten diggers hold 4 cave-ins a minute.
3. **Keeping the road open and delivering ore are different goals.** Each digger takes a hauler's place, and the long way round still works. No diggers bring home 259 ore, the defaults 237, 4 diggers 260, 10 diggers 164. The colony is not starved by a closed road, only slowed. Stigmergy buys upkeep, not throughput.
4. **Carrying rubble out wins by not moving it twice.** Clear out moves less rubble than Heap (1082 units against 1776) but only 2% of it twice, against 67%, and leaves a quarter as much in the canyon. Heaping is quicker work, but rubble heaped beside the road is still in the canyon.
5. **Memory and load matter most.** A digger that forgets where it dug cannot find its way back from the spoil chambers: the road ends 26% open. Capacity 2 (69%) and slow diggers (63%) hurt; vision and openness thresholds barely matter.
6. **Spoil needs room.** If spoil may pile no higher than any cell, the chambers' open middles fill and the road ends 81% open, with churn up to 15% as overflow lands in tight ground and is moved again.

## The canyon as a stock and flows

The run report treats the fault zone as a stock: rubble lying in it, filled by cave-ins and drained by diggers carrying rubble out. Three cautions came out of building it.

- **Outflow is bounded by the stock.** When the canyon is nearly empty, diggers can only carry out what falls in. A window that includes such a stretch makes even a strong crew look like it is falling behind, so "carried out ÷ fell in" over a fixed window is misleading.
- **Clearing is faster when there is more rubble.** Diggers find it nearer, so their trips are shorter. Outflow depends on the stock and levels off at the crew's limit, instead of being a fixed rate.
- **The fastest minute overstates what a crew can sustain.** Six diggers at 6 cave-ins a minute peaked above the average collapse, yet held the road only 10% of the last third.

So the report measures the crew's **clearing capacity** as the average outflow over minutes when at least 60 units lay in the zone throughout (`faultFlows` in `src/sim/report.ts`), and compares it with the average inflow. `npm run study:flows` (12 seeds each, 12-minute runs):

| Crew, cave-ins | Capacity | Inflow | Capacity ÷ inflow | Road open, last third |
| --- | --- | --- | --- | --- |
| 2 diggers, 3/min | 42/min | 78/min | 0.54 | 54% |
| 4 diggers, 3/min | 79/min | 89/min | 0.90 | 69% |
| **6 diggers, 3/min (defaults)** | **95/min** | **92/min** | **1.04** | **96%** |
| 8 diggers, 3/min | 115/min | 95/min | 1.18 | 100% |
| 6 diggers, 4/min | 107/min | 119/min | 0.91 | 63% |
| 6 diggers, 6/min | 117/min | 154/min | 0.77 | 10% |
| 10 diggers, 4/min | 151/min | 126/min | 1.20 | 90% |

A ratio of 1.0 or more held the road open 90% of the last third or better; around 0.9 held it about two-thirds of the time; well below 1 lost it. Each digger clears about 15 to 20 units a minute. The 2-digger row is noisy at 12 seeds (the main study, at 21 seeds, has it at 34%).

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
