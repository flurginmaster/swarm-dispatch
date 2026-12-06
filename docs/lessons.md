# What each mission teaches, and how the report checks it

The run report has a section, **What this mission teaches**. It states the mission's idea, then tests one claim against the run. The lessons live in `src/sim/lessons.ts`.

## How the check works

Each claim says one set of rules beats another on one measure. The report takes the rules the run started with and changes the setting or settings named in the comparison, for example the beacon count on Echo Canyon. It runs that on the same map and dice, so any difference comes from those changes. It then runs the pair again on 4 sets of new dice.

A single run is mostly the luck of the seed, so the check can come out three ways:

- **Shown:** the difference goes the way the claim says, by more than the measure's tolerance.
- **Went the other way:** it goes against the claim. The report says so, and says why that can happen.
- **Too close to call:** the difference is within tolerance.

The report never hides a run that went against the lesson.

## The claims, and the evidence for them

Each row is 40 pairs on new dice, starting from the mission's defaults; the last column is the mission's own seed. The test (`each claim holds over many dice`) checks every claim on the same 40 pairs, from both sides. A claim must be shown in at least 40% of pairs and more than twice as often as it goes against. These results are the latest rerun of `studies/missions.study.ts`, after Shuffle became the default, The Gap got sustained yielding and a thinner wall, and Echo Canyon began with four beacons. All Hands is checked on the run itself, with no second run: whether the crew turned to digging after each closure and back to hauling once the road reopened. For it "against" means not shown, and "even" that the road was still shut at the end, or reopened in the last 30 s, so the run could not tell; the test asks that the mission's own seed never go against it. Its old claim, radio against silent, was about communication, and on some dice it went the other way while the crew switched and switched back as taught. See [task-switching.md](task-switching.md) and [world-models.md](world-models.md) for the mission changes, and [rival-fleets.md](rival-fleets.md) for the separate Contested Ground studies. Boom and Bust is checked in 8 pairs from each side by the test suite; its full 40-pair sensitivity study is in [growth.md](growth.md). Evolution, like All Hands, is checked on the run itself, on 40 new seeds and its own: "against" means the colony never turned mostly heavy, or hardly turned back; "even" that the near ore never faded, the run ended too soon after the fade, or the colony turned only partway. See [evolution.md](evolution.md).

| Mission | Claim | Measure (tolerance) | Shown | Against | Even | Own seed |
| --- | --- | --- | --- | --- | --- | --- |
| First Light | Scouts that can tell haulers what they found beat haulers alone | How the run ended (5% of quota) | 38 | 0 | 2 | Shown (lost with 34 of 38 vs won at 1:19) |
| Needle Field | Radio gets news of a find to a hauler sooner than a trail | Time from spotted to a hauler knowing (2 s) | 38 | 0 | 2 | Shown (11 s vs 6 s) |
| The Gap | Priority clears the gap more reliably than Shuffle | Agent time spent waiting (3 points) | 40 | 0 | 0 | Shown (16% vs 2%) |
| Running Dry | Radio gets the fleet onto the new deposits and does better than trails | How the run ended (5% of quota) | 31 | 0 | 9 | Even (won at 2:09 vs won at 2:07) |
| Echo Canyon | With beacons to relay it, news of the far finds reaches the fleet, and it does better than without | How the run ended (5% of quota) | 38 | 1 | 1 | Shown (won at 2:13 vs lost with 57 of 64) |
| Shifting Ground | By the end of the run, diggers have kept the short way open, where with no diggers it has closed | Share of the last third of the run open (5 points) | 38 | 1 | 1 | Shown (100% vs 0%) |
| All Hands | When a rockfall closes the road, the crew turns to digging, each worker by its own threshold, and goes back to hauling once the road reopens | Observed in the run itself: at least half the crew digging after each closure, and digging down to a quarter of that once the road reopens | 29 | 0 | 11 | Could not tell (all 18 dug after each fall; the second closure reopened 23 s before the end) |
| Common Picture | One picture for the whole fleet, even one read only at base, does better than radio news passed between peers | How the run ended (5% of quota) | 30 | 1 | 9 | Even (lost with 101 of 118 vs lost with 101 of 118) |
| Contested Ground | Between two otherwise equal fleets, the one whose guards knock loads loose takes the larger share of the field | Your share of the field (3 points) | 40 | 0 | 0 | Shown (31% against a hostile rival vs 45% against a passive one) |
| Boom and Bust | A colony held to 40 agents brings home more ore than one that grows as big as its store allows | Ore home (30 ore) | 40 | 0 | 0 | Shown (1452 vs 1620 ore home) |
| Evolution | While the ore near base is plentiful the colony turns heavy, and once it runs short the colony turns light | Observed in the run itself: a mean hauler type of at least 1.8 (of 3) while the near ore lasts, and at least 0.75 lower by the last minute | 40 | 0 | 0 | Shown (mean type 2.4 by 2:59, light haulers ahead from 7:00, 0.4 at the end) |

Boom and Bust runs 25 minutes with up to 150 agents, so the test checks it apart (`each growth claim holds`), on 8 pairs from each side and the mission's own seed, and asks that none go against it. Its row is from `studies/boom.study.ts`, which also comes out 40 shown, 0 against, 0 even from the other side (a colony held to 40 against one that may grow to 150). See [growth.md](growth.md).

Free Play and Sandbox teach emergence on random maps. Their reports explain the idea but make no claim, since no single comparison stands for it.

## Shifting Ground: why the long view

Shifting Ground's first claim was "diggers keep the short way open for more of the run", over a 4-minute run. It went against the lesson on the mission's own seed (39% open with diggers, 100% without) and in 8 of 61 pairs. The trouble was the time scale: in 4 minutes a canyon with no diggers often has not filled yet, while diggers heaping rubble beside the road can spill it across.

Run for longer, the canyon with no diggers closes for good in every run. The old diggers only slowed that, because the rubble they moved stayed in the canyon. Now diggers can carry rubble out to open ground (the **Clear out** drop rule, the default), the map has two spoil chambers for it, and the run lasts 12 minutes. The claim is judged on the last third of the run: whether the crew kept up, not who was ahead early. See [digger-balance.md](digger-balance.md).

## Measures that did not work

For Running Dry and Echo Canyon, the first measure tried was how soon news reached a hauler. It showed nothing:

- **Running Dry:** some hauler hears of a new deposit within about 4 s under trails or radio.
- **Echo Canyon:** a hauler already deep in the canyon often hears a scout directly.

What radio and relay hops change is how many haulers hear, not how soon the first one does. The report does not record that yet, so those two missions are judged on how the run ended. This is a cruder measure, but it holds over many dice.
