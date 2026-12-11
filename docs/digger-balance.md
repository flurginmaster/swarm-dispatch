# Shifting Ground: the experiment and its balance

Shifting Ground is an experiment, not a mission to win. A canyon road links the base to the ore, and the ground keeps caving in across it. The run lasts 12 minutes, until the storm. The report then says how much of the time the short way was open, whether it was still open at the end, what that cost, and what to try next.

Rerun the numbers with `npm run study:diggers` (several minutes). Do it after changing digger stats in `src/sim/roles.ts`, the `DIG` tunables in `src/sim/sim.ts`, or the mission map. For runs longer than the mission, use `studies/horizon.study.ts`: `npx vitest run --config studies/vitest.config.ts studies/horizon.study.ts`, with `K` for how many mission lengths to run and `CFGS` for the crews, as `[diggers, cave-ins a minute, drop rule]` triples.

## Why it is set up this way

The mission teaches stigmergy, so nothing in it is a signal:

- **No radio, no scouts.** The ore and the rock were surveyed before the run, so every agent starts knowing where they are. That is prior knowledge, not a message from another agent. From then on an agent's knowledge changes only by what it sees: a hauler that finds a deposit empty learns that by arriving.
- **Diggers react only to rubble in sight, and to the lie of the land.** Under the default drop rule, **Clear out**, a digger takes rubble only where the hard rock closes in, carries it to open ground it knows of, and drops it there. It judges "closes in" and "open" from the hard rock within 4 cells, which it knows from the survey, so it knows where open ground lies, the spoil chambers among it, before it has looked; it drops only on ground it has seen itself once it gets there. With no open spot beside it where it may drop, it looks a little farther off rather than drop on tight ground, which would be in the way and dug again; only a digger that has carried too long, or is walled in, drops on tight ground. For a remote drop spot it uses its own timestamped memory of rubble and path wear, not the live state elsewhere on the map; once it gets there, its own senses refresh that memory.
- **Diggers keep off worn paths.** A hauler on its way somewhere wears the ground it walks a little, and the wear fades (half-life about 40 s). With "keep off worn paths" on, diggers will not drop rubble on worn ground. Nobody lays the path to inform anyone: it is a by-product of hauling. A hauler wandering with no route wears nothing, since it follows no way.
- **Each hauler picks a deposit for itself.** With nothing to tell it where the others are going, it picks at random, nearer deposits more likely (`HAUL.pull`). On the way, ore it can see beats the deposit it picked (`HAUL.sight`). See [variation.md](variation.md).
- **Each agent plans on its own map.** It starts with the hard rock from the survey and adds the rubble it sees itself, never what another agent has seen. A digger drops rubble only on ground it has seen itself, though it knows from the survey where open ground lies. A hauler takes the long way only after walking into the canyon and finding it blocked, and keeps doing so until it sees the rubble gone. Until this change the fleet shared one map, as every mission then did, so the first agent to see a cave-in rerouted every hauler at once: a message nobody sent. On 11 runs (the mission's seed and 10 more) haulers took the long way 144 times on the shared map, all while the canyon was really cut; on their own maps they took it 651 times, each after seeing the rubble themselves, but only 68 of those while the canyon was really cut. The rest were on maps still showing rubble that diggers had since cleared. Road upkeep hardly changed; ore home fell about 8% at the defaults (238 to 220).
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
| Once diggers headed only for open ground they had seen, few knew the spoil chambers (none of the workers on All Hands). They carried loads to the mouth of the home chamber, on the haulers' road, found no free open cell beside it and dropped on the tight ground next to it, and the next digger dug that up again: 70 to 170 units a run were moved twice | Open ground is known from the survey of the hard rock, as "tight" already was; and a digger on open ground with no spot to drop looks farther off rather than drop on tight ground |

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
| **Defaults (6 diggers, Clear out)** | **100%, 100%** | **97%** | **95%** | **239.3** | **1208** | **1074** | **0%** | **9.7** | **131 / 15** | **61 / 7 / 29 / 2** |
| 0 diggers | 14%, 0% | 41% | 8% | 227.0 | 841 | 0 | — | — | 784 / 78 | — |
| 2 diggers | 66%, 29% | 66% | 37% | 247.2 | 983 | 502 | 0% | 9.7 | 454 / 48 | 50 / 10 / 38 / 1 |
| 4 diggers | 81%, 54% | 87% | 76% | 256.8 | 1140 | 924 | 0% | 9.7 | 205 / 23 | 53 / 9 / 36 / 2 |
| 8 diggers | 99%, 97% | 98% | 98% | 202.2 | 1237 | 1152 | 0% | 9.6 | 82 / 10 | 69 / 6 / 23 / 2 |
| 10 diggers | 100%, 100% | 99% | 99% | 163.6 | 1287 | 1224 | 0% | 9.6 | 62 / 7 | 73 / 5 / 20 / 2 |
| No cave-ins | 100%, 100% | 100% | 100% | 255.8 | 0 | 0 | — | — | 0 / 0 | — |
| 2 cave-ins a minute | 100%, 100% | 99% | 98% | 248.6 | 825 | 753 | 0% | 9.5 | 70 / 8 | 73 / 5 / 20 / 1 |
| 4 cave-ins a minute | 100%, 100% | 77% | 66% | 201.9 | 1494 | 1280 | 0% | 9.7 | 210 / 24 | 54 / 9 / 35 / 3 |
| 6 cave-ins a minute | 38%, 31% | 54% | 28% | 163.9 | 1870 | 1388 | 0% | 9.7 | 464 / 50 | 50 / 9 / 37 / 3 |
| 4 cave-ins a minute, 10 diggers | 100%, 100% | 95% | 94% | 156.0 | 1630 | 1526 | 0% | 9.7 | 105 / 12 | 66 / 6 / 25 / 2 |
| Drop rule Heap | 90%, 100% | 83% | 75% | 201.2 | 905 | 1756 | 67% | 3.7 | 596 / 51 | 43 / 11 / 37 / 9 |
| Drop rule Spread | 100%, 100% | 87% | 80% | 213.1 | 942 | 1722 | 58% | 4.2 | 438 / 41 | 54 / 11 / 32 / 3 |
| Drop rule Carry off | 100%, 100% | 84% | 69% | 208.0 | 949 | 1012 | 40% | 5.9 | 488 / 48 | 55 / 7 / 36 / 2 |
| Diggers ignore worn paths | 97%, 94% | 96% | 92% | 237.3 | 1225 | 1098 | 0% | 9.5 | 125 / 14 | 61 / 8 / 29 / 2 |
| Open means at most 2 rock cells around (`openRock: 2`) | 100%, 100% | 93% | 89% | 231.7 | 1224 | 1099 | 0% | 10.6 | 124 / 14 | 57 / 8 / 34 / 2 |
| Open means at most 8 rock cells around (`openRock: 8`) | 98%, 98% | 98% | 98% | 240.0 | 1155 | 1016 | 0% | 8.0 | 262 / 19 | 68 / 7 / 23 / 2 |
| Spoil no higher than any cell (`spoilHeap: 1`) | 100%, 100% | 98% | 97% | 238.2 | 1203 | 1010 | 1% | 10.2 | 195 / 23 | 58 / 7 / 32 / 2 |
| Spoil up to 5 cells' worth (`spoilHeap: 5`) | 96%, 89% | 93% | 87% | 234.5 | 1221 | 1080 | 0% | 9.6 | 136 / 15 | 62 / 7 / 28 / 2 |
| Vision 2 | 91%, 100% | 95% | 98% | 234.2 | 1199 | 1078 | 0% | 9.4 | 118 / 14 | 63 / 7 / 28 / 1 |
| Vision 6 | 100%, 100% | 99% | 98% | 243.0 | 1195 | 1064 | 0% | 10.1 | 124 / 15 | 59 / 7 / 31 / 3 |
| Capacity 2 | 78%, 93% | 82% | 64% | 211.2 | 1111 | 838 | 0% | 9.4 | 269 / 30 | 52 / 4 / 41 / 3 |
| Capacity 8 | 91%, 73% | 98% | 96% | 241.5 | 1261 | 1177 | 0% | 9.7 | 81 / 10 | 71 / 9 / 18 / 1 |
| Speed 3/4 ticks (hauler speed) | 100%, 100% | 98% | 99% | 244.9 | 1260 | 1157 | 0% | 9.7 | 99 / 12 | 68 / 6 / 25 / 1 |
| Speed 6/8 ticks | 100%, 100% | 81% | 69% | 212.3 | 1119 | 860 | 0% | 9.7 | 249 / 27 | 52 / 9 / 36 / 3 |
| Take the nearest cell (`pick: 'near'`) | 99%, 100% | 93% | 85% | 232.3 | 1200 | 1077 | 0% | 9.6 | 122 / 16 | 63 / 7 / 28 / 1 |
| No memory of where it dug (`remember` off) | 25%, 0% | 56% | 16% | 172.5 | 977 | 488 | 0% | 9.3 | 476 / 50 | 84 / 3 / 12 / 0 |
| Heap, pile limit 20 | 99%, 97% | 78% | 48% | 202.7 | 876 | 1401 | 62% | 3.8 | 541 / 54 | 38 / 8 / 45 / 9 |
| Heap, pile limit 80 | 100%, 100% | 80% | 59% | 200.4 | 913 | 1769 | 66% | 3.6 | 630 / 53 | 49 / 11 / 31 / 9 |
| Spread, take any rubble (`pickDense: 0`) | 100%, 100% | 85% | 70% | 209.9 | 946 | 1910 | 64% | 4.1 | 457 / 45 | 47 / 12 / 38 / 4 |
| Spread, take only thicker rubble (`pickDense: 24`) | 76%, 100% | 82% | 65% | 204.2 | 940 | 1373 | 50% | 4.3 | 483 / 45 | 64 / 9 / 24 / 3 |
| Carry off, up to 60 steps | 84%, 53% | 70% | 41% | 190.7 | 960 | 896 | 38% | 5.7 | 531 / 53 | 54 / 6 / 38 / 3 |

`clearMax` at 30 or 120 steps changes nothing: a Clear-out digger always reaches the open ground it heads for well within 30 steps.

Read differences under about 5 points as noise. The table was last rerun on 2026-12-05, when diggers came to know open ground from the survey of the hard rock, not only once they had seen it, and stopped dropping on tight ground when they reached open ground with no spot free beside them (see the fixes above). Against the run before it, when they knew only open ground they had seen: the defaults end 95% open (was 83%) and bring home 239 ore (221); churn fell from 7% to 0% in the defaults row, and to 1% or less in every Clear-out row; 2 diggers end 37% open (17%) and 4 diggers 76% (41%); 6 cave-ins a minute 28% (3%). The older drop rules and no diggers came out exactly the same. The figures match the run of 2026-12-02 within noise, before diggers stopped reading the live map; the exceptions are 2 diggers (37%, was 10%) and spoil no higher than any cell (97%, was 86%), now that diggers know both spoil chambers in full. Before that, the table was rerun on 2026-12-02, when agents stopped sharing cells (at base, at the ore and anywhere else) and began to unload from the ring around base. Against the run before it: the defaults end 94% open (was 97%) and bring home 240 ore (231); 4 diggers end 81% open (67%) and 2 diggers 10% (15%); no diggers bring home 227 (230). The study's ore column had been blank since fleets came in (it read a field that moved); it is fixed. Before that, it was rerun when agents began to doubt rubble they had not seen for 90 s (above). Against the run before it: the defaults end 97% open (was 94%) and bring home 231 ore (220); 2 diggers end 15% open (26%) and 4 diggers 67% (77%), within the noise of those rows; no diggers bring home 230 (255). Before that, it was rerun after each agent got its own map (`ownMaps`, see above), so a hauler learns of rubble only by seeing it. Against the shared map, keeping the road open moved little: the defaults end 94% open (was 97%), 2 diggers 26% (34%), 4 diggers 77% (72%), and the swings run both ways. Ore fell in every row with diggers and cave-ins, by 10 to 41 units (most by 15 to 25), because haulers keep taking the long way round on maps that still show rubble diggers have cleared: the defaults bring home 220 (was 238), 8 diggers 186 (204), 10 diggers 153 (164). With no diggers, when the canyon stays closed and a stale map is seldom wrong, ore barely moved (255, was 259). It was rerun once more when diggers stopped dropping on ground only another agent had seen (every mission now plans on per-agent maps; see [world-models.md](world-models.md)). Every Clear-out row came out exactly the same, since a Clear-out digger drops only on open ground it has walked to. The older drop rules, which drop 2 to 4 cells away, moved by up to 11 points either way (Spread now ends 79% open, was 68%; Carry off up to 60 steps 39%, was 49%), which is about their usual noise. One run on one seed varies far more than any of this: with 2 diggers the mission's own seed has the road open 29% of the last third, against 37% on average.

## What it shows

1. **Left alone, the canyon closes for good; a big enough crew holds it open indefinitely.** With no diggers the short way is open 8% of the last 4 minutes. Six diggers hold it open 95% of that time. In an earlier 32-minute test (2 cave-ins a minute, before the deposits were enlarged), six Clear-out diggers still held the road about 90% open in the last 4 minutes, while six heaping diggers had fallen to 9%: heaping only slowed the canyon filling.
2. **There is a crew size below which the road fails slowly, and a cave-in rate above which it fails fast.** At 3 cave-ins a minute, 2 diggers keep the road open 37% of the last third and 4 diggers 76%. At 6 cave-ins a minute even 6 diggers fall behind (28%). Ten diggers hold 4 cave-ins a minute.
3. **Keeping the road open and delivering ore are different goals.** Each digger takes a hauler's place, and the long way round still works. No diggers bring home 227 ore, the defaults 239, 4 diggers 257, 10 diggers 164. The colony is not starved by a closed road, only slowed. And a road reopened does a hauler no good until it finds out: one that found the canyon blocked goes the long way until it comes to doubt the rubble and looks again. Stigmergy buys upkeep, not throughput.
4. **Carrying rubble out wins by not moving it twice.** Clear out moves less rubble than Heap (1074 units against 1756) and almost none of it twice, against 67%, and leaves under a quarter as much in the canyon. Heaping is quicker work, but rubble heaped beside the road is still in the canyon.
5. **Memory and load matter most.** A digger that forgets where it dug cannot find its way back from the spoil chambers: the road ends 16% open. Capacity 2 (64%) and slow diggers (69%) hurt; vision and openness thresholds barely matter.
6. **Spoil needs somewhere to go that is out of the way.** Rubble dropped on tight ground is in the way, so the next digger moves it again. When diggers knew only the open ground they had seen, few knew the spoil chambers, and loads piled at the mouth of the home chamber and were moved again and again (7% churn, the road 83% open at the end). Knowing the chambers from the survey, they have room even if spoil may pile no higher than any cell (97% open, 1% churn). On 2026-12-02 that setting ended 86% open, with 15% churn.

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

A ratio of 1.1 or more held the road open 93% of the last third or better; around 0.9 to 1.0 held it most of the time, but not all; well below 1 lost it. Each digger clears about 15 to 20 units a minute. The 2- and 4-digger rows are noisy at 12 seeds (the main study, at 21 seeds and rerun since, has them at 37% and 76%). These figures were last rerun when agents began to doubt rubble they had not seen for 90 s. Just before that, the 2- and 4-digger rows read 18% and 89%; before each agent got its own map, 54% and 69%. The main study moved far less over the same change (34% to 26%, and 72% to 77%), so most of that swing is the small sample.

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
