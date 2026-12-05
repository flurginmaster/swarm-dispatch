# What each mission teaches, and how the report checks it

The run report has a section, **What this mission teaches**. It states the mission's idea, then tests one claim against the run. The lessons live in `src/sim/lessons.ts`.

## How the check works

Each claim says one set of rules beats another on one measure. The report takes the rules the run started with and changes the one rule the claim is about, for example beacons on Echo Canyon. It runs that on the same map and dice, so any difference comes from that rule. It then runs the pair again on 4 sets of new dice.

A single run is mostly the luck of the seed, so the check can come out three ways:

- **Shown:** the difference goes the way the claim says, by more than the measure's tolerance.
- **Went the other way:** it goes against the claim. The report says so, and says why that can happen.
- **Too close to call:** the difference is within tolerance.

The report never hides a run that went against the lesson.

## The claims, and the evidence for them

Each row is 40 pairs on new dice, starting from the mission's defaults; the last column is the mission's own seed. A test (`each claim holds over many dice`) checks every claim on the same 40 pairs, from both sides of the comparison. It asks that a claim be shown in at least 40% of pairs and more than twice as often as it goes against. The figures are from `studies/missions.study.ts`, last rerun when Common Picture was added, after radio began to carry maps and agents to doubt old rubble ([world-models.md](world-models.md)); every other mission came out as before. See [common-picture.md](common-picture.md) for Common Picture. Rerun again when agents on Shuffle right of way began to give up on jammed paths: only Needle Field, which opens on Shuffle, moved (36 shown, 1 against, 3 even before). Rerun when Contested Ground was added, and again when its stuck harvesters were fixed and Shuffle agents began to step aside at once: every other mission came out as before. Contested Ground was rerun once more when its rival became a fleet of its own (26 shown, 1 against, 13 even before), again when the rival began to play by the player's rules (20 shown, 2 against, 18 even before), and once more when the fleets were made equal but for the rival's guards, and the mission became an experiment judged by share of the field ([rival-fleets.md](rival-fleets.md)). See [rival-fleets.md](rival-fleets.md) for Contested Ground. All Hands was the closest, with most of its pairs too close to call, until its rockfalls were drawn afresh each run and began closing the road from the first minute on ([task-switching.md](task-switching.md)). It is now an experiment with two big rockfalls that close the road and smaller ones that do not, judged by ore home over the full run (35 shown, 2 against, 3 even before, judged by how the run ended at a quota of 125). Every mission was rerun on 2026-12-02, when agents stopped sharing cells (only a loaded hauler under Priority still passes an empty agent), unloading at base reached the ring around the pad, beacons were set out only in the open, and Needle Field's time went from 105 s to 100 s to keep a silent fleet from winning. The figures before were: First Light 40/0/0, Needle Field 35/1/4, Running Dry 35/0/5, Echo Canyon 37/0/3, Shifting Ground 39/0/1, All Hands 33/1/6, Common Picture 27/3/10, Contested Ground 40/0/0 (38% vs 50% on its own seed). Common Picture's claim is the weakest now; it still passes the test. Shifting Ground and All Hands were rerun on 2026-12-05, when diggers came to know open ground from the survey of the rock and stopped dropping rubble on tight ground they would only dig again ([digger-balance.md](digger-balance.md)). Just before that, when diggers knew only open ground they had seen, they stood at 35/0/5 and 26/3/11 (All Hands even on its own seed). All Hands was rerun again the same day, when workers held up behind rubble began to turn to digging ([task-switching.md](task-switching.md)): the check came out the same, and on its own seed radio's lead widened from 121 against 95. Later that day All Hands moved to Shuffle right of way and a gap of 20%, and its check became one made on the run itself, with no second run: whether the crew turned to digging after each closure and back once the road reopened. For it "against" means not shown, and "even" that the road was still shut at the end, so the run could not tell. The old claim, radio against silent by ore home, came out 24, 6 and 10 at the new defaults, against on the mission's own seed (58 vs 76) while the crew switched and switched back as taught ([task-switching.md](task-switching.md)). Echo Canyon once came out 8 shown, 4 against on 16 pairs, which is why the test uses 40. Its claim was about relay hops until beacons were set out at the start and each agent type got its own radio; it is now about beacons ([beacons.md](beacons.md)), and was 28 shown, 3 against, 9 even as a relay-hops claim.

| Mission | Claim | Measure (tolerance) | Shown | Against | Even | Own seed |
| --- | --- | --- | --- | --- | --- | --- |
| First Light | Scouts that can tell haulers what they found beat haulers alone | How the run ended (5% of quota) | 38 | 0 | 2 | Shown |
| Needle Field | Radio gets news of a find to a hauler sooner than a trail | Time from spotted to a hauler knowing (2 s) | 38 | 0 | 2 | Shown |
| The Gap | Stubborn agents wait more than agents with a rule for who goes first | Agent time spent waiting (3 points) | 40 | 0 | 0 | Shown |
| Running Dry | Radio gets the fleet onto the new deposits and does better than trails | How the run ended (5% of quota) | 34 | 0 | 6 | Shown |
| Echo Canyon | With beacons to relay it, news of the far finds reaches the fleet, and it does better than without | How the run ended (5% of quota) | 36 | 2 | 2 | Shown (won at 2:21 vs lost with 63 of 64) |
| Shifting Ground | By the end of the run, diggers have kept the short way open, where with no diggers it has closed | Share of the last third of the run open (5 points) | 39 | 0 | 1 | Shown (100% vs 0%) |
| All Hands | When a rockfall closes the road, the crew turns to digging, each worker by its own threshold, and goes back to hauling once the road reopens | Observed in the run itself: at least half the crew digging after each closure, and digging down to a quarter of that once the road reopens | 28 | 2 | 10 | Shown (all 18 dug after each fall; most hauling again 10 s after each reopening) |
| Common Picture | One picture for the whole fleet, even one read only at base, does better than radio news passed between peers | How the run ended (5% of quota) | 20 | 7 | 13 | Shown (lost with 110 of 118 vs won at 2:37) |
| Contested Ground | Between two otherwise equal fleets, the one whose guards knock loads loose takes the larger share of the field | Your share of the field (3 points) | 40 | 0 | 0 | Shown (31% against a hostile rival vs 48% against a passive one) |
| Boom and Bust | A colony held to 40 agents brings home more ore than one that grows as big as its store allows | Ore home (30 ore) | 40 | 0 | 0 | Shown (1381 vs 1587 ore home) |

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
