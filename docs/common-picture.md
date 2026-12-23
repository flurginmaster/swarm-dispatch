# Common Picture: a board at base

Common Picture is the mission about **shared situational awareness**: one picture of the world that the whole fleet writes to and reads from. It is step 3 of [world-models.md](world-models.md). Everywhere else each agent knows only what it was told before the run, what it has seen, and what reached it by a signal. Here the mission offers one more signal: a board at base.

## The board

The board (`Sim.picture` in `src/sim/sim.ts`) is a store at base. It holds what anyone has uploaded about each cell (open, rock or rubble, with when that was learned) and about each deposit (ore or none, with when).

- **Linked.** An agent can reach the board only while it is linked to it. The player picks the link:
  - **No board** (`board: 'none'`). Agents work on their own map and radio news, as on every other mission.
  - **At base** (`'base'`, free). An agent syncs whenever it stands at base.
  - **Live link** (`'live'`, 3 fleet slots). An agent also syncs once a second (on its radio beat) while it is within 18 cells of base, drawn as a dashed ring on the map.
- **Syncing** (`syncBoard`): the agent uploads every cell and deposit it knows more recently than the board does, then downloads everything the board knows more recently than it does. Newer wins, cell by cell, as with radio news.
- **What it reads is second-hand.** A downloaded cell is marked heard (`Mind.heard` 1), so the agent's own eyes win over it, rubble on it is doubted after 45 s like radio news, and scouts treat it as ground already covered. Cells an agent has come to doubt are not uploaded.
- **Scouts carry finds home.** With a board and no trails, a scout that spots ore nobody told it of walks back until it is linked, uploads it, and goes back to exploring.
- **Haulers come back to read it.** A hauler with no ore to go to that has not synced for 30 s heads home (or into the link's reach) to read the board.
- **Radio still works alongside it.** Board news is not relayed on the radio unless relay hops allow it.

**Classification.** The board is a signal, through a central store: uploading is done only to inform, and the board is not the task environment, so nothing about it is stigmergic. It has no good counterpart in a natural swarm, and the mission brief says so. See [ontology.md](ontology.md).

## The map

A medium map with the base in the middle, ringed by broken ridges with gaps, so routes matter as much as where the ore is. Four small deposits (10 ore each) lie near base and run out early. Four bigger ones (22 each) surface in the far corners at 20, 45, 70 and 95 s, all outside the live link's reach. The run lasts 180 s, the budget is 18 slots, and scouts and haulers are the only roles.

## Results

40 seeds (`studies/picture.study.ts`, quota 118), 3 scouts, radio range 12, no relay hops, after the far deposits were brought forward (below):

| Board | Comm | Runs reaching 118 | Average ore | Seconds between an agent's syncs | Own seed |
| --- | --- | --- | --- | --- | --- |
| None | Silent | 0 of 40 | 104.2 | | lose, 109 |
| None | Radio (defaults) | 6 of 40 | 112.2 | | lose, 116 |
| At base | Silent | 38 of 40 | 117.9 | 4.7 | win |
| At base | Radio | 11 of 40 | 114.7 | 4.8 | lose, 117 |
| Live link | Silent | 36 of 40 | 117.7 | 1.4 | win |

What it shows:

- **One picture beats peer news.** A board read only at base, and no radio, wins 38 runs in 40 against 6 for radio between peers.
- **Most of radio's handicap is its price.** Radio takes 3 slots, so the fleet has 12 haulers instead of 15. News reaches haulers about as fast either way (see the next section).
- **Freshness is not worth much here.** A live link syncs agents every 1.4 s instead of 4.7 s, but costs 3 slots, and wins about as often as the free board at base (36 against 38). Haulers come home after every load anyway, and the far finds lie outside the link's reach, so a scout still walks most of the way home. A map where agents stay out longer, or finds lie inside the ring, would value the link more.
- **Board and radio together** do worse than the board alone: radio takes 3 slots and adds little once everyone shares one picture.
- **Silent, with no board,** a scout's find reaches no one: 0 wins.

**The check from other setups.** The run report compares a player's opening rules with the other side of the claim, so the side depends on the setup (`other` in `src/sim/lessons.ts`). Over the same 40 pairs:

| Player's rules | Compared with | Shown | Against |
| --- | --- | --- | --- |
| No board, radio (defaults) | A board read at base, and no radio | 35 | 0 |
| No board, silent | A board read at base, and no radio | 39 | 0 |
| No board, trails | A board read at base, and no radio | 40 | 0 |
| Board at base, no radio | No board, radio between peers | 35 | 0 |
| Live link, no radio | No board, radio between peers | 30 | 2 |
| Board at base, and radio | The same board, and no radio | 36 | 0 |
| Live link, and radio | The same board, and no radio | 40 | 0 |

With a board and radio both, the check asks whether radio still adds anything once everyone shares one picture. It does not, and it costs slots, so the same board with no radio, its slots back as haulers, gets to 118 ore home sooner. The report shows that comparison's own claim in place of the mission's (`Side.claim`): "Once the fleet shares one picture, radio news between peers adds nothing: the same board with no radio, its fleet slots back as haulers, gets the fleet to its quota sooner." It used to show the mission's claim, which does not describe this comparison. Board and radio against radio alone would be no test of the claim: the board's cost and radio's together leave too few haulers. On the 40 pairs and the mission's own seed (December 22), a board read at base and radio against radio alone came out 14 as claimed, 4 against, 23 too close; a live link and radio, 0 as claimed, 33 against, 8 too close.

## When the far deposits surface (11 December)

The far deposits used to surface at 30, 60, 90 and 120 s. By then the fleet had often mined everything already out, so for 8 to 12 s of the run there was no ore anywhere and haulers could only wander. With a quota of 118 out of 128 that time could not be made up: radio won no run in 100, and the board alone only 30. They now surface at 20, 45, 70 and 95 s. Over 100 seeds:

| | Seconds with no ore anywhere, before | After | Wins, before | After |
| --- | --- | --- | --- | --- |
| No board, silent | 8.1 | 1.0 | 0 | 2 |
| No board, radio | 10.1 | 0.7 | 0 | 15 |
| Board at base, no radio | 12.1 | 2.5 | 30 | 94 |
| Board at base, and radio | 10.3 | 0.7 | 1 | 35 |

Bringing them forward further (15, 35, 55 and 75 s) left no empty time at all, but radio then won about half its runs and the board all of them, so the board's lead showed less.

**The gap was not why radio did worse.** Before the change, giving radio away free raised it from 0 wins to 18 and from 105.7 to 112.4 ore, close to the board's 113.6; taking 3 slots from the board fleet brought it down to 0 wins and 107.5 ore.

The doc that planned this mission guessed that on a map that changes, a board synced only at base would lose to radio because its picture is older. On this map it does not: haulers return to base so often that the board is seldom far behind, while radio's range leaves most of the fleet out of earshot of any one find. The claim was set to what the runs show.

## Still open

- **Herding.** Everyone reading the same picture could head for the same deposit. Silent haulers pick among known deposits at random, nearer ones more likely, so it does not show here; radio haulers also hear where others are heading. A board that also carried where haulers are heading would be the shared-picture version of that.
- **Losing the link.** Out past the live link's ring agents act on what they last read. A mission with ore inside and outside the ring would show that.
- Rival fleets, or a board that can be wrong, would take the mission to rank 5.
