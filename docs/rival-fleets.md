# Contested Ground: a rival fleet

Contested Ground is the mission about **competition between swarms**. A second fleet, which the player does not control, mines the same field from its own base on the far side. The player sets how hostile it is, along a spectrum from simple competition to sabotage, and how their own haulers respond to it. Rank 5 (Advanced): agents with competing goals.

## The rival fleet

The rival is a **fleet of its own** (`Level.fleets[0]` on the mission, `Sim.fleets[1]` in a run, `rivalFleet(s)` in `src/sim/sim.ts`), like the fleets of Two Fleets, with one difference: it is an `opponent`, a fleet the player does not set. It gets no settings tab, and it is drawn in red. Its agents follow their own fleet's rules (`cfgOf`), roll its own dice and keep to its own signals, as every fleet's do ([competing-fleets-plan.md](competing-fleets-plan.md)). Those rules are **the player's** (`follow` in `src/sim/sim.ts`): how its agents share news, right of way, curiosity, radio range and the rest are whatever the player sets, mid-run changes included, so on trails both fleets lay trails and on radio both radio (each only to its own). The rules are copied into the rival's config before the run and on each change; no agent reads the player's fleet. What stays the rival's own is set by the mission:

- **A survey before the run** (`prior: 'survey'`): each rival agent knows where every deposit was when the run began. That is a prior, stated in the brief, as on Shifting Ground. Everything else it learns with its own eyes: which deposits have run dry, the rock in its way.
- **No scouts**: its crew is its own, whatever the player fields. Like any fleet it hears none of the player's signals, and each agent has its own map (`Agent.mind`), as every agent does ([world-models.md](world-models.md)).
- **Every hauler to the nearest deposit** (`pick: 'nearest'`): a hauler with no news to go on usually picks among the deposits it knows of at random, nearer ones more likely, so a fleet spreads out. The rival's all pick the nearest with ore by their own route home, so the rival works the field from its base toward the middle.
- **16 slots**: 3 raiders (the `raider` role), which only a hostile fleet sends out (`aggression: 'hostile'`), and haulers in the rest. Radio costs the rival 3 slots, as it costs the player, so on the mission's default radio it fields 10 haulers. Raiders keep their slots whatever the stance, so a calmer rival does not field more haulers.
- **Working alongside the player's haulers** (`contest: 'share'`): it never keeps clear. How the player's haulers treat it is the player's choice.

Its sightings lift the fog on the drawn map, as every fleet's do (its `Fleet.seen`, and `Sim.shown` for everyone's together), but they are drawing only: no agent reads them, and they never enter the player's fleet's own record (`Sim.seen`). Above the map, **Map shows** switches between what both fleets have seen, what yours has, and what the rival has.

- **Haulers** (10 on radio, 13 on trails or silent) are ordinary haulers on the rival fleet's rules: they go to the deposit with ore nearest their own base, mine it, and carry the ore home. When one runs dry they move on to the next nearest, and like any hauler they take ore they see on the way.
- **Raiders** (3, hostile only) guard the deposit with ore nearest their base, so they turn up where their fleet's haulers work without anyone telling them. There they patrol. A raider that sees a loaded hauler of another fleet within 5 cells chases it; beside it, it knocks the load out, and the ore is lost. It then rests 4 s before it hunts again, walking back to the deposit it guards. Raiders are as quick as an empty hauler, so quicker than a loaded one.

The rival is not scored against the player, who still has a quota (86 ore in 3 minutes). The HUD shows the rival's haul and the ore lost to raids, and the run report draws the rival's ore beside the player's.

**Between any two fleets.** Shoving, raiding, keeping clear and warnings of rivals are not Contested Ground's own code any more. Each works between any two fleets, by each fleet's own settings: its `aggression` (pushy agents shove past, and jostle, other fleets' agents; a hostile fleet also sends its raiders, if it has the slots for them) and its `contest` (whether its haulers keep clear of deposits where they have seen another fleet's agents). On Two Fleets both fleets are passive and work alongside each other by default, so nothing there changes unless those settings do.

## The spectrum: how hostile the rival is

A setting the player chooses (`rival`). It is a setting of the world, kept with the player's own: it sets the rival fleet's `aggression`, which is what the rival's agents read.

| Stance | What the rival does | Kind of competition |
| --- | --- | --- |
| **Passive** | Mines the same deposits. It gives way by its own right-of-way rule (Priority), like any fleet. | Exploitation: it competes only by taking ore first. |
| **Pushy** | The same, but it gives way to none of the player's agents and shoves past them, and its haulers jostle any of the player's agents they stand beside, even on the shared ground around a deposit. A shoved or jostled agent loses 0.8 s. | Interference: it gets in the way. |
| **Hostile** | Pushy, plus raiders. | Aggression: sabotage of the player's work. |

## The response: how the player's haulers treat it

A setting (`contest`):

- **Work alongside** (`share`): haulers ignore the rival and go wherever their own rules send them.
- **Keep clear** (`avoid`): a hauler counts a deposit as 40 cells further away if, in the last 40 s, it saw rival agents working it (within 3 cells of its edge) or lost a load near it, so it picks another where there is one (`shunned` in sim.ts). What counts is what the hauler saw itself, and, on radio, warnings: an agent that sees rivals at a deposit, or loses a load, warns every agent in range (`warnRivals`), at most every 5 s per deposit, and nobody relays a warning.

## The map

A medium map, the player's base on the left and the rival's on the right. A small deposit (12 ore) sits near each base. The rich ore, three deposits of 70, lies on the centre line between them, where both fleets end up. Keeping clear means picking the centre deposit the rival is not working. With 234 ore on the map, neither fleet runs it dry in 3 minutes, so what a hostile rival costs is time and loads, not a share of a fixed amount.

An earlier layout put the rich ore in two pairs, each nearer one base. Each fleet worked its own pair and they hardly met, so no stance made any difference. A layout with ore spread evenly was mined out by the two fleets together, so keeping clear only handed ore to the rival.

The rival and everything it leaves on the map are drawn in red: its agents, its base, its radio rings, and its scent when the player's rules are trails. The rival's settings are never saved in the player's browser: they always come from the player's rules and its own.

## Results

40 seeds (`studies/rivals.study.ts`), at the mission's defaults: radio, 2 scouts, Priority right of way, so the rival radios too. Rerun when the rival began to play by the player's rules, with 16 slots. It had 13 when it was always silent; paying for radio then left it 10 slots, it took a quarter less ore, and against a hostile rival working alongside won 27 runs in 40, so the lesson was lost on the mission's own seed.

| Rival | Your haulers | Runs reaching 86 | Your ore | Rival's ore | Your ore lost to raids | Shoves | Own seed |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Passive | Work alongside | 39 of 40 | 86.0 | 88.4 | 0 | 0 | win 2:29 |
| Passive | Keep clear | 40 of 40 | 86.0 | 88.2 | 0 | 0 | win 2:30 |
| Pushy | Work alongside | 40 of 40 | 86.0 | 88.8 | 0 | 16 | win 2:29 |
| Pushy | Keep clear | 40 of 40 | 86.0 | 88.7 | 0 | 14 | win 2:29 |
| Hostile (defaults) | Work alongside | 18 of 40 | 80.9 | 92.8 | 45.0 | 26 | lose, 78 |
| Hostile | Keep clear | 33 of 40 | 85.6 | 95.0 | 27.9 | 21 | win 2:32 |

What it shows:

- **Keep clear of a hostile rival.** Raiders knock about 45 loads a run out of haulers working alongside the rival. Keeping clear takes that down to about 28, and wins 33 runs in 40 against 18.
- **A rival that is not hostile is not worth avoiding.** Against a passive or pushy rival, keeping clear wins no more, and is no faster on the mission's own seed: ore the rival takes first is gone either way.
- **The lesson check** (`studies/missions.study.ts`, the run report's own check, from the defaults against keeping clear) shows the claim in 23 of 40 pairs, goes against it in 2, and is too close to call in 15, from either side. On the mission's own seed it is shown: working alongside loses with 78 of 86, keeping clear wins at 2:32. That clears the bar (at least 40% of pairs, more than twice as often as against). With an always-silent rival it was 20 shown, 2 against, 18 even, and before the rival became a fleet 26, 1, 13.
- **Pushy rivals barely slow the player here.** About 15 shoves a run, most of a second each, do not move the player's ore. A tighter quota, or a map where haulers queue, would show it.

**What moving the rival onto the fleet model changed.** Its haulers are now ordinary haulers, so they vary in speed and strength as every fleet's do (`VARY`), take ore they see on the way, and give way by their own fleet's right-of-way rule rather than the player's. As plain silent haulers they spread over the three centre deposits, while the raiders still guarded the nearest. Keeping clear then shunned every centre deposit alike, and helped much less (27 wins in 40 against 20). The brief says the rival works the deposits nearest its base first, so the rival fleet picks the nearest (`pick: 'nearest'`), and keeping clear pays again. Two Fleets' runs with keep clear on also changed, because keeping clear now works between any two fleets; every other mission plays exactly as before (the fingerprint test).

**A bug the first figures hid** (before the rival was a fleet). A rival harvester that reached a deposit just as it ran dry stayed in its mining state with nothing to mine, and stood there for the rest of the run. Those frozen harvesters jostled the player's agents hundreds of times a run and kept the rival's haul low (about 68 ore). With the bug fixed, the rival takes about 86, shoves fell to about 20, and raiders had to be made stronger (3 rather than 2, resting 4 s rather than 6) for hostility to cost the player anything.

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
