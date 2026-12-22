# Mimic: social parasitism by deception

Mission 18. Your colony grows as in Boom and Bust, on Boom and Bust's field of deposits that grow back in place. A second colony nests beside your roads: mimics that never mine. They walk out to deposits near their nest and lay the scent of your home all the way back into their own nest. A mimic that finds no ore lays the scent home from as far out as it got, and now and then one does so by choice: a trail from nowhere still crosses the way home of haulers coming in loaded. A loaded hauler that crosses the scent follows it and gives its load to the mimics. The mimics live only on that ore. If they take too much, your colony dies out, and then the mimics starve too. If they starve out first, the run ends. You set how suspicious your haulers are of a trail home that disagrees with their own map, how many mimics there are, and where they nest.

## The biology

Many social parasites live off a host colony without fighting it. They copy the signals the host uses to tell nestmate from stranger, or home from elsewhere. *Maculinea* caterpillars mimic the chemistry and sounds of *Myrmica* ants, and workers carry them into the nest and feed them there. Beetles and other guests that live in ant nests do the same. A parasite that takes too much kills the colony it depends on, so the best a parasite can do is to take a lot, but not all. That is the usual trade-off of virulence against transmission. The receiver's side is frequency dependent, as with any mimicry: a host that trusts every signal is easy to drain, while one that doubts a little leaves a parasite something to live on. Sources are in `src/sim/research.ts`, under `mimic`.

The mission keeps to deception. Nobody is captured, enslaved or made sick: duped haulers walk home to the wrong nest, unload, and go back to work.

## How it works

- **Mimics** (`roles.ts`, `actMimic` in `sim.ts`) belong to the mimic colony, an opponent fleet with one role (vision 4, stride 4, capacity 0, cost 1). A mimic putters in a ring just outside its nest, so only a mimic passing through stands in the nest. Once rested (`Mimic.rest` seconds, varied by its own dice), it goes to the nearest deposit it has seen with ore within its range of the nest. At the deposit it turns home and lays the scent of the host's home (`Mimic.lay` a cell, up to `Mimic.cap`) every step of the way, into the nest. Going home, it keeps to scent already laid where it can, so the false trails merge into one lane. Then it rests again.
- **Blind trails.** A mimic that knows no deposit with ore in range heads out on a random bearing to the edge of its range. A deposit it sees on the way ends the search there. If it finds none, it lays the scent home from where the search ended, provided that is at least half its range out. On `Mimic.blind` of its trips (a quarter) it does the same by choice, though it knows a deposit, and keeps going past any it sees. It cannot know where any ore came from: a blind trail works only because it crosses the way home of haulers coming in loaded. `Trace.mimicry.blind` counts them.
- **Range stretches as the colony thins.** While puttering, a mimic counts the nestmates in its own sight, as a running average. That is its only cue to how many there are. At `Mimic.crowd` or more nestmates its range is `Mimic.range` cells, and it stretches toward `Mimic.far` as the count falls. Each search that finds no ore stretches that mimic's range by a further `Mimic.widen` cells (4), up to `Mimic.far`; reaching ore puts it back. So once the near deposits run dry, mimics range out to the next ones. A stretched mimic picks any deposit it knows within reach, not only the nearest, so a few mimics spread out.
- **The mimics' upkeep.** A mimic away from the nest burns `Mimic.walk` ore from its colony's store each time it moves, on top of the colony's growth upkeep (`Fleet.growth`: dearer to build and longer-lived than the host's agents). A mimic colony that gets nothing starves.
- **The scent of home** is a layer of its own on the host fleet (`Fleet.homeScent`), null on every other mission and fleet. It fades by `Mimic.decay` a tick. A loaded hauler standing on scent of at least `Mimic.smell` follows it, step by step and never back over its last 8 cells (`followHomeScent`). It cannot tell this scent from the smell of its own home. At the nest the trail leads to, it unloads as it would at home: the ore goes to the mimic colony's store and counts as that colony's delivery.
- **Suspicion** (`Config.suspicion`, 0 to 1). A hauler on the scent knows its own map of the way home. At each step that takes it no nearer home by that map, it doubts the trail with this chance. A hauler that doubts goes home by its own map and ignores the scent for `Mimic.wary` seconds (`Agent.waryUntil`). It uses only its own memory and its own fleet's dice; nothing tells it the trail was false.
- **Mimics and nest** (`Config.mimics`, `Config.nest`) are settings of the world, kept with the player's own, as `forgers` is on Lure. `follow()` writes the count into the mimic colony's crew, and `fleetBase()` puts its nest at `Mimic.sites[nest]`, carving the cells around it. With 0 mimics there is no mimic colony: its store is empty, its nest is not drawn, and the run is the baseline. No agent of the player's reads these settings.
- **Deposits start half full** (`DepositSpec.fill`): each holds half its most at the start and grows back as in Boom and Bust. A field that started full fed both colonies so well that suspicion hardly mattered.
- **The end.** No quota and no stars: the run lasts 25 minutes. The run ends early when either colony dies out. When the host dies out (`extinct()`), it ends even with mimics alive: without a host there is nothing left to watch. When the mimics starve out (none alive, and their store cannot pay for another), it ends too (`mimicsStarved()`): from then on it would be Boom and Bust. A run started with no mimics is never cut short this way. Because runs can now end early with the host alive, the report's what-if table on Mimic measures ore home a minute, with a colony that died out counted to the full 25 minutes (`Replay.rate`).
- **For the record only**, read by no decision: `Agent.duped` (the hauler is on the scent now), `Trace.mimicry` (ore given, haulers that took up the scent, doubts, mimic trips, blind trails, and ore given by deposit) and `Trace.mimicSeries` (both colonies' sizes, ore home, ore given, duped and doubted, sampled with the rest of the trace).

## What the player sees

- **On the map:** the scent of home is drawn in the host's trail colour with a red stripe, or a red speck zoomed out, only on cells the player's fleet has seen. A mimic is a small house in the host's trail colour, faint while it putters. A duped hauler carries the false trail's red stripe, as on Lure. A hauler lately suspicious wears a pale ring that fades as its wariness runs out. The mimics' nest is labelled MIMICS.
- **Live charts:** "The two colonies" (both populations), "Where your loads went" (ore home against ore given) and "Duped and doubting" (haulers on the scent now, and doubts so far). The run report draws them full size.
- **Settings panel:** suspicion (0 to 1), starting mimics (0 to 12) and the nest site. Mimics and nest lock once the run starts.

## Nest sites

The default site, **By your roads** (16, 30), is the one studied. **Beside your home** (12, 12) and **Mid-field** (38, 22) are there to explore. Their results were not verified during the mission's development, and the panel says so when one is chosen.

A later sweep of the other sites (20 maps and the mission's own seed, suspicion 0 to 1) found that Beside your home behaves like the default: a trusting host collapses, and the mimics do best at 0.1 and rarely starve first. Mid-field differs: a trusting host died on only 5 of 20 maps, the mimics did best at 0.05, and at suspicion 1 they starved first on 10 of 20, so the run ended early. A fourth site, Far corner (60, 5), was removed: it was too far from the host's roads to catch anyone, and the mimics starved first on nearly every map, so the run ended about 5 minutes in. The sweep is a check, not the lesson's evidence: the claim is tested only at the default site.

## The study

`studies/mimic.study.ts`: 20 seeds (`1000 + k × 7919`) and the mission's own seed (1724), full 25-minute runs at the default nest with 4 starting mimics, and a baseline with none. "Paired vs 0" is the mean difference in the mimics' ore against suspicion 0 on the same seed, with the share of seeds where it was higher.

| Suspicion | Mimics' ore | Paired vs 0 | Mimics' share | Host ore | Host died | Mimics starved first | Own seed: mimics / host |
|---|---|---|---|---|---|---|---|
| No mimics | – | – | – | 2176 | 0 | – | – / 2002 |
| 0 | 176 | – | 63% | 105 | 20 of 20 | 0 | 139 / 127, host died at 4.4 min |
| 0.05 | 560 | +384 (100%) | 53% | 494 | 2 | 3 | 514 / 480 |
| 0.1 | 831 | +655 (100%) | 46% | 958 | 1 | 0 | 847 / 943 |
| 0.2 (default) | 773 | +597 (100%) | 41% | 1105 | 0 | 0 | 884 / 1178 |
| 0.35 | 694 | +518 (100%) | 37% | 1185 | 0 | 0 | 711 / 1182 |
| 0.5 | 670 | +494 (100%) | 36% | 1208 | 0 | 0 | 674 / 1250 |
| 0.75 | 627 | +451 (100%) | 34% | 1203 | 0 | 0 | 678 / 1285 |
| 1 | 604 | +429 (100%) | 34% | 1200 | 0 | 0 | 553 / 1306 |

- **A host that trusts every trail feeds the mimics until it collapses.** At suspicion 0, all 20 host colonies died out, at 3 to 5 minutes, which ends the run with the mimics still alive. The mimics got the least of any setting.
- **The mimics do best against a host that doubts a little.** At 0.1 to 0.2 they took four to five times what they got from a trusting host. The more the host doubts beyond that, the more it keeps and the less the mimics get.
- **Barely doubting is the knife edge.** At 0.05 both colonies crash low. On 2 maps the host died out, and on 3 the mimics starved first and the run ended with the host alive, between 8 and 24 minutes in.
- **Even fully suspicious haulers give a third of their ore away.** A step on the scent that still brings a hauler nearer home is never doubted, and blind trails keep crossing the way home. At suspicion 1 no mimic colony starved.
- **Without mimics** the colony brings home about 2176 ore, so even the best setting costs it about half its ore.
- **Blind trails** are about 45% of mimic trips at the default, most of them searches that found no ore.

**Claim:** when your haulers doubt a trail home now and then (suspicion 0.2), your colony and the mimics live side by side for the whole run; when they trust every trail, your colony dies out within minutes. Measured on how long both colonies lived (the run ends when either dies out), with a 30 s tolerance. On 40 pairs: shown 40, against 0, even 0; at 0.2 both colonies lived the full 25 minutes on every map, and every trusting colony died out, between 3:20 and 7:19. On the mission's own seed: shown (the full 25 minutes against 4:22). Checked by `lessons-growth.slow.test.ts` from both sides.

The claim was first that the mimics get more ore from a colony that doubts a little than from one that trusts every trail (40 shown, 0 against, from 491 to 712 ore more). That still holds, and the mission's idea says so, but told from the parasite's side it made a collapsed run read as the lesson's success. The lesson is the two colonies living together, so the claim is now about that. The report's headline says the same in plain words: both colonies lived the full 25 minutes, or which one died out and when (`mimicOutcome()`).

## Tuning

The prototype pooled what mimics learned at the nest ("nest news"), a shared world model. That belongs only on Common Picture, so it was removed: each mimic knows only the deposits it has seen itself. Mimics that crowded the nest blocked duped haulers from unloading, so they now putter in a ring outside it. The mimic colony has no population cap, and nor does the host on this mission: the two colonies regulate each other. Suspicion was added after playtests showed mimics outnumbering a host that trusted every trail. Blind trails and a range that widens after an empty search were added after playtests showed mimics struggling once the deposits near their nest ran dry. A study of the blind share (0, ¼, ½) against widening (0 or 4 cells) found little between them: at suspicion 0.2 the mimics took 742 to 773 ore. The big change was a failed search laying its trail home at all, which kept the mimics alive at every suspicion of 0.1 or more. A quarter with widening took the most at the default, so those are the values. Rerun the study after changing `Mimic`, suspicion, growth or the map.
