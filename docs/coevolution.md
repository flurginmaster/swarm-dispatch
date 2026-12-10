# Co-evolution: an arms race between two colonies

The mission after Evolution ([evolution.md](evolution.md)). Two colonies, alike in every way, share three lanes of rich
ore. Each breeds guards when its haulers come home hurt, so each colony's guards are the pressure on the other. Stage 3
of [next-phases.md](next-phases.md) has the plan this grew from. Everything here is off unless a fleet's config sets
`breed` (on a mission with `growth` and `evolve`), so every other mission plays exactly as before: the fingerprints of
every other mission are unchanged.

## The story

A guard stands by the rich ore and knocks a unit loose from any rival hauler it catches. The hauler carries the hurt
home, and its colony takes alarm. The more alarm per hauler, the likelier a newborn is a guard, so that colony's guards
multiply. They knock the rival's haulers in turn, and the rival takes alarm. Alarm fades, guards are the first to go
hungry, and a colony stops breeding guards when they are half of it, so each colony's guards fall back again. The two
guard counts rise and fall together, one chasing the other a minute or two behind.

Nobody plans this. No agent counts the rival's guards, and no colony decides to arm. Each newborn's role follows how
much hurt has come home lately.

## The design (settled 6 December, changed since)

| Question | Decision |
| --- | --- |
| Who evolves | **Both colonies, by the same rules.** The rival plays by your rules, as on Contested Ground, including the alarm settings; only its aggression is its own. |
| What each colony breeds | **Haulers and guards.** Haulers come in four types, light and quick to heavy and slow, and evolve as in Evolution. |
| What makes a guard | **Alarm.** A hurt hauler raises its colony's alarm when it gets home; alarm per hauler raises a newborn's chance of being a guard. |
| The budget | **Flexible.** Guards don't take haulers' places. A colony's size is set by its store: births cost ore, and every agent eats. |
| A blow | **Limited force.** A blow knocks out 1 unit: a heavy load loses part, a light one all. Knocked ore is anyone's, and the guard stays by it. |
| What the player sets | **How readily the colonies take alarm** (`threshold`), **how fast alarm fades** (`halfLife`) and **the most guards a colony may have** (`inhibit`), plus mutation. They change both colonies. |
| The lesson | **The guard counts race:** each colony's guard share swings both ways at least twice, and the two move together. |

The design of 6 December bred guards when a colony's recovery (ore home per hauler-minute, lately) fell. Births now
follow alarm instead. Recovery falls for many reasons, among them thin ore, a crowded lane and a heavy mix, while a
knocked hauler is a signal only the rival sends. Recovery is still measured (`recovery`, `Breed.window`) for the record.
The plan's first premise, that guards favour light haulers, failed in the Phase G study: guards favoured heavy
haulers.

## The rules

**Alarm** (`Fleet.alarm`, `actHauler` and `lifeAndDeath` in `src/sim/sim.ts`). A hauler a guard knocks gains `hurt`
equal to the ore it lost. When it reaches base, its hurt is added to its colony's alarm. Alarm halves every
`Breed.halfLife` seconds (30 on the mission).

**Births** (`breedRole`). A newborn of a breeding colony is a guard at the chance

    (base + most × urge) × held

where `urge` rises steeply with alarm per hauler, `st`, as `st² / (st² + threshold²)`, a response threshold, and `held`
falls from 1 to 0 as the colony's guard share nears `inhibit`. On the mission: `base` 0.03, `most` 0.6, `threshold` 0.05
(1 knock per 20 haulers), `inhibit` 0.5. Otherwise the newborn is a hauler, whose type is inherited as in Evolution.
When the colony is short of food, guards go hungry first.

**Blows** (`Breed.force`, `actGuard`). A blow knocks `force` units (1 on the mission) out of a load. The guard stays by
the ore it knocked loose (`pile.knockedBy`), seeing off other fleets' haulers, unless a loaded one comes near. A breeding
fleet's guards go after haulers within `Breed.zone` cells of their deposit's edge, or `RIVAL.zone` when it is not set.

**Hauler types** (`Breed.pace`). On the mission the lightest type takes 0.6 of a hauler's time per step and the heaviest
1.4, so light haulers are quicker than guards even loaded, and a guard needs luck to catch one.

**The controls**, for studies and tests: `Breed.chance` makes every newborn a guard at a fixed chance, whatever comes
home; `Breed.frozen` keeps the starting mix.

## The mission

Twenty-five minutes, no quota. The map has three lanes of rich ore between the bases, each through a narrows, and thin
ore near each base (`co-evolution` in `src/sim/levels.ts`). Growth is fixed: births cost 2 ore, each agent eats 0.5 a
minute and lives 90 s, the colony is capped at 80 and starts with 20 ore. The player sets the alarm settings and the
mutation rate in the colony panel; the rival panel is hidden, because the rival follows the player's rules.

The live strip and the report show the guard chart (each colony's guard share over time), and each colony's make-up and
ore per hauler by type, the rival's in shades of red.

## The lesson and its check

**Claim:** "When each colony breeds guards in answer to its hurt haulers, both colonies' guard numbers rise and fall,
and in step."

**The check** (`racedInStep` in `src/sim/lessons.ts`, `guardRace` and `RACE` in `src/sim/cycles.ts`) reads the run
itself, as Evolution's does. From 2 minutes in, it samples each colony's guard share every 10 s and smooths it. A swing
is a rise or fall of 15 points.

- **Shown:** both colonies swing at least twice, and the two shares correlate above 0.3, at any lag up to 180 s.
- **Against:** a colony hardly swung (fewer than 2 swings of 10 points), or the shares did not move together.
- **Even:** otherwise.

**Results**, on 40 new seeds (`1000 + k × 7919`) from the mission's defaults:

| Rules | Shown | Against | Even |
| --- | --- | --- | --- |
| Guards bred by alarm (the mission) | 31 | 3 | 6 |
| Guards born at a fixed 12% chance (the control) | 10 | 19 | 11 |

On the mission's own seed (1421) it is shown: each colony's guards peaked at 35%, yours swung twice and the rival's 3
times, and the shares moved together (correlation 0.88), the rival's about 100 s ahead. The test
`each observed claim holds over many dice and on the mission's own seed` checks it.

The control still shows a race on some seeds: guards knock haulers whatever their birth rule, and the colonies' sizes
swing with their stores, so the guard shares wander together by chance. Breeding by alarm makes the race three times as
common.

## The sweep that set the threshold

Before the mission, the alarm settings were tuned with `studies/coevolution.study.ts` on the lanes map (`MAP=lanes
HALF=30 THIN=8`), 20 seeds each, breeding by alarm against the fixed-chance control. Two tests of a race: the strict one
(both shares swing 15 points both ways, correlation above 0.3, lag up to 180 s) and the tightest (20 points, correlation
above 0.5, lag up to 120 s). From a threshold of 0.2:

| Change | Strict: alarm / control | Tightest: alarm / control |
| --- | --- | --- |
| Guards reach 7 cells past their deposit (`ZONE=7`) | 0 / 0 | 0 / 0 |
| Blows knock 2 units (`FORCE=2`) | 0 / 0 | 0 / 0 |
| Threshold 0.1 | 10 / 0 | 4 / 0 |
| Threshold 0.1 and blows of 2 | 8 / 0 | 3 / 0 |
| Threshold 0.1 and zone 7 | 14 / 3 | 7 / 0 |
| All three | 11 / 1 | 7 / 0 |
| **Threshold 0.05 (the mission)** | **15 / 5** | **9 / 0** |

The threshold mattered most: a colony quicker to alarm answers the other's guards sooner, and the race starts. A wider
zone or harder blows did not help on their own.

## What the what-if table shows

Because the rival follows your rules, a what-if row changes both colonies. Your share of the ore stays near 50% in
almost every row, so the table measures the ore your colony brings home instead. The rows: guards at a fixed 12%
chance, no guards, slower and quicker alarm, alarm fading in half or twice the time, guards held to 25% of the colony, a
passive rival, and haulers that keep clear. With 4 new seeds a row, the differences are within the noise: "No guards"
averaged 1266 ore against 1408 for the mission's rules, and "a fixed 12%" 1481. Whether the race costs the
colonies ore is not settled, so the lesson makes no claim about it.

## Open

- The darkest red and blue steps of the make-up charts are faint (contrast about 2.4 to 1).
- The "light" end label of the ore-per-type chart can overlap its line.
- The user has not yet played the finished mission.
