# A colony that evolves

The last mission type: a growing colony ([growth.md](growth.md)) whose agents inherit how they are built, so that
when the environment changes, the make-up of the colony changes with it, over generations. Section 5 of
[competing-fleets-plan.md](competing-fleets-plan.md) has the background. Everything here is off unless a fleet's
config sets `evolve` (on a mission with `growth`), so every other mission plays exactly as before (the fingerprint
test is unchanged).

## The story

Haulers come in types, from light and fast to heavy and slow. Ore close to base is plentiful, so heavy haulers, which
carry four times as much, bring home the most, and most newborns are heavy. More ore lies far away, but in thin
deposits, and with plenty near home nobody needs it. Then the near ore regrows more and more slowly. A heavy hauler
now leaves with a partial load: its capacity is wasted and only its slowness remains. The light haulers make more
trips, to the scraps near home and to the thin deposits far away, and bring home more. Newborns take after the
haulers whose ore came home, so from that tipping point more and more of them are light.

Nobody chooses this. Nobody scores fitness, no agent reads the store, and no agent knows its own type is better or
worse. The colony changes because each newborn takes after whoever happened to bring ore home lately.

## The design (settled 5 December)

| Question | Decision |
| --- | --- |
| The trait | **Speed against capacity**: four hauler types, from fast and light to slow and heavy. |
| The pressure | **The near ore fades**: it regrows more and more slowly, on a schedule the player sets, while thin ore far away regrows steadily. |
| A rival | **None.** One fleet; only the environment selects. |
| The population | **Fixed, in effect.** Every death of age is replaced from the store, which ore keeps full; no hunger, no hazard. |
| Inheritance | **A newborn takes after the latest ore home:** its type is drawn by how much ore each type brought home lately. |
| What the player sets | **The mutation rate and when the near ore fades** (or never). The player watches; they do not set selection. |

The approaches considered and set aside are in the research notes below.

## The rules

**Types** (`GENE` and `expressGene` in `src/sim/sim.ts`). Every agent of an evolving fleet is born one of
`GENE.types` (4) types, `gene` 0 to 3. On a hauler it sets capacity and pace:

| Type | Carries | Time per action |
| --- | --- | --- |
| 0, light | 1 unit | 0.8 × a hauler's |
| 1 | 2 | 1.0 × |
| 2 | 3 | 1.2 × |
| 3, heavy | 4 | 1.4 × |

Without evolution a hauler carries 1 unit. Scouts carry a type and pass it on, but it does not change them. The
starting crew's types are dealt out in turn, so each type starts with a quarter.

**Inheritance** (`credit` and `inherit`). Ore a hauler brings home is counted by its type (`Fleet.oreBy`) and kept as
a possible parent, up to the latest `GENE.recent` (40) units (`Fleet.recent`). A newborn's type is drawn from those
units, in proportion to how much each type brought. Births are paid from the store as on any growing colony; the
store is just a count.

**Mutation** (`Evolve.mutation`). At that chance a newborn is one type lighter or heavier than its parent (from type 0
or 3, the only type next to it). Without it a type that dies out never comes back, and selection has nothing to work
with once the colony has turned.

**The pressure** (`DepositSpec.per`, `DepositSpec.fades`, `Evolve.fade` and `fadeFor`, `OreSupply.fadeTo`). A deposit
with `per` regrows that much ore a minute, up to its starting size. One that `fades` keeps all its regrowth until
`fade` seconds into the run, then less and less over `fadeFor` seconds, down to the share `fadeTo`. `fade` 0: never.

**The report** samples living haulers by type (`GrowthSample.genes`) and ore home by type so far
(`GrowthSample.oreBy`), for the charts: the colony's make-up, and ore per hauler-minute by type.

Inheritance is a third channel, neither a signal nor stigmergy (see [ontology.md](ontology.md)): parent to
offspring, carrying how an agent is built, not anything it knows ([world-models.md](world-models.md)).

## Study

`studies/evolution.study.ts`: a test map with two near deposits (200 ore each, regrowing 250 a minute, fading from
3 minutes over 6 minutes to 6 a minute) and six thin far ones (12 ore each, 4 a minute, not fading); 40 haulers and
2 scouts, a working life of 90 s, births at 1 ore each up to 42, mutation 10%, 25 minutes, 10 seeds. Mean type is
0 for all light, 3 for all heavy.

| Minute | Near ore fades: mean type | Ore per hauler-minute, light / heavy | Control, never fades: mean type |
| --- | --- | --- | --- |
| 1 | 1.57 | 6.6 / 17.0 | 1.57 |
| 4 | 2.31 | 4.7 / 17.6 | 2.31 |
| 7 | **2.39** | 8.4 / 6.8 (the tip) | 2.46 |
| 10 | 2.14 | 1.6 / 1.0 | 2.45 |
| 15 | 1.69 | 1.5 / 0.5 | 2.42 |
| 20 | 1.27 | 1.6 / 1.2 | 2.53 |
| 25 | **0.74** | 0.9 / 0.7 | **2.46** |

- **Every seed tells the story.** With the fade, all 10 peaked heavy in the first 10 minutes (2.00 to 2.87) and ended
  lighter (0.31 to 1.82). Without it, all 10 stayed heavy (2.21 to 2.90 at the end).
- **The tipping point shows on its own:** the light and heavy lines of ore per hauler-minute cross around minute 7,
  as the near ore runs short, and the make-up turns from there.
- **The way back is slower than the way up.** Scarce ore means few births a minute, and a heavy colony holds few
  light haulers to take after. Mutation keeps some.
- **What it took** (from throwaway probes): near ore that at first outruns what the colony can carry (else the colony
  is short from the start and turns light at once); a trade-off steep enough that heavy pays clearly when ore is
  plentiful (a 2× pace for the heavy type made the types nearly equal); and mutation of about 10% (at 3% the light
  type all but died out and the turn back was very slow).

## Research notes (5 December)

A brief look at how real and simulated systems show selection, for methods to adapt without long runs or heavy
statistics. Mostly from abstracts and reviews; check the originals before quoting figures.

- **Selection by who dies** is fast and strong: Darwin's finches in the 1977 drought (Gibbs and Grant 1987,
  oscillating selection), Endler's guppies under predators (Endler 1980), and NetLogo's Bug Hunt Speeds. A throwaway
  probe with a selective hazard shifted the colony within minutes; a predator that chased haulers barely bit. Set
  aside for selection by what each type brings home, which is the story above; a hazard may suit a later mission.
- **Distinct coloured types** rather than a continuous trait (Bug Hunt Speeds' six speeds; the marked strains of
  Lenski's long-term experiment) read at a glance. Adopted.
- **A population of fixed size** that replaces each death (Bug Hunt Speeds) keeps the change in make-up, not size.
  Adopted, in effect.
- **Selection measured within one run**: the selection differential (Lande and Arnold 1983) or the Price equation;
  here, ore per hauler-minute by type and the make-up over time, paired with a control run (Endler's ponds without
  predators): the same seed with the fade off.
- **No fitness function**: in embodied evolution (Bredeche et al. 2012, mEDEA) the environment alone decides who
  passes on. Adopted.

## Still to do (phase 6)

- The mission: its map, the brief, the player's settings (mutation, when the near ore fades) and the lesson check on
  the mission's own seed and over new dice.
- The charts: the colony's make-up by type over time, and ore per hauler-minute by type, in the report and live under
  the map.
- Colours for the four types on the map, and a fast-forward that skips drawing.
