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

**Digging is a last resort.** A worker's urge to dig builds while it believes it is cut off, carrying ore with no way home, or knowing of ore with no way to any of it, and while it is held up behind rubble (below). On each of its turns, the urge moves 10% of the way (`TASK.rate`) toward:
- 0 while it has a way and is getting along it;
- 60 (`TASK.cut`) once it is cut off, plus 2 more for every second that lasts (`TASK.grow`);
- 60 (`TASK.held`) once it has come no nearer its goal for 3 s (`TASK.wait`) with rubble in sight narrowing the way, plus 2 more for every second after that.

Rubble it is getting past does not count.

**Held up behind rubble.** A worker cannot tell a jam from a blockage by looking at the agents ahead of it. What it can tell, from where it stands, is that it is getting no nearer its goal (its own headway), and whether it sees rubble narrowing the way. Held up with rubble in sight, the jam is the rubble's doing, and digging may clear it. Held up in a crowd with no rubble in sight, it waits, since a digger there would have nothing to dig. A worker turned to digging this way, not cut off, keeps the urge it switched with only while it sees such rubble, and the urge fades by 1 a second (`TASK.fade`), so it digs for a while and then hauls again. A loaded worker held up this way sets its ore down to dig, as a cut-off one does. Nothing is sent: each worker reads its own progress and its own eyes, and the digging reaches the others only through the ground, so the jam eases for whoever comes next. A task left undone presses harder the longer it waits, as in the classic response-threshold model, so every threshold is crossed in the end and a higher one just answers later.

**Its own threshold.** This is the player's threshold, moved up or down by the worker's own temper, which is drawn once. The player's spread sets how far it can move. At threshold 80, a worker cut off digs after about 10 s, a little more as the urge catches up.

**Switching.** A worker starts digging once its urge passes its threshold. Once a way opens, the urge fades, and when it has fallen the gap below the threshold the worker goes back to hauling. A small gap sends it back soon after a way opens; a large one keeps it digging longer. It always finishes what it is doing first:
- an empty worker switches at once;
- a loaded worker keeps hauling unless it is cut off from home, in which case it sets its ore down where it stands and digs (see "Ore on the ground" below);
- a digger empties its load before going back.

**Going to the blockage.** A cut-off worker walks the way it would go if the rubble were not there, home if it carries ore and otherwise toward the nearest ore it knows of, until the rubble stops it. It knows that way from the hard rock of the canyon. There it waits, and sees what is in the way, until its urge carries it into digging.

While digging, a worker moves and sees like a digger and follows the Clear out drop rule. On the map it is a tan square. It keeps its label, W and a number, whichever task it is on.

## Ore on the ground

Ore is a physical thing on this mission (`Level.groundOre`). A worker does not dig with a load in hand:
- **Setting down.** A loaded worker about to dig sets its ore down on the cell where it stands, and remembers where (`Agent.stash`). Until it hauls again it judges whether it is cut off by its way home, as if still carrying the ore, since it still means to take it there.
- **Fetching.** When it goes back to hauling it heads for that ore, unless it has since seen it gone. Ore it sees on its way comes first (`HAUL.sight`). If its ore is gone and it sees none, it goes to a deposit as usual.
- **Other workers.** A worker picks up ore lying on the ground when it sees it on its way. It never plans a trip to a pile it only remembers: piles are a load or two, and most were gone by the time anyone came back for them.
- **Rubble.** Ore on the ground is ordinary ground, walked over. Diggers drop no rubble on it, and cave-ins skip it. A rockfall about to land on it pushes it to the nearest open cell outside the fall.
- **Radio.** Ore on the ground is never radioed; workers learn of it only by seeing it.

Haulers carry 1 ore, so a set-down load is a single ore.

**What it costs** (40 seeds, at the defaults, against the same rules with workers keeping their ore in hand; measured with the earlier rockfalls, 5 or 6 a run, and a quota of 125):

| | Ore in hand (before) | Ore set down |
| --- | --- | --- |
| Radio: runs reaching 125 | 24 of 40 | 21 of 40 |
| Radio: average ore | 117.8 | 117.6 |
| Silent: runs reaching 125 | 8 of 40 | 11 of 40 |
| Silent: average ore | 100.7 | 100.5 |
| Lesson check (shown / against / even) | 32 / 1 / 7 | 32 / 1 / 7 |
| Own seed, radio against silent | 116 against 84 | 110 against 105 (about even) |
| Ore set down a run, and picked back up | none | 34.5, 33.7 |

Both columns include the reach rule for working diggers (below). Over many seeds, setting ore down costs almost nothing; on the mission's own seed it narrows radio's lead until the check calls it even.

**Which way a digger with ore set down goes.** With no rubble in sight, a cut-off worker walks toward the blockage the way it would go if the rubble were not there. One that has set its ore down goes the way home, as if still carrying it. At first it went toward the nearest ore, as an empty worker does: on the far side that led it away from the blockage and into an ore field, where it saw no rubble and wandered. Diggers spent 7% of their time in the ore fields that way, and the fleet brought home about 5 ore less a run.

**Reach.** A worker digging because it is cut off works only rubble it can walk up to on its own map. Rubble it sees across the blockage is on the far side, where it cannot go. Without this a thin patch on the far side pulled it back and forth: it turned toward it, lost sight of it, took up the near rubble again, and saw the far patch again. A pile with ore beside it showed this most, since rubble never lands on the ore and the gap lets a worker see through. Shifting Ground's diggers are not workers, and can often reach far rubble the long way round, so the rule is not theirs (applied to them, the road was open 83% of the last third instead of 97%).

Tried and dropped: haulers taking ore off the ground to fill up a part load (they carry only 1), and walking to remembered piles (83% of those walks found the ore gone).

## The mission

**The map.** It is Shifting Ground's map without the long way round. The canyon is the only road to the ore, so while it is shut, no ore comes home.

**Rubble.** Background cave-ins come at 1 a minute. On top of those, every run draws its own rockfalls (`drawFalls` in `src/sim/sim.ts`, set by `rockfalls` in the level):

- **Two big falls close the road** (`closures`): one between 0:20 and 0:55, the other between 4:40 and 5:20. Each fills every row, 5 columns deep with straight edges: 35 cells, 350 units of rubble.
- **Smaller falls never quite close it.** The first comes down between 0:35 and 1:10, then one every 55 to 100 s until a minute before the end: about 5 a run. Each is 2 columns deep, with perhaps one more cell either side in each row, and leaves a gap two rows wide at a random place across the road. They cut nobody off, so most of their rubble stays: only workers held up in the gap dig at it, for a while; one landing beside an old one, with its gap in other rows, would close the road between them. So a smaller fall that would close the road lands, the same shape, at the nearest place along the canyon where a way stays open, and a background cave-in that would close it does not come down (`closesRoad` in `src/sim/sim.ts`). Without this the road shut 55 times in 40 runs with no big fall, for about 50 s each.
- **Where.** Anywhere along the canyon except across the necks of the spoil chambers (x 29 to 33), where a fall would leave a way round. 10 units of rubble a cell.

The game starts every run of this mission, and of Shifting Ground, on new dice, so the rubble never falls the same way twice. Tests and studies still name their seeds.

Over 40 seeds each big fall shut the road for about a minute and a half (93 s on average with radio, 100 s silent). The first worker turned to digging 6 to 8 s after each, and at the peak the whole crew of 18 was digging. On radio the last went back to hauling about 2 s after the road reopened, silent about 10 s. The road was open 59% of the run, and shut only after the big falls.

Why two: before, 5 or 6 falls a run came down, about 60% of them closing the road, each up to 5 cells deep with ragged edges. The crew spent so much of the run digging that its turn to digging and back was hard to see. With two big closures it shows twice, clearly, on the report's chart of haulers and diggers. Four columns deep was tried too: the road reopened sooner (81 s on radio, 84 s silent) and the fleet brought home about 10 ore more, but radio's edge narrowed: the lesson check came out 30, 6 and 4, against 33, 1 and 6 at 5 deep, and the mission's own seed came out even.

Before that, three rockfalls were scripted: a gap at 1:00, the only closure at 3:20, and a gap at 5:40, the same every run. The older study tables below are from those runs.

Agents under a rockfall scramble clear to the nearest open cell outside it before it lands. A digger walled in by rubble drops its load at once, onto the fullest cell beside it that has room and never back where it took it from. This rule is shared with Shifting Ground.

**The fleet.** There are 18 slots, all workers, with or without radio. The mission has no set amount of ore to end it: it runs the full 8 minutes and reports the ore home. A set amount only stood for how quickly the crew turns to digging and back, which depends as much on where the rocks fall, and a run that showed the lesson was reported as lost for falling 2 ore short. It was 125 ore, and 160 when the road closed once a run.

**The report.** A chart shows how many workers were hauling and how many digging over the run, whatever each was doing within its task, with the times the road was shut shaded and each rockfall marked (`RoleTimeline` in `src/components/Dynamics.tsx`). The suggestions at the end say how the crew answered each big fall: how soon the first worker dug, when the road reopened, and when the last went back to hauling (`closureResponses` in `src/sim/sim.ts`).

**The lesson check.** The report checks the switching itself, on the run, with no second run to compare (`observe` in `src/sim/lessons.ts`). For each fall that closed the road it looks for at least half the crew digging before the road reopened, and, once it reopened, digging down to a quarter of that peak or less: a few held up at the smaller falls may still be digging. A run shows the lesson when every closure does; it did not when a closure turned too few or the crew stayed digging; it could not tell when the road was still shut at the end, or reopened in the last 30 s, since the turn back had no time to show: a digger finishes its load first, and the crew usually takes 10 to 20 s to turn back, and sometimes longer. The same rules on new dice say how often it holds. Radio against silent is no longer the check: it was a claim about communication, and on some dice it went the other way while the crew switched and switched back exactly as the mission teaches. It remains one of the report's what-if replays.

**Defaults.** Radio, range 8, threshold 80, spread 50%, gap 20%, Shuffle right of way, as on every mission. Until 2026-12-05 the defaults were Priority right of way and a gap of 30%.

## What the study found

### With two big falls

40 seeds, at the defaults, the whole 8 minutes, measured on 2026-12-05. The lesson check has been recounted since; [lessons.md](lessons.md) has the latest count.

| Comm | Ore home | Road open | Switches |
| --- | --- | --- | --- |
| Radio (defaults) | 78.2 | 56% | 150 |
| Silent | 73.4 | 49% | 138 |

At the defaults the lesson check finds the crew turning to digging and back after every closure in 29 of 40 runs, never fails to, and cannot tell in 11 (the road still shut at the end, or reopened in the last 30 s). Silent, it is 16, 1 and 23. On the mission's own seed it cannot tell on the radio: all 18 workers dug after each fall, most were hauling again 11 s after the first reopening, but the second reopened at 7:37, 23 s before the end. Silent, it shows. Radio brings home 65 ore on the mission's own seed, silent 97. Before the fix below, radio against silent by ore home came out ahead in 23 of 40 pairs, behind in 7 and even in 10; it has not been rerun.

**Shuffle's yield retreat, and working while yielding.** These figures include Shuffle's retreat from a head-on jam (`SHUFFLE.yield`: back off and hold for 5 to 10 s). At first a yielding worker took no turn at switching task, and its held-up clock lapsed while it backed off, so workers retreating from a jam in a narrow gap rarely turned to widening it: radio brought home 68.5 ore, the road was open 52% of the run, workers switched 80 times a run, and the check came out 20, 6 and 14. Now a yielding worker still weighs switching task (it takes no step toward a blockage while it yields), and its clock keeps running, since backing off is still being held up. Most of the extra switches are short bouts begun while yielding: about 30 a run, a median of 9 s each, about 5 units of rubble moved, which widen the gap. Stopping the clock during a yield instead removed most of them (101 switches) but also the gain (66.0 ore); counting only rubble within 3 cells changed nothing, since the canyon always has rubble that near. Before the retreat came in, at the same defaults, radio brought home 95.3 ore with the road open 60% of the run, silent 77.5, and the check came out 28, 2 and 10. The figures below, from before the retreat, are kept as measured.

Radio against silent, by ore home (within 5 counts as even), radio is ahead in 24 of 40 pairs, behind in 6, and too close to call in 10, and behind on the mission's own seed (58 against 76). Over the 40 seeds radio does what it promises: the crew starts digging 1.8 s sooner after a closure (4.0 s against 5.8 s), the road reopens 18 s sooner (85 s against 103 s), fewer are still digging after it reopens (3.0 against 4.8), and the crew brings home a third more ore in the 2 minutes after (32 against 24). Haulers are no more blocked after a reopening on the radio than silent (3.6 against 3.4 at a time). The mission's own seed is an exception: after the first closure the radio crew, all told at once that the way was clear, met in the freshly dug channel, and up to 12 haulers at a time waited there for two minutes while the silent crew, arriving one by one, got through. Under Shuffle the road was still shut at the end after 10 of 80 closures on the radio and 7 silent; under Priority, 2 and 7. Earlier the same day, with Shuffle on every mission but before diggers knew the spoil chambers and before held-up workers dug, ore home showed radio ahead in 19 of 40 pairs, behind in 13 and even in 8, while the time until the last worker went back to hauling after a reopening was shorter on the radio in 29 pairs, longer in 4 and even in 7 (77.7 s against 156.7 s on average).

These figures are from 2026-12-05, at Shuffle and gap 20%. Earlier the same day, at Priority and gap 30% and with workers held up behind rubble turning to digging (below), radio brought home 140.5 and silent 115.6, the road was open 60% of the run, workers switched 82 times, and the old check, radio against silent by ore, came out 35, 3 and 2, with 121 against 79 on the mission's own seed. Before workers held up turned to digging, radio brought home 140.7 and silent 113.3, with the same check, and 121 against 95 on the mission's own seed. They were first rerun the same day, when diggers came to know the spoil chambers from the survey of the rock ([digger-balance.md](digger-balance.md)). Just before that, when a digger knew only the open ground it had seen, no worker knew the spoil chambers: workers carried rubble to the mouth of the home chamber, dropped it on the tight ground beside it, and dug it up again, about 166 units a run. The fleet then brought home 94 ore with the road open 43% of the run; the check came out 26, 3 and 11, and even on the mission's own seed (18 ore each). The timings that follow were measured before that, and have not been rerun. Radio makes the crew turn to digging only a little sooner (6 s after a big fall against 8 s), and the road reopens about 7 s sooner. It shows most in the turn back: on radio the last digger is hauling again about 2 s after the road opens, silent about 10 s, since news of the way through reaches diggers before they find it themselves.

### Held up behind rubble

On Shuffle right of way, workers caught in the gap a smaller fall leaves could jam it for a long while: none was cut off, so none dug, and the way round a jam that Shuffle looks for does not exist in a gap two rows wide. 40 seeds, at the defaults otherwise, against the same rules with no urge from being held up (measured at Priority's old defaults otherwise, gap 30%):

| Right of way | Ore home | Road open | Switches per worker | Actions held up per worker | Own seed |
| --- | --- | --- | --- | --- | --- |
| Shuffle, before | 62.8 | 55% | 4.6 | 333 | 118 |
| Shuffle, held up counts | 92.2 | 59% | 7.2 | 124 | 118 |
| Priority, before | 140.7 | 61% | 4.5 | 7 | 121 |
| Priority, held up counts | 140.5 | 60% | 4.5 | 7 | 121 |

On Shuffle the crew brings home about half as much ore again, and spends about a third as long held up; each worker turns to digging about 1.6 more times a run. On Priority workers are almost never held up, so it barely changes. The mission's own seed jams only in the first minute, before anyone's urge passes its threshold, so it is unchanged on both. Shuffle still brings home well under Priority.

Every hold-up on this map was in the canyon, and nearly all with rubble in sight, since the only narrow places are the ones rubble makes. So the same rule without the rubble condition, an urge from being held up alone, played the same here (93.7 ore on Shuffle). It was dropped because on a map with narrow places in hard rock it would turn a held-up queue into diggers with nothing to dig.

Tried and dropped: a worker that had turned to digging kept its urge from being held up for as long as it saw rubble, with no fade. Workers held up briefly before a big fall carried that urge into digging at the closure, and after the road reopened kept digging the smaller falls, in the gap the haulers needed. On the mission's own seed that made a jam of about 900 held-up actions where there had been none, and the crew brought home 99 ore instead of 118.

### With rockfalls drawn each run (before)

5 or 6 falls a run, about 60% of them closing the road, and a quota of 125. 40 seeds (`studies/missions.study.ts`), with map snapshots on the radio and old rubble doubted:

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

**The earlier ore-home edge was small, about 4%.** Information is worth what it lets a worker do differently. On this map the canyon is the only road and every worker walks it all the time. So a silent worker finds a blockage within seconds anyway, and there is nothing to do with the news except start digging a little sooner. One closure a run gave that little to work with; with closures all run long it adds up (above).

**Trails do nothing here.** Scent leads an empty hauler toward ore, and every worker already knows where the ore is from the survey. Trails carry no news of rubble, so they play exactly like silent.

### What made radio lose before

Three things, in the execution rather than in the idea that sharing news should help:

1. **The shared map gave silent workers radio's news for free.** That is fixed by each worker's own map.
2. **Radio carried a call to dig, not news.** Each worker called out how much rubble it saw, and every listener's urge rose to the loudest call. That synchronized the crew: every worker dug at every fall, even ones haulers could squeeze past. Radio now carries only what changed, and the urge to dig comes only from what each worker meets itself: being cut off, or held up behind rubble.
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
