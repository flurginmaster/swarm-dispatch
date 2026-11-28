# What each mission teaches, and how the report checks it

The run report has a section, **What this mission teaches**. It states the mission's idea, then tests one claim against the run. The lessons live in `src/sim/lessons.ts`.

## How the check works

Each claim says one set of rules beats another on one measure. The report takes the rules the run started with and changes the one rule the claim is about, for example relay hops on Echo Canyon. It runs that on the same map and dice, so any difference comes from that rule. It then runs the pair again on 4 sets of new dice.

A single run is mostly the luck of the seed, so the check can come out three ways:

- **Shown:** the difference goes the way the claim says, by more than the measure's tolerance.
- **Went the other way:** it goes against the claim. The report says so, and says why that can happen.
- **Too close to call:** the difference is within tolerance.

The report never hides a run that went against the lesson.

## The claims, and the evidence for them

Each row is 40 pairs on new dice, starting from the mission's defaults; the last column is the mission's own seed. A test (`each claim holds over many dice`) checks every claim on the same 40 pairs, from both sides of the comparison. It asks that a claim be shown in at least 40% of pairs and more than twice as often as it goes against. Echo Canyon is the closest: on 16 pairs it once came out 8 shown, 4 against, which is why the test now uses 40.

| Mission | Claim | Measure (tolerance) | Shown | Against | Even | Own seed |
| --- | --- | --- | --- | --- | --- | --- |
| First Light | Scouts that can tell haulers what they found beat haulers alone | How the run ended (5% of quota) | 38 | 0 | 2 | Shown |
| Needle Field | Radio gets news of a find to a hauler sooner than a trail | Time from spotted to a hauler knowing (2 s) | 37 | 0 | 3 | Shown |
| The Gap | Stubborn agents wait more than agents with a rule for who goes first | Agent time spent waiting (3 points) | 40 | 0 | 0 | Shown |
| Running Dry | Radio gets the fleet onto the new deposits and does better than trails | How the run ended (5% of quota) | 32 | 1 | 7 | Shown |
| Echo Canyon | With relay hops, news of far finds spreads and the fleet does better | How the run ended (5% of quota) | 28 | 6 | 6 | Shown |
| Shifting Ground | By the end of the run, diggers have kept the short way open, where with no diggers it has closed | Share of the last third of the run open (5 points) | 39 | 1 | 0 | Shown (100% vs 0%) |
| All Hands | Workers that each judge the rubble for themselves bring home more ore than workers that all answer the same radio call | How the run ended (5% of quota) | 39 | 0 | 1 | Shown (lost with 114 vs won at 7:02) |

Free Play and Sandbox teach emergence on random maps. Their reports explain the idea but make no claim, since no single comparison stands for it.

## Shifting Ground: why the long view

Shifting Ground's first claim was "diggers keep the short way open for more of the run", over a 4-minute run. It went against the lesson on the mission's own seed (39% open with diggers, 100% without) and in 8 of 61 pairs. The trouble was the time scale: in 4 minutes a canyon with no diggers often has not filled yet, while diggers heaping rubble beside the road can spill it across.

Run for longer, the canyon with no diggers closes for good in every run. The old diggers only slowed that, because the rubble they moved stayed in the canyon. Now diggers can carry rubble out to open ground (the **Clear out** drop rule, the default), the map has two spoil chambers for it, and the run lasts 12 minutes. The claim is judged on the last third of the run: whether the crew kept up, not who was ahead early. See [digger-balance.md](digger-balance.md).

## Measures that did not work

For Running Dry and Echo Canyon, the first measure tried was how soon news reached a hauler. It showed nothing:

- **Running Dry:** some hauler hears of a new deposit within about 4 s under trails or radio.
- **Echo Canyon:** a hauler already deep in the canyon often hears a scout directly.

What radio and relay hops change is how many haulers hear, not how soon the first one does. The report does not record that yet, so those two missions are judged on how the run ended. This is a cruder measure, but it holds over many dice.
