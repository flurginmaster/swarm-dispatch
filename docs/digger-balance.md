# Shifting Ground: the experiment and its balance

Shifting Ground is an experiment, not a mission to win. A canyon road links the base to the ore, and the ground keeps caving in across it. The run lasts 12 minutes, until the storm. The report then says how much of the time the short way was open, whether it was still open at the end, what that cost, and what to try next.

Rerun the numbers with `npm run study:diggers` (several minutes). Do it after changing digger stats in `src/sim/roles.ts`, the `DIG` tunables in `src/sim/sim.ts`, or the mission map. For runs longer than the mission, use `studies/horizon.study.ts`: `npx vitest run --config studies/vitest.config.ts studies/horizon.study.ts`, with `K` for how many mission lengths to run and `CFGS` for the crews, as `[diggers, cave-ins a minute, drop rule]` triples.

## Why it is set up this way

The mission teaches stigmergy, so nothing in it is a signal:

- **No radio, no scouts.** The ore and the rock were surveyed before the run, so every agent starts knowing where they are. That is prior knowledge, not a message from another agent. From then on an agent's knowledge changes only by what it sees: a hauler that finds a deposit empty learns that by arriving.
- **Diggers react only to rubble in sight, and to the lie of the land.** Under the default drop rule, **Clear out**, a digger takes rubble only where the hard rock closes in, carries it to the nearest open ground it knows of, and drops it there. It judges "closes in" and "open" from the hard rock within 4 cells, which it knows from the survey. Rubble does not count, so whether a spot is open never changes.
- **Diggers keep off worn paths.** A hauler on its way somewhere wears the ground it walks a little, and the wear fades (half-life about 40 s). With "keep off worn paths" on, diggers will not drop rubble on worn ground. Nobody lays the path to inform anyone: it is a by-product of hauling. A hauler wandering with no route wears nothing, since it follows no way.
- **Each hauler picks a deposit for itself.** With nothing to tell it where the others are going, it picks at random, nearer deposits more likely (`HAUL.pull`). On the way, ore it can see beats the deposit it picked (`HAUL.sight`). See [variation.md](variation.md).
- **Each agent plans on its own map.** It starts with the hard rock from the survey and adds the rubble it sees itself, never what another agent has seen. A digger drops rubble only on ground it has seen itself. A hauler takes the long way only after walking into the canyon and finding it blocked, and keeps doing so until it sees the rubble gone. Until this change the fleet shared one map, as every mission then did, so the first agent to see a cave-in rerouted every hauler at once: a message nobody sent. On 11 runs (the mission's seed and 10 more) haulers took the long way 144 times on the shared map, all while the canyon was really cut; on their own maps they took it 651 times, each after seeing the rubble themselves, but only 68 of those while the canyon was really cut. The rest were on maps still showing rubble that diggers had since cleared. Road upkeep hardly changed; ore home fell about 8% at the defaults (238 to 220).
- **Agents come to doubt rubble they have not seen for a while.** Rubble comes and goes, so an agent that has not seen a blocked cell for 90 s treats it as open again (`KNOW` in `src/sim/sim.ts`; see [world-models.md](world-models.md)). This is the agent's own judgment, not news: nothing is sent, and the mission stays free of signals. A hauler that took the long way round therefore comes back to look at the canyon now and then, instead of going the long way for the rest of the run. That won back what the own maps cost at the defaults (220 to 231 ore), and with 4 diggers (236 to 247). With no diggers, where the road really stays shut, the checks are wasted walks: 255 to 230.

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
| **Defaults (6 diggers, Clear out)** | **100%, 100%** | **95%** | **97%** | **230.6** | **1221** | **1107** | **2%** | **9.5** | **135 / 15** | **62 / 8 / 28 / 2** |
| 0 diggers | 47%, 0% | 42% | 4% | 230.3 | 845 | 0 | — | — | 792 / 79 | — |
| 2 diggers | 43%, 0% | 59% | 15% | 229.7 | 981 | 481 | 0% | 9.6 | 473 / 49 | 52 / 10 / 37 / 1 |
| 4 diggers | 43%, 0% | 83% | 67% | 247.0 | 1123 | 913 | 2% | 9.6 | 220 / 24 | 53 / 9 / 36 / 2 |
| 8 diggers | 100%, 100% | 97% | 98% | 195.9 | 1239 | 1176 | 2% | 9.4 | 90 / 11 | 69 / 6 / 23 / 1 |
| 10 diggers | 100%, 100% | 98% | 100% | 161.0 | 1289 | 1239 | 2% | 9.4 | 73 / 9 | 74 / 5 / 20 / 1 |
| No cave-ins | 100%, 100% | 100% | 100% | 250.0 | 0 | 0 | — | — | 0 / 0 | — |
| 2 cave-ins a minute | 100%, 100% | 99% | 98% | 243.1 | 831 | 768 | 1% | 9.5 | 69 / 8 | 74 / 5 / 20 / 1 |
| 4 cave-ins a minute | 100%, 100% | 83% | 77% | 209.8 | 1473 | 1267 | 3% | 9.4 | 243 / 27 | 57 / 9 / 32 / 2 |
| 6 cave-ins a minute | 36%, 0% | 51% | 25% | 156.9 | 1928 | 1483 | 4% | 9.4 | 475 / 50 | 50 / 10 / 38 / 2 |
| 4 cave-ins a minute, 10 diggers | 100%, 100% | 98% | 99% | 155.3 | 1615 | 1565 | 3% | 9.3 | 99 / 12 | 67 / 7 / 25 / 2 |
| Drop rule Heap | 95%, 84% | 81% | 71% | 201.0 | 903 | 1926 | 68% | 3.6 | 579 / 50 | 44 / 12 / 37 / 6 |
| Drop rule Spread | 100%, 100% | 82% | 67% | 202.9 | 950 | 1708 | 58% | 4.2 | 458 / 43 | 55 / 11 / 31 / 3 |
| Drop rule Carry off | 83%, 100% | 75% | 52% | 191.2 | 959 | 970 | 41% | 5.7 | 508 / 52 | 59 / 6 / 33 / 2 |
| Diggers ignore worn paths | 100%, 100% | 96% | 94% | 230.4 | 1221 | 1110 | 1% | 9.5 | 114 / 13 | 62 / 8 / 28 / 2 |
| Open means at most 2 rock cells around (`openRock: 2`) | 96%, 100% | 98% | 98% | 232.6 | 1220 | 1133 | 3% | 10.4 | 115 / 14 | 58 / 8 / 33 / 2 |
| Open means at most 8 rock cells around (`openRock: 8`) | 100%, 100% | 99% | 99% | 235.7 | 1147 | 1021 | 1% | 7.9 | 283 / 20 | 69 / 7 / 22 / 2 |
| Spoil no higher than any cell (`spoilHeap: 1`) | 100%, 100% | 93% | 82% | 223.8 | 1187 | 1144 | 15% | 9.0 | 208 / 23 | 59 / 8 / 31 / 2 |
| Spoil up to 5 cells' worth (`spoilHeap: 5`) | 100%, 100% | 91% | 84% | 225.0 | 1224 | 1084 | 1% | 9.6 | 142 / 16 | 63 / 8 / 28 / 2 |
| Vision 2 | 90%, 78% | 90% | 80% | 223.2 | 1174 | 1035 | 2% | 9.3 | 154 / 17 | 67 / 7 / 26 / 1 |
| Vision 6 | 100%, 100% | 97% | 94% | 234.0 | 1190 | 1046 | 0% | 10.0 | 141 / 17 | 61 / 7 / 30 / 2 |
| Capacity 2 | 79%, 100% | 82% | 70% | 205.0 | 1085 | 818 | 1% | 9.5 | 264 / 29 | 54 / 4 / 40 / 2 |
| Capacity 8 | 100%, 100% | 100% | 99% | 241.7 | 1268 | 1221 | 3% | 9.6 | 80 / 9 | 72 / 10 / 17 / 1 |
| Speed 3/4 ticks (hauler speed) | 100%, 100% | 94% | 90% | 232.1 | 1229 | 1131 | 2% | 9.4 | 118 / 13 | 70 / 6 / 23 / 1 |
| Speed 6/8 ticks | 44%, 0% | 79% | 65% | 203.3 | 1086 | 839 | 1% | 9.6 | 247 / 27 | 55 / 9 / 35 / 2 |
| Take the nearest cell (`pick: 'near'`) | 100%, 100% | 96% | 91% | 234.6 | 1204 | 1079 | 1% | 9.5 | 136 / 17 | 64 / 7 / 27 / 1 |
| No memory of where it dug (`remember` off) | 30%, 46% | 51% | 23% | 164.0 | 1009 | 516 | 1% | 9.2 | 484 / 51 | 84 / 4 / 12 / 0 |
| Heap, pile limit 20 | 20%, 0% | 78% | 57% | 195.9 | 880 | 1541 | 64% | 3.8 | 539 / 53 | 38 / 9 / 47 / 6 |
| Heap, pile limit 80 | 96%, 87% | 87% | 78% | 208.8 | 893 | 1937 | 69% | 3.6 | 646 / 52 | 49 / 12 / 32 / 6 |
| Spread, take any rubble (`pickDense: 0`) | 100%, 100% | 91% | 84% | 218.7 | 924 | 2006 | 66% | 4.1 | 427 / 41 | 47 / 12 / 38 / 3 |
| Spread, take only thicker rubble (`pickDense: 24`) | 100%, 100% | 81% | 63% | 198.3 | 969 | 1463 | 51% | 4.3 | 487 / 45 | 63 / 10 / 25 / 2 |
| Carry off, up to 60 steps | 96%, 89% | 73% | 57% | 187.3 | 951 | 893 | 38% | 5.8 | 517 / 53 | 57 / 6 / 35 / 2 |

`clearMax` at 30 or 120 steps changes nothing: a Clear-out digger always reaches the open ground it heads for well within 30 steps.

Read differences under about 5 points as noise. The table was last rerun when agents began to doubt rubble they had not seen for 90 s (above). Against the run before it: the defaults end 97% open (was 94%) and bring home 231 ore (220); 2 diggers end 15% open (26%) and 4 diggers 67% (77%), within the noise of those rows; no diggers bring home 230 (255). Before that, it was rerun after each agent got its own map (`ownMaps`, see above), so a hauler learns of rubble only by seeing it. Against the shared map, keeping the road open moved little: the defaults end 94% open (was 97%), 2 diggers 26% (34%), 4 diggers 77% (72%), and the swings run both ways. Ore fell in every row with diggers and cave-ins, by 10 to 41 units (most by 15 to 25), because haulers keep taking the long way round on maps that still show rubble diggers have cleared: the defaults bring home 220 (was 238), 8 diggers 186 (204), 10 diggers 153 (164). With no diggers, when the canyon stays closed and a stale map is seldom wrong, ore barely moved (255, was 259). It was rerun once more when diggers stopped dropping on ground only another agent had seen (every mission now plans on per-agent maps; see [world-models.md](world-models.md)). Every Clear-out row came out exactly the same, since a Clear-out digger drops only on open ground it has walked to. The older drop rules, which drop 2 to 4 cells away, moved by up to 11 points either way (Spread now ends 79% open, was 68%; Carry off up to 60 steps 39%, was 49%), which is about their usual noise. One run on one seed varies far more than any of this: with 2 diggers the mission's own seed has the road open 0% of the last third, against 15% on average.

## What it shows

1. **Left alone, the canyon closes for good; a big enough crew holds it open indefinitely.** With no diggers the short way is open 4% of the last 4 minutes. Six diggers hold it open 97% of that time. In an earlier 32-minute test (2 cave-ins a minute, before the deposits were enlarged), six Clear-out diggers still held the road about 90% open in the last 4 minutes, while six heaping diggers had fallen to 9%: heaping only slowed the canyon filling.
2. **There is a crew size below which the road fails slowly, and a cave-in rate above which it fails fast.** At 3 cave-ins a minute, 2 diggers keep the road open 15% of the last third and 4 diggers 67%. At 6 cave-ins a minute even 6 diggers fall behind (25%). Ten diggers hold 4 cave-ins a minute.
3. **Keeping the road open and delivering ore are different goals.** Each digger takes a hauler's place, and the long way round still works. No diggers bring home 230 ore, the defaults 231, 4 diggers 247, 10 diggers 161. The colony is not starved by a closed road, only slowed. And a road reopened does a hauler no good until it finds out: one that found the canyon blocked goes the long way until it comes to doubt the rubble and looks again. Stigmergy buys upkeep, not throughput.
4. **Carrying rubble out wins by not moving it twice.** Clear out moves less rubble than Heap (1107 units against 1926) but only 2% of it twice, against 68%, and leaves under a quarter as much in the canyon. Heaping is quicker work, but rubble heaped beside the road is still in the canyon.
5. **Memory and load matter most.** A digger that forgets where it dug cannot find its way back from the spoil chambers: the road ends 23% open. Capacity 2 (70%) and slow diggers (65%) hurt; vision and openness thresholds barely matter.
6. **Spoil needs room.** If spoil may pile no higher than any cell, the chambers' open middles fill and the road ends 82% open, with churn up to 15% as overflow lands in tight ground and is moved again.

## The canyon as a stock and flows

The run report treats the fault zone as a stock: rubble lying in it, filled by cave-ins and drained by diggers carrying rubble out. Three cautions came out of building it.

- **Outflow is bounded by the stock.** When the canyon is nearly empty, diggers can only carry out what falls in. A window that includes such a stretch makes even a strong crew look like it is falling behind, so "carried out ÷ fell in" over a fixed window is misleading.
- **Clearing is faster when there is more rubble.** Diggers find it nearer, so their trips are shorter. Outflow depends on the stock and levels off at the crew's limit, instead of being a fixed rate.
- **The fastest minute overstates what a crew can sustain.** Six diggers at 6 cave-ins a minute peaked above the average collapse, yet held the road only 10% of the last third.

So the report measures the crew's **clearing capacity** as the average outflow over minutes when at least 60 units lay in the zone throughout (`faultFlows` in `src/sim/report.ts`), and compares it with the average inflow. `npm run study:flows` (12 seeds each, 12-minute runs):

| Crew, cave-ins | Capacity | Inflow | Capacity ÷ inflow | Road open, last third |
| --- | --- | --- | --- | --- |
| 2 diggers, 3/min | 42/min | 75/min | 0.56 | 33% |
| 4 diggers, 3/min | 78/min | 87/min | 0.91 | 76% |
| **6 diggers, 3/min (defaults)** | **102/min** | **93/min** | **1.10** | **97%** |
| 8 diggers, 3/min | 113/min | 95/min | 1.18 | 100% |
| 6 diggers, 4/min | 114/min | 118/min | 0.97 | 82% |
| 6 diggers, 6/min | 113/min | 150/min | 0.76 | 10% |
| 10 diggers, 4/min | 155/min | 131/min | 1.19 | 93% |

A ratio of 1.1 or more held the road open 93% of the last third or better; around 0.9 to 1.0 held it most of the time, but not all; well below 1 lost it. Each digger clears about 15 to 20 units a minute. The 2- and 4-digger rows are noisy at 12 seeds (the main study, at 21 seeds, has them at 15% and 67%). These figures were last rerun when agents began to doubt rubble they had not seen for 90 s. Just before that, the 2- and 4-digger rows read 18% and 89%; before each agent got its own map, 54% and 69%. The main study moved far less over the same change (34% to 26%, and 72% to 77%), so most of that swing is the small sample.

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
