# Agents that differ: speed and capacity variation

Every agent of a role used to be identical: same stride, same capacity, same rules. Real swarms are not like that, and agents now differ by default. This note records how, what the study found, and why it is on. Run it with `npm run study:variation`.

## How it works

`VARY` in `src/sim/sim.ts` holds three knobs. The defaults are speed ±20% and capacity ±20%, drawn once per agent. Set both spreads to 0 and no random draws are made for them, so every agent of a role is the same again.

- **`speed`**: a fraction. 0.2 means each action takes anywhere from 20% less to 20% more time than the role's stride, evenly. Time left over from a fractional wait carries into the next, so an agent's average pace is exact.
- **`capacity`**: a fraction, the same way, for how much an agent takes on a load. Loads are whole units, so 4 × 1.15 = 4.6 is rounded at random: 5 units 60% of the time, 4 the rest.
- **`per`**: `'agent'` draws once when the agent is made, so some agents are simply faster or stronger than others for the whole run. `'act'` draws again for every action (speed) and every load (capacity), so every agent is the same on average but uneven from moment to moment.

Runs stay repeatable: the draws come from the run's seeded random stream.

## Two traps: variation that changes the average

The first version of the study looked like variation mattered a lot. It did not; it was changing the averages.

1. **Varying speed is not the same as varying time.** Speed ±40%, drawn evenly, makes the average step about 6% *slower*, because time per step is stride ÷ speed and slow draws cost more than fast ones save. Needle Field's win rate fell from 90% to 62% for that reason alone. `VARY.speed` therefore varies the time per action evenly, which keeps the average trip as long as before.
2. **A capacity of 1 cannot vary evenly.** Haulers carry 1 ore. "1 ± 40%" can only mean sometimes carrying 2, since carrying nothing is no trip at all. That made haulers about 10% stronger, and Running Dry's win rate rose from 14% to 38%. So roles that carry 1 unit do not vary in capacity. Letting haulers vary would need ore in smaller units, for example capacity 5 with deposits five times larger.

Both are the same lesson. Randomness matters most where it passes through something non-linear (a division, a floor, a queue) and so shifts the mean, not where it averages out.

## Results

Each cell is the mission's own seed plus 40 more (41 runs), with Echo Canyon at its current quota (64 ore in 170 s). "Both ±20%, per agent" is the default. Missions with a quota show the share of runs won; Shifting Ground, an experiment, shows how often the road was open.

Every figure in the table predates per-agent maps (see [world-models.md](world-models.md)): agents then planned routes on a map shared by the fleet, and Echo Canyon ran 170 s (it is now 190 s). The table also predates Shuffle becoming the default and The Gap's thinner wall and sustained yielding. In particular, its old 0% Gap row is not a current result. The Shifting Ground figures are from its earlier form too: 4-minute runs, 4 diggers heaping rubble, and no spoil chambers. It is now a 12-minute run with 6 diggers clearing rubble out; see [digger-balance.md](digger-balance.md) for its current numbers.

| Mission | All alike | Speed ±20%, per agent | Speed ±40%, per agent | Speed ±40%, per action | Both ±20%, per agent | Capacity only (noise check) |
| --- | --- | --- | --- | --- | --- | --- |
| First Light | 7% | 12% | 15% | 12% | 2% | 0% |
| Needle Field | 90% | 95% | 100% | 88% | 90% | 95% |
| The Gap | 0% | 0% | 0% | 0% | 0% | 0% |
| Running Dry | 20% | 7% | 17% | 12% | 29% | 20% |
| Echo Canyon | 20% | 12% | 34% | 22% | 24% | 15% |
| Shifting Ground (road open) | 85% | 84% | 85% | 88% | 85% | 87% |
| Free Play | 100% | 100% | 100% | 100% | 100% | 100% |
| Sandbox | 98% | 100% | 100% | 100% | 100% | 100% |

The last column is the key to reading the rest. Capacity variation only touches diggers, and only Shifting Ground has diggers, yet the other missions still move (First Light 7% → 0%, Echo Canyon 20% → 15%). The only thing that changed for them is that a few extra random numbers were drawn, which reshuffles every run. That is the noise: about ±10 points on a win rate at 41 runs, more on missions balanced on a knife-edge like Echo Canyon.

Against that noise, no setting shows a consistent effect. Echo Canyon at speed ±20% (12%) and ±40% (34%) move in opposite directions. The table's waiting figures, including the old 31% on The Gap, belong to the earlier policy and map.

### The Gap with the current layout and Shuffle

The following probe used the one-cell wall, sustained yielding, and the same 40 seeds plus the mission's own seed (41 runs total). Variation changed how often the fleet met its quota, but not the average time agents spent waiting:

| Variation | Wins | Mean ore | Mean agent time waiting | Own seed |
|---|---:|---:|---:|---|
| All alike | 56.1% | 37.9 | 18.7% | 40 ore, win |
| Speed ±20%, per agent | 39.0% | 37.5 | 18.7% | 40 ore, win |
| Speed ±40%, per agent | 41.5% | 37.1 | 19.5% | 40 ore, win |
| Speed ±40%, per action | 43.9% | 36.9 | 18.4% | 31 ore, loss |
| Both ±20%, per agent | 51.2% | 37.7 | 18.1% | 40 ore, win |
| Capacity ±20%, per agent | 36.6% | 36.8 | 17.9% | 32 ore, loss |

This is not evidence that variation improves traffic flow: waiting stayed within a narrow band while wins varied. Priority remains the more reliable way through the gap.

## What it shows

1. **Variation that keeps the average changes little here.** Agents mostly travel alone or in loose streams, and the map's bottlenecks are short. Where slow agents would matter most, a long single-file corridor where everyone behind waits for the slowest, the game has few.
2. **It shifts the premise more than the numbers.** With identical agents, two agents in the same situation always do the same thing, and synchronised behaviour (convoys, everyone arriving at once) is partly an artefact of identical clocks. Varied agents break that lockstep. That is closer to real swarms, and it makes "the swarm did this" a claim about the rules rather than about clockwork timing.
3. **Fixed traits and moment-to-moment noise are different experiments.** Per-agent variation is diversity: there really is a fastest hauler, and over a run its differences add up. Per-action variation is noise: it averages away within a trip or two. For the game, per-agent is the more interesting one, since a player could see it (a quick hauler overtaking a slow one) and future rules could exploit it, for example faster agents taking longer routes.
4. **It makes single runs harder to read, not easier.** Every mission's outcome already depends heavily on the seed. More randomness does not change that much, but it does mean any balance claim needs many seeds, as `CLAUDE.md` already asks.

## Haulers picking a deposit

Separate from `VARY`, silent haulers (no radio) now pick a deposit at random, nearer ones more likely: odds proportional to (1 / walk from base) ^ `HAUL.pull`. They used to all pick the nearest, so on Shifting Ground every hauler worked the same deposit in one long line, and the central deposit, four steps farther, was never touched.

Shifting Ground, mission seed plus 40 more (41 runs), agents varying as by default:

| Deposit pull | Ore | Road open | Ore from the busiest deposit |
| --- | --- | --- | --- |
| 0 (any deposit equally) | 81.8 | 86% | 38% |
| 1 | 81.7 | 84% | 39% |
| **4 (default)** | **82.1** | **85%** | **41%** |
| 16 | 84.2 | 88% | 49% |
| 1000 (always the nearest, as before) | 81.3 | 86% | 75% |

Ore and the road are unchanged within noise; the work is now spread over all three deposits instead of one. Radio missions still pick the nearest deposit they have not heard is crowded.

Whatever it picked, a hauler on its way that sees ore switches to the nearest deposit in sight (`HAUL.sight`), unless with radio it has heard that deposit is crowded. Ore it can see beats ore it heard of or worked before, so a hauler no longer walks through one deposit to reach another. The figures above predate this rule; it left every mission lesson and the Shifting Ground balance unchanged within noise (see [lessons.md](lessons.md) and [digger-balance.md](digger-balance.md)).

## Why it is on by default

Real agents are never identical copies, and a fleet of clones on identical clocks is a poor model of a swarm: whatever it does in lockstep is clockwork, not emergence. The study above shows variation at this size does not change the averages much, which is the point. The swarm's behaviour should not depend on every agent being the same.

Turning it on reshuffled every mission's own seed, the run a player sees first. Each was checked:

- **Echo Canyon** changed most. With 60 ore in 175 s, the default rules (no relay hops) won on the mission's own seed, so the lesson was lost. The quota is now 64 ore in 170 s. On its own seed the default rules fall 1 ore short and one relay hop wins with 15 s to spare. Over 60 other seeds, the default rules win 20% and one hop wins 68%.
- **Running Dry**'s radio test asked for 18 wins out of 20 at range 12. Over 100 seeds that setting wins 87% with variation and 82% without, so the bar was sitting on the true rate. It now asks for 75% over 40 seeds.
- **Shifting Ground**'s own seed has the road open 39% of the time (it was 43%), against about 85% on average. Diggers that ignore the worn path no longer leave the road worse off on average (88% open against 87%, over 121 runs). They were only 2 points worse without variation either, so the test no longer claims it.
- The other missions keep their own-seed outcome.

The inspector shows how a selected agent compares with its role ("8% slower per step than a typical scout"), so a player can see that agents differ.
