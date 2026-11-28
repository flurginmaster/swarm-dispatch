# All Hands: workers that switch task

All Hands is the first mission at complexity rank 5. Every agent is a **worker**. It hauls ore, and it can also dig. Nobody assigns jobs. Each worker decides for itself, by a response threshold, the way social insects split work between tasks.

The code is `switchTask` in `src/sim/sim.ts`, with the tunables in `TASK`. Each worker's own map is the `Mind` type, built by `newMind` and kept up to date by `senseMind`. The player sets the threshold, its spread and the gap. The balance study is `npm run study:switching` (`studies/switching.study.ts`), which takes about 10 s per setting over 12 seeds. Set `GRID`, `THRESHOLDS`, `SEEDS` and `QUOTA` to choose what it runs.

## What each worker knows

The fleet used to share one map of rock and rubble, updated by whatever any agent saw. All Hands is where that first gave the game away. Being cut off is what makes a worker dig, and with a shared map a silent worker at base knew the canyon was blocked the moment anyone else saw the rubble. All Hands gave each worker its own map first; every mission now does (see [world-models.md](world-models.md)).

So each worker keeps a map of its own:
- **At the start** it knows the hard rock and the ore, from the survey. It knows of no rubble, so every gap in the rock looks open.
- **On its turn** it looks around and brings its map up to date with what it sees, rubble come down or a way cleared.
- **It plans every route on its own map,** and judges whether it is cut off on it.

A silent worker therefore finds a blockage by walking up to it. It tries the way it believes is open, sees rubble, plans round it, sees more, until it knows of no way through. Only then is it cut off.

**With radio,** a worker that sees a cell change tells everyone within range at once, and repeats what it has seen change over the last 30 s once a second. A listener adds this to its own map, unless it has newer knowledge of the cell itself (its own eyes win over news of the same age). Once a second each worker also passes on the rest of what it has learned of the ground since it last spoke, and its whole map to anyone newly in range, as on every radio mission. There are no relays: news reaches only those in range of whoever saw it. A worker doubts rubble it has had no word of for 90 s (45 s if it only heard of it), as every agent does ([world-models.md](world-models.md)). A ring shows on the map whenever a report teaches someone something new.

**Radio is free on this mission** (`radioCost: 0`). Here it stands for workers talking to whoever is near, not a network to pay for. The default range is 8 cells.

The fleet keeps only a record of which ground anyone has seen, to lift the fog on the player's map. No agent reads it.

## The rule each worker follows

**Digging is a last resort.** A worker's urge to dig builds only while it believes it is cut off: carrying ore with no way home, or knowing of ore with no way to any of it. On each of its turns, the urge moves 10% of the way (`TASK.rate`) toward:
- 0 while it has a way;
- 60 (`TASK.cut`) once it is cut off, plus 2 more for every second that lasts (`TASK.grow`).

Rubble it can get past does not count. A task left undone presses harder the longer it waits, as in the classic response-threshold model, so every threshold is crossed in the end and a higher one just answers later.

**Its own threshold.** This is the player's threshold, moved up or down by the worker's own temper, which is drawn once. The player's spread sets how far it can move. At threshold 80, a worker cut off digs after about 10 s, a little more as the urge catches up.

**Switching.** A worker starts digging once its urge passes its threshold. Once a way opens, the urge fades, and when it has fallen the gap below the threshold the worker goes back to hauling. A small gap sends it back soon after a way opens; a large one keeps it digging longer. It always finishes what it is doing first:
- an empty worker switches at once;
- a loaded worker keeps hauling unless it is cut off from home, in which case it digs and keeps the ore;
- a digger empties its load before going back.

**Going to the blockage.** A cut-off worker walks the way it would go if the rubble were not there, home if it carries ore and otherwise toward the nearest ore it knows of, until the rubble stops it. It knows that way from the hard rock of the canyon. There it waits, and sees what is in the way, until its urge carries it into digging.

While digging, a worker moves and sees like a digger and follows the Clear out drop rule. On the map it is a tan square. It keeps its label, W and a number, whichever task it is on.

## The mission

**The map.** It is Shifting Ground's map without the long way round. The canyon is the only road to the ore, so while it is shut, no ore comes home.

**Rubble.** Background cave-ins come at 1 a minute. On top of those, every run draws its own rockfalls (`drawFalls` in `src/sim/sim.ts`, set by `rockfalls` in the level):

- **When.** The first comes down between 0:15 and 0:50. After that, one every 55 to 100 s, until a minute before the end: about 5 or 6 a run.
- **Whether it closes the road.** The first does 85% of the time, each later one 60% of the time. One that does not leaves a gap two rows wide, at a random place across the road.
- **Where.** Anywhere along the canyon except across the necks of the spoil chambers (x 29 to 33), where a fall would leave a way round. Each fall is a group of cells: a core two or three columns wide in every row, with perhaps one more cell either side in each row, so no two look alike. 10 units of rubble a cell.

The game starts every run of this mission, and of Shifting Ground, on new dice, so the rubble never falls the same way twice. Tests and studies still name their seeds.

Over 40 seeds, the first fall closed the road inside the first minute in 32, and the road closed again 2 or more times later in most runs.

Until this change, three rockfalls were scripted: a gap at 1:00, the only closure at 3:20, and a gap at 5:40, the same every run. The study tables below are from those runs, at a quota of 160.

Agents under a rockfall scramble clear to the nearest open cell outside it before it lands. A digger walled in by rubble drops its load at once, onto the fullest cell beside it that has room and never back where it took it from. This rule is shared with Shifting Ground.

**The fleet.** There are 18 slots, all workers, with or without radio. The quota is 125 ore in 8 minutes. It was 160 when the road closed once a run; with closures from the first minute on, the defaults reach 125 in about half of runs.

**Defaults.** Radio, range 8, threshold 80, spread 50%, gap 30%.

## What the study found

### With rockfalls drawn each run

40 seeds (`studies/missions.study.ts`), with map snapshots on the radio and old rubble doubted:

| Comm | Runs reaching 125 | Average win | Ore |
| --- | --- | --- | --- |
| Radio (defaults) | 21 of 40 | 6:45 | 115 |
| Silent | 10 of 40 | 7:28 | 104 |

The run report's check finds radio ahead in 35 of 40 pairs, behind in 2, and too close to call in 3 (it was 20, 1 and 19 with the scripted falls). With the road closing again and again, news of a blockage, and of a way through, is worth more. On the mission's own seed (`levelSeed`) the defaults bring home 101 and silent 84. Before map snapshots and doubting, with the new rockfalls, the figures were 18 and 8 wins, and 30, 3 and 7 in the check.

### With the three scripted falls (before)

12 to 16 seeds per row. A run stops once the quota of 160 is home. "Cut off 5 s after" counts the workers who believe they are cut off 5 s after the 3:20 fall closes the road.

### Who knows about a blockage

| Comm | Workers | Runs reaching 160 | Average win | Cut off 5 s after |
| --- | --- | --- | --- | --- |
| Radio | 18 | 16 of 16 | 6:08 | 5.8 |
| Silent | 18 | 15 of 16 | 6:21 | 3.8 |
| Trails | 18 | 16 of 16 | 6:28 | 3.8 |

Silent workers now know of a blockage only once they reach it. On the radio, more know sooner, and they learn sooner that a way has opened. The run report's check found radio ahead in 20 of 40 pairs, behind in 1, and too close to call in 19.

**The edge was small, about 4%.** Information is worth what it lets a worker do differently. On this map the canyon is the only road and every worker walks it all the time. So a silent worker finds a blockage within seconds anyway, and there is nothing to do with the news except start digging a little sooner. One closure a run gave that little to work with; with closures all run long it adds up (above).

**Trails do nothing here.** Scent leads an empty hauler toward ore, and every worker already knows where the ore is from the survey. Trails carry no news of rubble, so they play exactly like silent.

### What made radio lose before

Three things, in the execution rather than in the idea that sharing news should help:

1. **The shared map gave silent workers radio's news for free.** That is fixed by each worker's own map.
2. **Radio carried a call to dig, not news.** Each worker called out how much rubble it saw, and every listener's urge rose to the loudest call. That synchronized the crew: every worker dug at every fall, even ones haulers could squeeze past. Radio now carries only what changed, and the urge to dig comes only from being cut off.
3. **Radio cost 3 of the 18 slots.** On equal head counts radio was already ahead once agents had their own maps:

| Crew | Runs reaching 160 | Average win |
| --- | --- | --- |
| Silent, 15 workers | 4 of 12 | 7:22 |
| Radio, 15 workers | 10 of 12 | 7:16 |
| Silent, 18 workers | 12 of 12 | 6:27 |
| Radio, 18 workers | 12 of 12 | 6:08 |

On a map where news only changes *when* a worker digs, nothing it brings could pay for 17% of the crew. Radio is now free here.

### Threshold, spread and gap

Radio, 15 workers (before radio was made free), 12 seeds:

| Setting | Runs reaching 160 | Average win | Road open |
| --- | --- | --- | --- |
| Threshold 40 | 12 of 12 | 6:57 | 92% |
| Threshold 80 | 10 of 12 | 7:16 | 87% |
| Threshold 160 | 6 of 12 | 7:47 | 77% |
| Threshold 80, no gap | 10 of 12 | 7:07 | 87% |
| Threshold 80, gap 70% | 11 of 12 | 7:13 | 88% |
| Threshold 80, all alike | 10 of 12 | 7:13 | 87% |
| Threshold 80, spread 90% | 9 of 12 | 7:25 | 84% |

**A last resort costs something.** A high threshold keeps workers hauling while they wait for someone else to clear the way, so the road stays shut longer. A threshold of 40 did best. At 80, a cut-off worker waits about 10 s before digging, and the road is open 5 points less of the run.

**The gap barely matters.** The urge to dig drops toward 0 the moment a way opens, so it falls through any gap within seconds.

**Spread makes little difference.** Workers reach the blockage at different moments, and that already staggers when they start digging.

**Everyone ends up digging at a closed road.** Every cut-off worker waits at the face and its urge keeps growing, so given long enough all of them dig: about 16 of 18 after the scripted 3:20 fall, more than the face has room for.

### Earlier versions

- **Before the cut-off push grew,** it was a flat 60. A worker whose threshold was above that never dug, and with threshold 80 most of the crew stood idle behind a closed road for minutes.
- **Before workers went to the blockage,** a cut-off hauler dropped its target and wandered off to the far corners of the map.
- **Before agents scrambled clear,** a rockfall filled in around anyone under it, and a worker sealed in a one-cell pocket could spend minutes digging its way out.
- **Before workers had their own maps,** silent beat radio in all 40 pairs. That came from the three causes above.

## What this says about the framework

The mission set out to show that variation in thresholds grades a crew's response. With each worker learning only from where it stands, the environment does that grading: workers reach the blockage one by one, so they are cut off, and start digging, at different moments. Variation in the agents adds little.

Communication helps here only as far as the map lets news change what a worker does. On a single road, it changes only *when*.

## Ideas not yet tried

- **Give news something to change.** Put back a long way round. A worker that hears the canyon is shut can take the long way while a few dig, where a silent one walks up to the rubble first and only then turns back. That should widen radio's lead, and it is where a high, last-resort threshold would pay: most workers keep hauling the long way, and only those stuck at the face dig.
- **Give trails a meaning.** For example, a worker that finds the road blocked marks the ground on its way back. A marker persists, so it informs later arrivals, slower than radio but more than silence.
- **Room at the face.** A worker could hold off digging while it sees enough others already digging there: a cue from others' work, not a message.
- **A response that is probabilistic, as in Bonabeau's model,** rather than a sharp threshold.
- **Thresholds that learn.** A worker that digs grows keener, which leads to specialists.
