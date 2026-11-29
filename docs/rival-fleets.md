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

- **It claims a deposit**: the biggest it knows still has ore (a deposit's size shows to anyone who sees it), the nearest by its own route home among equals. It passes over one it can see another of its fleet's guards already holding, so the three spread over the rich ore (`guardPost`). Until it knows of a deposit, it follows its fleet's trails out, or wanders.
- **It pushes intruders away** (pushy or hostile): the other fleet's hauler nearest it within 4 cells of the deposit's edge, it closes in on and pushes away from the deposit, up to 5 cells, and the hauler loses 2 s. A hauler pushed off the ore it was loading has to walk back in. Guards give way to none of the other fleet's agents.
- **It knocks loads loose** (hostile): a loaded intruder it reaches, it knocks the load out of. **The ore falls where it was knocked**, as a small pile anyone may pick up (`dropOre`; a `Deposit` with `dropped`, left out of the report's deposit table). The guard then walks straight back to its deposit, laying its own fleet's scent as it goes, so its fleet's haulers can follow the way to the loose ore.

Only guards push. Haulers of either fleet never shove or jostle, so on Two Fleets, which has no guards, a fleet's `aggression` does nothing.

Tunables are in `RIVAL` (`src/sim/sim.ts`): `zone` 4, `push` 5, `shove` 20 ticks, `knock` 5 ticks, and `scent` 2.5 for the guard's trail back.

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
| Pushy | Work alongside | 44.6% | 8 of 40 | 104.1 | 129.1 | 0 | 14 of 40 | 52% |
| Pushy | Keep clear | 41.6% | 1 of 40 | 97.2 | 136.2 | 0 | 22 of 40 | 44% |
| Hostile | Work alongside | 43.1% | 5 of 40 | 100.8 | 133.3 | 14 | 40 of 40, at 4:42 | 50% |
| Hostile (defaults) | Keep clear | 42.1% | 2 of 40 | 98.4 | 135.5 | 5 | 38 of 40 | 41% |

What it shows:

- **Equal fleets split the field.** With no guards, the player's share averages half, and either fleet comes out ahead by chance.
- **Guards give the rival the larger share.** Pushy or hostile, the player's share falls to 42–45%, and the player comes out ahead in at most 8 runs in 40. The guards cost the rival 3 haulers, and it still comes out ahead.
- **On trails, keeping clear does not pay.** It cuts the loads knocked loose by two thirds, but a hauler on trails knows little besides the deposit its trail leads to, so one that turns away spends its time searching. Ore it gives up at the guarded deposits goes to the rival.
- **Pushy rivals slow the field down.** Pushed haulers walk back in again and again (about 2,000 pushes a run), so many runs end at the time limit before the field is mined out. The share still counts.
- **The lesson check** compares the rival as it is with a passive rival on the same map and dice, by the player's share of the field (3 points either way counts as too close to call). From the defaults it is shown in 33 of 40 pairs, never goes against, and is too close to call in 7, from either side; on the mission's own seed it is shown (41% against a hostile rival, 50% against a passive one). Opening on keep clear is what makes the own seed show it: with work alongside the own seed comes out even (50% either way), though over 40 pairs the claim still holds (26 shown, 2 against, 12 even).

## How we got here

- **A rival with advantages of its own.** The first rival had surveyed the field, worked the deposits nearest its base first, and fielded raiders that hunted any loaded hauler within 5 cells and destroyed its load. The lesson "keep clear of a hostile rival" held (33 wins in 40 against 18), but it came from the rival's head start: its haulers bunched where its raiders stood. With the fleets made equal, keeping clear no longer paid on radio by pair, and on trails it never paid at all: a hauler that turns away from the trail has nowhere else to go.
- **The rival on the player's rules.** For a while the rival copied whatever the player set. Paying for radio, as the player does, cost it 3 slots and the lesson. The mission now fixes the rules for both fleets.
- **Guards instead of raiders.** Raiders roamed and destroyed ore; guards hold a deposit, push intruders away, and drop the ore they knock loose. The first guards all claimed the same deposit, so the player's haulers simply worked the other two; and a push of one cell left a hauler still on the ore. Spreading the guards and pushing haulers out of the deposit gave the advantage that the premise asks for.

## Classification (see [ontology.md](ontology.md))

- **The fleets taking ore** act through deposit depletion: one fleet's mining changes how much ore is left, and that steers the other fleet's work. That is stigmergy in this game's sense (work, environmental state, work), here between fleets.
- **Pushing and knocking loads loose** are neither signal nor stigmergy: physical interference between agents, like blocking. A guard does no task work.
- **Ore knocked loose** is just ore lying on the ground: whoever sees it may pick it up.
- **A guard's trail back from a knock** is a signal: scent laid to lead its fleet's haulers to the loose ore, like any trail.
- **Keeping clear** is a hauler acting on what it saw itself; nothing is sent.

## Profile

Environment 3 (ore taken by a rival as the run goes, until the field is gone), agents 3 (two equal fleets, one with guards), purpose 3 (each fleet's share pulls against the other's), connectivity 3 (competition, interference and aggression on top of trails), time 3 (both fleets work toward the middle over minutes). Rank 5.

## Still open

- **Pushy runs that stall.** A pushy rival's guards push the same haulers out again and again, and the last ore near them goes slowly. A guard that tires, or haulers that give a guarded deposit up after being pushed out a few times, would let the field finish.
- **Answers to guards.** The player's fleet can only work alongside or keep clear. Guards of its own, deception (scent that leads the rival's haulers nowhere) or defence belong to the Evolution mission (phase 6 of [competing-fleets-plan.md](competing-fleets-plan.md)).
