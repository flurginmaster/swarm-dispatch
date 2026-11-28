# Contested Ground: a rival fleet

Contested Ground is the mission about **competition between swarms**. A second fleet, which the player does not control, mines the same field from its own base on the far side. The player sets how hostile it is, along a spectrum from simple competition to sabotage, and how their own haulers respond to it. Rank 5 (Advanced): agents with competing goals.

## The rival fleet

The rival fleet (`Sim.rivals`, `actRival` in `src/sim/sim.ts`) is a mining crew that **surveyed the field before the run**. Each rival agent knows where every deposit was when the run began. That is a prior, stated in the brief, as on Shifting Ground. Everything else it learns with its own eyes: which deposits have run dry, the rock in its way. Rivals have no radio, trails or board, and they read nothing the player's fleet knows. Each rival has its own map (`Agent.mind`), as every agent does ([world-models.md](world-models.md)), and its sightings lift none of the player's fog.

- **Harvesters** (10) go to the deposit with ore nearest their own base, by their own route, mine it, and carry the ore home. When one runs dry they move on to the next nearest, so the rival works from its base toward the middle.
- **Raiders** (2, hostile only) pick their deposit by the same rule, so they turn up where the harvesters work without anyone telling them. There they patrol. A raider that sees a loaded hauler of the player's within 5 cells chases it; beside it, it knocks the load out, and the ore is lost. It then rests 6 s before it hunts again. Raiders are as quick as an empty hauler, so quicker than a loaded one.

The rival is not scored against the player, who still has a quota (86 ore in 3 minutes). The HUD shows the rival's haul and the ore lost to raids, and the run report draws the rival's ore beside the player's.

## The spectrum: how hostile the rival is

A setting the player chooses (`rival`):

| Stance | What the rival does | Kind of competition |
| --- | --- | --- |
| **Passive** | Mines the same deposits. It gives way by the player's right-of-way rule like any of the player's agents. | Exploitation: it competes only by taking ore first. |
| **Pushy** | The same, but it gives way to none of the player's agents and shoves past them, and its harvesters jostle any of the player's agents they stand beside, even on the shared ground around a deposit. A shoved or jostled agent loses 0.8 s. | Interference: it gets in the way. |
| **Hostile** | Pushy, plus raiders. | Aggression: sabotage of the player's work. |

## The response: how the player's haulers treat it

A setting (`contest`):

- **Work alongside** (`share`): haulers ignore the rival and go wherever their own rules send them.
- **Keep clear** (`avoid`): a hauler counts a deposit as 40 cells further away if, in the last 40 s, it saw rival agents working it (within 3 cells of its edge) or lost a load near it, so it picks another where there is one (`shunned` in sim.ts). What counts is what the hauler saw itself, and, on radio, warnings: an agent that sees rivals at a deposit, or loses a load, warns every agent in range (`warnRivals`), at most every 5 s per deposit, and nobody relays a warning.

## The map

A medium map, the player's base on the left and the rival's on the right. A small deposit (12 ore) sits near each base. The rich ore, three deposits of 70, lies on the centre line between them, where both fleets end up. Keeping clear means picking the centre deposit the rival is not working. With 234 ore on the map, neither fleet runs it dry in 3 minutes, so what a hostile rival costs is time and loads, not a share of a fixed amount.

An earlier layout put the rich ore in two pairs, each nearer one base. Each fleet worked its own pair and they hardly met, so no stance made any difference. A layout with ore spread evenly was mined out by the two fleets together, so keeping clear only handed ore to the rival.

## Results

40 seeds (`studies/rivals.study.ts`), at the mission's defaults: radio, 2 scouts, Priority right of way.

| Rival | Your haulers | Runs reaching 86 | Your ore | Rival's ore | Your ore lost to raids | Shoves | Own seed |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Passive | Work alongside | 40 of 40 | 86.0 | 67.5 | 0 | 0 | win 2:37 |
| Passive | Keep clear | 40 of 40 | 86.0 | 67.9 | 0 | 0 | win 2:38 |
| Pushy | Work alongside | 40 of 40 | 86.0 | 67.6 | 0 | 175 | win 2:35 |
| Pushy | Keep clear | 40 of 40 | 86.0 | 67.6 | 0 | 155 | win 2:35 |
| Hostile (defaults) | Work alongside | 16 of 40 | 80.2 | 77.0 | 33.4 | 320 | lose, 64 |
| Hostile | Keep clear | 28 of 40 | 83.9 | 74.7 | 18.4 | 267 | win 2:51 |

What it shows:

- **Keep clear of a hostile rival.** Raiders cost a hauler working alongside the rival about a third of the ore it mines. Keeping clear halves what is lost, and wins 28 runs in 40 against 16.
- **A rival that is not hostile is not worth avoiding.** Against a passive or pushy rival, keeping clear wins no more and is a second slower on the mission's own seed: ore the rival takes first is gone either way.
- **The lesson check** (`studies/missions.study.ts`, the run report's own check, from the defaults against keeping clear) shows the claim in 23 of 40 pairs, goes against it in 5, and is too close to call in 12. On the mission's own seed it is shown: working alongside loses with 64 of 86, keeping clear wins at 2:51.
- **Pushy rivals barely slow the player here.** Shoves add up to most of a second each, a few hundred times a run, yet the player's ore does not move. The player's haulers are not short of time on this map, so losing some of it costs nothing. A tighter quota, or a map where haulers queue, would show it.

## Classification (see [ontology.md](ontology.md))

- **The rival taking ore** acts through deposit depletion: one fleet's mining changes how much ore is left, and that steers the other fleet's work. That is stigmergy in this game's sense (work, environmental state, work), here between fleets.
- **Shoving, jostling and raiding** are neither signal nor stigmergy: physical interference and aggression between agents, like blocking.
- **Keeping clear** on its own sightings is an agent acting on what it saw; nothing is sent. A **radio warning** of rivals is a signal, like a radio report of ore.

## Profile

Environment 3 (ore taken by a rival as the run goes), agents 3 (two fleets, with raiders), purpose 3 (goals that pull against each other), connectivity 3 (competition, interference and aggression on top of the usual signals), time 3 (the rival works toward the middle over minutes). Rank 5.

## Still open

- **Retaliation or defence.** The player can only avoid. Escorts, or haulers that travel in groups, would let the player answer aggression instead of ceding ground.
- **A rival that learns.** The rival follows fixed rules. One that raided where it found loaded haulers, or moved where the player was not, would make the contest an arms race.
- **Pushy rivals that matter.** See above: a map where time is short.
