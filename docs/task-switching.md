# All Hands: workers that switch task

All Hands is the first mission at complexity rank 5. Every agent is a **worker**. It hauls ore, and it can also dig. Nobody assigns jobs. Each worker decides for itself, by a response threshold, the way social insects split work between tasks.

The code is `switchTask` in `src/sim/sim.ts`. The tunables are `TASK`. The player sets the threshold, its spread and the gap. The balance study is `npm run study:switching` (`studies/switching.study.ts`), which takes about 10 s per setting over 12 seeds.

## The rule each worker follows

**The urge to dig.** Every worker carries an urge to dig. On each of its turns, the urge moves 10% of the way (`TASK.rate`) toward what the worker is meeting right now:

- **Rubble in the way.** This is rubble in ground where the rock closes in, within the worker's sight. Each unit counts 1. A rockfall leaves 15 units in a cell. Rubble out in open ground, such as the spoil heaps, is in nobody's way, so it does not count.
- **Being cut off.** This adds 60 (`TASK.cut`). A worker is cut off when it carries ore and has no way home, or when it knows of ore but has no way to any of it. It judges this from the ground the fleet has seen.
- **With radio, the loudest call it hears.** Each worker calls out how much rubble in the way it sees. A listener reacts to the biggest call in range, if that is bigger than what it sees itself.

**Its own threshold.** This is the player's threshold, moved up or down by the worker's own temper, which is drawn once. The player's spread sets how far it can move.

**Switching.** A worker starts digging once its urge passes its threshold. It goes back to hauling once the urge falls the gap below its threshold. It always finishes what it is doing first:
- an empty worker switches at once;
- a loaded worker keeps hauling unless it is cut off from home, in which case it digs and keeps the ore;
- a digger empties its load before going back.

While digging, a worker moves and sees like a digger and follows the Clear out drop rule. On the map it is a tan square. It keeps its label, W and a number, whichever task it is on.

## The mission

**The map.** It is Shifting Ground's map without the long way round. The canyon is the only road to the ore, so while it is shut, no ore comes home.

**Rubble.** Background cave-ins come at 1 a minute. Three rockfalls are scripted:

| Time | Where | Effect |
| --- | --- | --- |
| 1:00 | x 36–38 | leaves a gap two cells wide |
| 3:20 | x 24–25 | closes the road |
| 5:40 | x 40–42 | leaves a gap |

**The fleet.** There are 18 slots, all workers. The quota is 160 ore in 8 minutes.

**Defaults.** Radio is on by default, with threshold 40, spread 50% and gap 50%. Telling everyone feels like the obvious help, and it is the thing to unlearn here.

## What the study found

12 seeds per row unless marked, with the falls described above. These runs were made before the quota was set, so each ran the full 8 minutes. "Most digging at once" is the peak number of workers digging in the 90 s after a fall, averaged over the three falls. "Time to an open road" is averaged over the three falls too. A fall that leaves a gap counts as about 1 s, so most of that time is the closing fall.

### Each worker judging for itself (silent)

The threshold level is the strongest control by far. A threshold too high leaves the road shut, because nobody's urge gets there until workers have been cut off for a long time.

| Threshold, spread | Ore home | Road open | Most digging at once after a fall | Time to an open road after a fall |
| --- | --- | --- | --- | --- |
| 40, 0 | 189 ± 7 | 87% | 9.5 | 21 s |
| 40, 0.5 | 190 ± 6 | 88% | 8.8 | 20 s |
| 40, 0.8 | 175 ± 12 | 84% | 8.2 | 26 s |
| 80, 0 | 149 ± 31 | 66% | 4.7 | 62 s |
| 80, 0.5 | 154 ± 34 | 69% | 5.2 | 59 s |
| 120, 0 | 119 ± 29 | 51% | 1.9 | 112 s |
| 120, 0.8 | 130 ± 36 | 57% | 3.8 | 95 s |
| 160, 0 | 101 ± 3 | 41% | 0.6 | 141 s |
| 160, 0.8 | 119 ± 26 | 51% | 2.7 | 110 s |

**Spread does not matter when the average threshold is right.** At 40, a wide spread does slightly worse: the keenest workers dig at every small cave-in.

**The thresholds are not what staggers the response.** Each worker meets different rubble at a different moment, and that already does the staggering. A fall that leaves a gap draws a few diggers, and a closed road draws everyone, even with identical thresholds. The variation comes from the environment, not the agents.

**Spread is insurance when the average is set too high.** At 120 and 160, a wide spread brings home more ore, 11 and 18 more. The few workers with low thresholds still turn out when nobody else would. Over 24 seeds at threshold 80, a 160-ore quota was reached in 7 runs with no spread and 16 with spread 0.5.

**The gap barely matters.** The urge already builds and fades over a few seconds, which is a kind of hysteresis in itself. With no gap, workers switch about 5 times each over the run, against 3 with a gap of 50%. Ore is the same within noise. In an early version where the urge dropped sharply on switching, a missing gap made workers flip back and forth more than 300 times each. A gap matters when the stimulus is jumpy.

### Radio: everyone hears the same call

24 seeds, quota 160:

| Setting | Ore home | Runs reaching 160 | Most digging at once after a fall |
| --- | --- | --- | --- |
| Silent, threshold 40, spread 0.5 | 187 ± 9 | 24 of 24 | 9.0 of 18 |
| Radio, threshold 40, spread 0.5 | 112 ± 11 | 0 of 24 | 15.0 of 15 |
| Radio, threshold 20, spread 0 | 109 ± 16 | 0 of 24 | 15.0 of 15 |
| Radio, threshold 80, spread 0.8 | 111 ± 18 | 0 of 24 | 12.5 of 15 |

On radio, every worker hears the loudest call, so every worker answers every rockfall, including the ones the haulers could have squeezed past, and hauling stops. Spread cannot fix this at a threshold of 40. The call, about 150 units at the face of a fall, is far above every worker's threshold however they are spread.

**Radio also costs 3 slots.** To separate the call from the head count, the study ran silent with the same 15 workers. It brought home 142 ± 12 ore, against 112 ± 11 on radio. About 30 ore of the 75 lost is the call itself. The rest is the 3 workers radio costs, and losing them hurts more than their share, because fewer hands are left to haul while the others dig.

The run report checks the claim "workers that each judge the rubble for themselves bring home more ore than workers that all answer the same radio call". It was shown in 39 of 40 pairs and went against it in none ([lessons.md](lessons.md)).

## What this says about the framework

The plan for this mission expected the spread of thresholds to carry the lesson. With one shared threshold, a crew should overshoot and oscillate; with thresholds that differ, its response should be graded. That only happens when the stimulus is shared. Here, the stimulus is shared only when the workers are connected by radio. When each worker senses for itself, the environment hands each one a different stimulus, and the response is graded without any variation in the agents.

So the lesson is about connectivity and agent structure together:
- more connectivity synchronized the crew and made it worse;
- variation in the agents matters most when their sensing is shared, or when the rule is badly tuned.

## Ideas not yet tried

- **A response that is probabilistic, as in Bonabeau's model,** rather than a sharp threshold.
- **Thresholds that learn.** A worker that digs grows keener, which leads to specialists.
- **A quorum rule.** Switch only once enough workers in sight are already digging. This would be a cue from others' work rather than a call.
- **A stimulus shared without radio.** For example, every worker senses how much longer the road has become, to see whether spread then carries the response.
