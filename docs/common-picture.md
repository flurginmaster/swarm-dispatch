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

A medium map with the base in the middle, ringed by broken ridges with gaps, so routes matter as much as where the ore is. Four small deposits (10 ore each) lie near base and run out early. Four bigger ones (22 each) surface in the far corners at 30, 60, 90 and 120 s, all outside the live link's reach. The run lasts 180 s, the budget is 18 slots, and scouts and haulers are the only roles.

## Results

These figures are from when the mission was built. The lesson check has been recounted since, under the current rules; [lessons.md](lessons.md) has the latest count.

40 seeds (`studies/picture.study.ts`, quota 118), 3 scouts, radio range 12, no relay hops:

| Board | Comm | Runs reaching 118 | Average ore | Seconds between an agent's syncs | Own seed |
| --- | --- | --- | --- | --- | --- |
| None | Silent | 0 of 40 | 94.7 | | lose, 89 |
| None | Radio (defaults) | 9 of 40 | 112.9 | | lose, 110 |
| At base | Silent | 30 of 40 | 116.8 | 6.2 | win |
| At base | Radio | 25 of 40 | 116.3 | 5.9 | win |
| Live link | Silent | 26 of 40 | 116.2 | 1.4 | lose, 112 |

What it shows:

- **One picture beats peer news.** A board read only at base, and no radio, wins 30 runs in 40 against 9 for radio between peers. On radio each agent knows a different part of the map: only those in range of a find hear of it. On the board every hauler that comes home learns of every find anyone has uploaded, and of the way there.
- **The lesson check** (`studies/missions.study.ts`, the run report's own check, at the defaults against a board read at base with no radio) shows the claim in 27 of 40 pairs, goes against it in 3, and is too close to call in 10. On the mission's own seed it is shown: radio loses with 110 of 118, the board wins at 2:45.
- **Freshness is not worth much here.** A live link syncs agents every 1.4 s instead of 6.2 s, but costs 3 slots, and comes out even with the free board at base (wins 26 against 30; check pairs 10 for live, 13 against, at quota 120). Haulers come home after every load anyway, and the far finds lie outside the link's reach, so a scout still walks most of the way home. A map where agents stay out longer, or finds lie inside the ring, would value the link more.
- **Board and radio together** do no better than the board alone: radio takes 3 slots and adds little once everyone shares one picture.
- **Silent, with no board,** a scout's find reaches no one: 0 wins.

**The check from other setups.** The run report compares a player's opening rules with the other side of the claim, so the side depends on the setup (`other` in `src/sim/lessons.ts`). Over the same 40 pairs:

| Player's rules | Compared with | Shown | Against |
| --- | --- | --- | --- |
| No board, radio (defaults) | A board read at base, and no radio | 27 | 3 |
| No board, silent | A board read at base, and no radio | 40 | 0 |
| No board, trails | A board read at base, and no radio | 39 | 0 |
| Board at base, no radio | No board, radio between peers | 27 | 3 |
| Live link, no radio | No board, radio between peers | 24 | 2 |
| Board at base, and radio | The same board, and no radio | 16 | 7 |
| Live link, and radio | The same board, and no radio | 36 | 0 |

With a board and radio both, the check asks whether radio still adds anything once everyone shares one picture. Compared with no board and radio instead, a live link plus radio spends 6 slots and loses (26 of 40 pairs against), which says more about the slots than about the board.

The doc that planned this mission guessed that on a map that changes, a board synced only at base would lose to radio because its picture is older. On this map it does not: haulers return to base so often that the board is seldom far behind, while radio's range leaves most of the fleet out of earshot of any one find. The claim was set to what the runs show.

## Still open

- **Herding.** Everyone reading the same picture could head for the same deposit. Silent haulers pick among known deposits at random, nearer ones more likely, so it does not show here; radio haulers also hear where others are heading. A board that also carried where haulers are heading would be the shared-picture version of that.
- **Losing the link.** Out past the live link's ring agents act on what they last read. A mission with ore inside and outside the ring would show that.
- Rival fleets, or a board that can be wrong, would take the mission to rank 5.
