# Contested Ground: a rival fleet

Contested Ground is the mission about **competition between swarms**. Two fleets mine one field from bases on either side of it, until the field is mined out. They are equal in every way but one: the rival may field **guards**. The player chooses how hostile the rival is, and how their own haulers treat it, and the result is the player's share of all the ore both fleets bring home. Rank 5 (Advanced): agents with competing goals. It is an experiment: there is no quota.

**The premise.** Two fleets that are equal in every respect cannot outdo each other except by chance: each takes about half the field. Give one a single advantage, here an agent type the other lacks, and it takes the larger share more often than not. Any one run is a single draw from that distribution, so the claim is about how often, not about every run.

## The two fleets

The rival is a **fleet of its own** (`Level.fleets[0]` on the mission, `Sim.fleets[1]` in a run, `rivalFleet(s)` in `src/sim/sim.ts`), like the fleets of Two Fleets, with one difference: it is an `opponent`, a fleet the player does not set. It gets no settings tab, and it is drawn in red. Its agents follow their own fleet's rules (`cfgOf`), roll its own dice and keep to its own signals, as every fleet's do ([competing-fleets-plan.md](competing-fleets-plan.md)).

Both fleets have:

- **The same rules, fixed by the mission** (`Level.fixed`, and `rivalOnly`, which hides every other control): scent trails, Priority right of way, 2 scouts, the same curiosity and trail memory. The rival copies the player's rules (`follow` in `src/sim/sim.ts`) before the run and on each change; no agent reads the player's fleet.
- **The same crew and budget**: 16 slots, 2 scouts and 14 haulers. A rival with guards turns 3 of its haulers into guards, so it has 11.
- **No survey**: nobody knows where the ore is before the run. Each agent learns by its own eyes and its own fleet's scent.
- **Mirror-image bases**: every rock and deposit at x has a twin at 66 − x, and so do the bases (6 and 60). An earlier version had the rival's base at 59, a cell closer to everything.

What differs is the rival's own: its stance, which decides whether it fields guards, and that it always works alongside the player's haulers.

## Guards

A guard (the `guard` role) carries nothing. It sees 7 cells and moves as fast as an empty hauler, so faster than a loaded one. Only a pushy or hostile fleet fields them (3), and only then do they take slots from its haulers.

- **It claims a deposit**: the biggest it knows still has ore (a deposit's size shows to anyone who sees it), the nearest by its own route home among equals. It passes over one it can see a guard of its fleet already holding (the guard that came first keeps it), so the three spread over the rich ore (`guardPost`). With no unheld deposit it knows of, it goes looking: it follows its fleet's trails out, or wanders. Once it sees its deposit has run dry, it moves on.
- **It pushes intruders away** (pushy or hostile): the other fleet's empty hauler nearest it within 4 cells of the deposit's edge, it closes in on and pushes a cell away from the deposit, staggering it for 2 s, and follows to push again while the hauler stays in the zone. A hauler pushed off the ore it was loading has to walk back in. A pushy guard lets a loaded hauler go: it is leaving. Guards give way to none of the other fleet's agents, so a hauler held up by one steps aside after a moment, whatever its right-of-way rule; without that, a guard and a hauler could face each other for good.
- **It knocks loads loose** (hostile): a loaded intruder it reaches, it knocks the load out of. **The ore falls where it was knocked**, as a small pile anyone may pick up (`dropOre`; a `Deposit` with `dropped`, left out of the report's deposit table). The guard then walks straight back to its deposit, laying its own fleet's scent as it goes, so its fleet's haulers can follow the way to the loose ore.

A guard that runs into one of the other fleet's agents pushes it a cell aside and takes the cell it left; with no room to push it into, nobody moves, since two agents never share a cell (2026-12, before which a guard swapped places with it).

Only guards push. Haulers of either fleet never shove or jostle, so on Two Fleets, which has no guards, a fleet's `aggression` does nothing.

Tunables are in `RIVAL` (`src/sim/sim.ts`): `zone` 4, `push` 1 cell, `shove` 20 ticks, `knock` 5 ticks, and `scent` 2.5 for the guard's trail back.

## The choices

**How hostile the rival is** (`rival`, a setting of the world kept with the player's own; it sets the rival fleet's `aggression`, which is what the rival's agents read):

| Stance | The rival | Kind of competition |
| --- | --- | --- |
| **Passive** | No guards. It mines exactly as the player's fleet does. | Exploitation only: ore one fleet takes, the other cannot. |
| **Pushy** | Three guards, each claiming a deposit and pushing the player's haulers away from it. | Interference: it holds ground. |
| **Hostile** (default) | Pushy, and its guards knock loads loose. | Aggression: it disrupts the player's work. |

**How the player's haulers treat it** (`contest`):

- **Work alongside** (`share`): haulers ignore the rival and go wherever their own rules send them.
- **Keep clear** (`avoid`, the default): a hauler stays away from a deposit where, in the last 40 s, it saw a rival guard (within 3 cells of its edge) or lost a load near it (`shunned`). It turns to another deposit it knows still has ore, if any, and while it is near the deposit it is avoiding it follows no scent, which would lead it straight back. Only its own sightings count: on trails, nothing warns it.

## The map

A medium map. A small deposit (12 ore) sits near each base, and the rich ore, three deposits of 70, lies on the centre line between them, where both fleets meet. 234 ore in all. The run ends once the field is mined out (`endsMinedOut`), or after 7 minutes.

## Results

40 seeds (`studies/rivals.study.ts`), with the mission's own seed in the last column.

| Rival | Your haulers | Your share | You came out ahead | Your ore | Rival's ore | Loads knocked loose | Mined out | Own seed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Passive | Either (no guards, so the same) | 49.6% | 17 of 40 | 116.0 | 118.0 | 0 | 40 of 40, at 3:23 | 50% |
| Pushy | Work alongside | 47.1% | 7 of 40 | 110.2 | 123.8 | 0 | 40 of 40, at 4:23 | 49% |
| Pushy | Keep clear | 35.8% | 0 of 40 | 83.7 | 150.3 | 0 | 40 of 40, at 5:18 | 39% |
| Hostile | Work alongside | 43.6% | 1 of 40 | 102.0 | 131.9 | 37 | 40 of 40, at 4:49 | 44% |
| Hostile (defaults) | Keep clear | 34.9% | 0 of 40 | 81.7 | 152.3 | 24 | 40 of 40, at 5:16 | 38% |

Rerun on 30 November after two fixes:
- A keeping-clear hauler no longer learns of guards at deposits it has never seen or heard of (`senseRivals` now looks only through its own `known`).
- A push with nowhere to go no longer staggers the hauler. Before, a hauler at the edge of a guard's zone with rock or agents behind it could not be moved, but was staggered anyway. The guard pushed again every turn, so the two stood frozen side by side, for up to four minutes, in nearly every run. Over half the "pushes" counted were of this kind. Freed haulers walk back in and are pushed, or knocked, again, so the guards now take more of the field than before.

What it shows:

- **Equal fleets split the field.** With no guards, the player's share averages half, and either fleet comes out ahead by chance.
- **Hostile guards give the rival the larger share.** Working alongside a hostile rival, the player's share falls to 44%, and the player comes out ahead in 1 run in 40. The guards cost the rival 3 haulers, and it still comes out ahead.
- **Pushy guards alone give little.** Pushed haulers walk back in, and a pushy guard lets loaded ones go, so working alongside a pushy rival comes out close to even (47%, ahead in 7 runs in 40). Against a fleet that keeps clear they pay: 39 of 40 pairs shown against a passive rival, none against. So the claim names the guards that knock loads loose, and the lesson check compares a pushy rival with a hostile one when the player works alongside (21 shown, 0 against, 19 even), and with a passive one when the player keeps clear.
- **On trails, keeping clear does not pay.** It cuts the loads knocked loose by a third, but a hauler on trails knows little besides the deposit its trail leads to, so one that turns away spends its time searching. Ore it gives up at the guarded deposits goes to the rival.
- **Guards slow the field down,** with about 400 to 600 pushes a run: it is mined out in 4½ to 5½ minutes, against 3:23 with no guards.
- **The lesson check** compares the rival as it is with a passive rival on the same map and dice, by the player's share of the field (3 points either way counts as too close to call). From the defaults it is shown in all 40 pairs, from either side, and on the mission's own seed (38% against a hostile rival, 50% against a passive one).

## Where the edge appears

On the ore chart the two fleets run level for the first two minutes or so, then the rival's line pulls away. `studies/phases.study.ts` cuts each run where each of the three rich deposits on the centre line runs out, and takes the player's share of the ore brought home in each stretch (40 seeds):

| Rival, your haulers | 3 rich deposits left | 2 left | 1 left | Guards per rich deposit left |
| --- | --- | --- | --- | --- |
| Passive (the control) | 49.5% | 49.3% | 50.7% | none |
| Pushy, work alongside | 48.3% | 46.5% | 42.1% | 0.8, 1.4, 2.2 |
| Hostile, work alongside | 45.2% | 41.4% | 36.6% | 0.8, 1.4, 2.3 |
| Hostile, keep clear (defaults) | 40.4% | 28.9% | 21.0% | 0.8, 1.4, 2.3 |

On the mission's own seed at the defaults: 43%, 30%, 23%.

Why it happens:
- **The guards gather.** A guard whose deposit runs dry moves on to the biggest it still knows has ore. So the guards gather on the last rich deposits, just when every hauler of both fleets has to go there, since it is the only ore left.
- **The counterfactual.** Guards were allowed to move on but not to double up on a deposit. This was a throwaway probe that read every guard's target, which no agent may do. Results:
  - **Working alongside a hostile rival:** the late fall vanished. The share held at 42% to 44% in every stretch.
  - **Keeping clear:** a smaller fall remained (36% to 28%). With one guarded deposit left, a hauler that keeps clear has nowhere else to go.
  - **The whole run:** the share came out about the same either way (42% against 44% working alongside). Gathering moves the guards' edge to the end of the run more than it enlarges it.

The run report shows this. The ore chart marks each rich deposit running out with a dashed line, and hovering it gives the player's share in that stretch. The debrief states the shares stretch by stretch, and how many guards held the last rich deposit (`Trace.richOut`, `Trace.richGuards`, `richPhases` in `sim.ts`). It does so only on missions with a rival fleet.

## How we got here

- **A rival with advantages of its own.** The first rival had surveyed the field, worked the deposits nearest its base first, and fielded raiders that hunted any loaded hauler within 5 cells and destroyed its load. The lesson "keep clear of a hostile rival" held (33 wins in 40 against 18), but it came from the rival's head start: its haulers bunched where its raiders stood. With the fleets made equal, keeping clear no longer paid on radio by pair, and on trails it never paid at all: a hauler that turns away from the trail has nowhere else to go.
- **The rival on the player's rules.** For a while the rival copied whatever the player set. Paying for radio, as the player does, cost it 3 slots and the lesson. The mission now fixes the rules for both fleets.
- **Guards instead of raiders.** Raiders roamed and destroyed ore; guards hold a deposit, push intruders away, and drop the ore they knock loose. The first guards all claimed the same deposit, so the player's haulers simply worked the other two; and a push of one cell left a hauler still on the ore. Spreading the guards, sending a guard whose deposit ran dry on to another, and pushing haulers out of the deposit gave the advantage that the premise asks for. Pushes at first moved a hauler 5 cells at once, which looked like a jump; a push is now one cell, and the guard follows it up. A hauler held up by a guard could also face it for good, since guards give way to nobody; it now steps aside.

## Classification (see [ontology.md](ontology.md))

- **The fleets taking ore** act through deposit depletion: one fleet's mining changes how much ore is left, and that steers the other fleet's work. That is stigmergy in this game's sense (work, environmental state, work), here between fleets.
- **Pushing and knocking loads loose** are neither signal nor stigmergy: physical interference between agents, like blocking. A guard does no task work.
- **Ore knocked loose** is just ore lying on the ground: whoever sees it may pick it up.
- **A guard's trail back from a knock** is a signal: scent laid to lead its fleet's haulers to the loose ore, like any trail.
- **Keeping clear** is a hauler acting on what it saw itself; nothing is sent.

## Profile

Environment 3 (ore taken by a rival as the run goes, until the field is gone), agents 3 (two equal fleets, one with guards), purpose 3 (each fleet's share pulls against the other's), connectivity 3 (competition, interference and aggression on top of trails), time 3 (both fleets work toward the middle over minutes). Rank 5.

## Still open

- **Answers to guards.** The player's fleet can only work alongside or keep clear. Guards of its own, deception (scent that leads the rival's haulers nowhere) or defence belong to the Evolution mission (phase 6 of [competing-fleets-plan.md](competing-fleets-plan.md)).
