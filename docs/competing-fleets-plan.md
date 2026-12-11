# Plan: competing fleets, then an evolving swarm

**Status:** all seven phases are built; the last, Co-evolution, is described in [coevolution.md](coevolution.md).
- **Phases 1 to 3:** fleets as objects, with every mission playing out exactly as before (the fingerprint test); a first two-fleet mission with per-fleet settings and a shared view; and Contested Ground's rival rebuilt as a fleet of its own.
- **Trimmed on 30 November:** the tournament study and the competition missions (section 3) are dropped, growth (section 4) becomes the first part of Evolution, and eavesdropping (section 2.5) waits until Evolution wants deception.
- **Since:** growth (phase 4) and Boom and Bust (4b), then hauler types and inheritance (5) and the Evolution mission (6), whose design is in [evolution.md](evolution.md).

See the phase table (section 6), what each phase did (the sections at the end) and the decisions (section 8). The plan covers four requests:

- a view of the map that lifts as *any* fleet discovers ground;
- options that are set per fleet;
- a mission type whose lesson is competitive advantage: how one approach out-competes another and comes to dominate;
- a foundation for the final mission type, a swarm that evolves under pressure from the environment, a rival, or both.

## 1. Where the code stands

The game is built around one fleet. A rival exists only on Contested Ground, as a separate, hand-written behaviour (`actRival`, `actRaider`) bolted onto that fleet. (This section describes the code before phase 1; phase 3 retired that behaviour.)

| Assumption | Where | Size |
| --- | --- | --- |
| One config, `s.cfg`, read by every agent | `sim.ts` (64 reads, mostly `comm`, `drop`, `range`, `board`), `report.ts`, `drawMap.ts` | Large, but mechanical |
| One list of agents, one base, one delivered count | `s.agents`, `s.base`, `s.delivered`, `s.trace` | Medium |
| One trail layer, one set of radio pings, one board | `s.ph`, `s.pings`, `s.picture` | Small |
| One player's view of the map | `s.seen`, lifted by the player's agents only (`reveal` skips rivals) | Small |
| One saved settings object per mission | `storage.ts` (`Record<missionId, Settings>`), `useGame.configure` | Small |
| A lesson compares the player's run with one other run | `lessons.ts` (`judge`, `other`) | Medium |

None of this is hard to change. It has the same shape as the change that gave every agent its own map: one shared thing becomes one per owner, and an accessor that only works during an agent's turn keeps decisions honest (`mind(s)`).

## 2. The fleet model

**A `Fleet` becomes a first-class object.** The world (grid, rock, rubble, deposits, events, the clock) stays on `Sim`. Everything that belongs to a side moves onto its fleet:

```ts
interface Fleet {
  id: number;            // 0 = the player's fleet (or "Fleet A"), 1 = "Fleet B", ...
  name: string;          // "Your fleet", "Rival", or a species name later
  hue: string;           // drawn colour token
  base: Point;
  cfg: Config;           // comm, crew, range, hops, memory, curiosity, policy, aggression, contest...
  startCfg: Settings;
  budget: number;
  delivered: number;
  ph: Float32Array;      // its trail layer: its own scent, read only by its own agents
  pings: Ping[];         // its radio rings
  picture: Picture | null; // its board, where the mission offers one
  seen: Uint8Array;      // ground its agents have seen (for drawing only)
  rand: () => number;    // its own dice (see 2.4)
  trace: FleetTrace;     // delivered over time, activity, waiting, raids suffered...
}
```

- **Agents.** All agents stay in one `s.agents` list, each with `a.fleet` (an index). The existing `team` field becomes `fleet`.
- **Config during a turn.** `s.cfg` reads inside agent behaviour become `cfg(s)`, which returns the acting agent's fleet config and throws outside a turn, as `mind(s)` does. Decisions then cannot read another fleet's rules. World-level settings, such as how often the canyon caves in, move to `s.world`.
- **Signals stay inside a fleet.**
  - Radio is heard only by the sender's own fleet.
  - Trails are laid on, and read from, the sender's fleet's layer.
  - Each fleet has its own board.
  - This is the "what agents know" rule carried to fleets: by default no agent learns from another fleet except by seeing what it does. The one exception is eavesdropping, a per-fleet option (2.5).
- **Physical interactions stay shared.** Deposits, rock, rubble and occupancy are one world. Depletion couples the fleets, which is stigmergy between fleets as the ontology already records. Blocking is physical: when agents of two fleets meet, each applies its own fleet's right-of-way rule. A Stubborn agent never yields; a Priority agent compares ranks across fleets.
- **Contested Ground moves onto the model.**
  - The rival becomes an ordinary fleet: the survey becomes a fleet option (`prior: 'survey'`), comm is silent, and there are no scouts.
  - Pushy behaviour becomes a fleet option (`aggression: 'none' | 'pushy'`), and raiders become a role any fleet can field (a `raider` in `ROLES`, costing a slot). (Later replaced: raiders became **guards**, and only guards push. See [rival-fleets.md](rival-fleets.md).)
  - `actRival` and `actRaider` are retired: a rival harvester is a hauler.
  - The mission and its lesson stay. Its numbers are rechecked, since a hauler's rules differ in detail from `actRival`'s.

### 2.1 Doing it without breaking anything

1. Before any change, record a **fingerprint** of every mission. For each mission on its own seed and 10 others: ore, the tick it ended, raids, waiting time, and a hash of every agent's final position. Store it as a test fixture.
2. Introduce `Fleet` with exactly one fleet on every mission. `s.cfg`, `s.base` and the rest become getters onto `fleets[0]` during the migration. The fingerprint must match **exactly**.
3. Move reads to `cfg(s)` and `fleetOf(s, a)` file by file. The fingerprint must still match after each file.
4. Port Contested Ground to two fleets. Its fingerprint will change (deliberately), so rerun its study and lesson check, and record the new numbers in `docs/rival-fleets.md`.

### 2.2 The shared view

- **Player's view.** `s.seen` becomes the union of every fleet's `seen`. The map lifts as any fleet discovers ground, and agents still never read it.
- **View control** above the map, on missions with more than one fleet: **Both fleets** (default) · **Fleet A sees** · **Fleet B sees**. This costs one mask per fleet and shows plainly how differently the two fleets know the field.
- **Fleet colour.** Each fleet gets a colour, shown on its agents (an outline or tint), its base, its trails and its radio rings. Fleet A keeps today's palette. Fleet B gets a second family of colours: red keeps meaning danger, so B gets an outline ring in its hue. The legend shows each fleet's swatch.

### 2.3 Per-fleet options in the UI

- **Fleet tabs.** On multi-fleet missions, a tab strip at the top of the settings column (**Fleet A | Fleet B**) chooses which fleet the panels edit. Every existing panel works unchanged against `selectedFleet.cfg`, and `configure(patch)` becomes `configure(patch, fleetId)`.
- **Which settings are per fleet:**
  - fleet mix and budget split, how they share news, radio range, relay hops, trail memory, curiosity, right of way;
  - board link, where offered;
  - aggression (pushy, raiders) and the response to rivals (work alongside, keep clear);
  - the prior (survey or not);
  - eavesdropping: read rival trails, overhear rival radio (2.5).
- **World settings,** above the tabs: the map, time, cave-ins and rockfalls.
- **Budget.** Equal by default, so a contest is fair. A handicap setting can come later.
- **Saving.** Storage becomes `Record<missionId, { fleets: Settings[] }>`, with a one-way migration that reads today's single settings object as Fleet A.
- **HUD and report.**
  - The HUD shows each fleet's ore and share of everything delivered.
  - The chatter log, inspector and legend label each agent with its fleet.
  - The run report draws one ore line per fleet, plus **share over time** (the dominance chart).
  - "Same map, one change" varies one setting of one fleet at a time.

### 2.4 Dice per fleet

Today one random stream drives every agent. With two fleets, changing Fleet B's crew would reshuffle Fleet A's dice, and "same map, one change" could no longer tell a rule's effect from luck. So:

- each fleet draws from its own stream, seeded from the run seed and the fleet id;
- the world (map, events, rockfalls, turn order) keeps its own stream.

The fingerprint in 2.1 checks that single-fleet missions keep their dice. Done through a getter, `s.rand` can stay the world stream for them.

### 2.5 Eavesdropping, a fleet option

Two per-fleet switches, both off by default:

- **Read rival trails.** This fleet's haulers follow the other fleet's scent as well as their own, when they have no lead of their own. Some species follow another species' pheromone trails to its food.
- **Overhear rival radio.** This fleet's agents hear the other fleet's broadcasts when within range of the sender, ore reports and map snapshots alike. What they hear counts as second-hand (`Mind.heard`), like any radio news.

How it works and what it means:

- **Mechanics.** Trails stay one layer per fleet, and an eavesdropping hauler reads both layers. Radio stays one channel per fleet, and an eavesdropper is added to the other channel's listeners. Nothing changes for the fleet overheard: it does not know, and pays nothing.
- **Ontology.** A signal received by someone it was not meant for is still a signal, an intercepted one, never stigmergy. `ontology.md` and `world-models.md` get a row each: an eavesdropper learns from another fleet only through that fleet's own signals.
- **What it shows.** A trail is a lasting record any eavesdropper can follow, while radio is gone once said and only those in range at the moment hear it. That trade-off gets its own claim in the tournament (section 3): does a trails fleet lose more to an eavesdropper than a radio fleet does?

## 3. The competition mission type (dropped)

**Dropped on 30 November.** Contested Ground already teaches competition between fleets with one clear advantage, and Two Fleets showed that on a mirrored field how fleets share news hardly decides the split (radio against trails, 0/0/40). A tournament and two more missions would cost a great deal of balancing for a lesson the game largely has. Where strategies change under pressure is Evolution (section 5). The design below is kept as a record; `objective: 'share'` exists already as share scoring for any run with more than one fleet.

**Lesson:** *different approaches carry different competitive advantages, and which one wins depends on the environment.* A fleet whose way of working suits the field takes more of it, and, once ore pays for new agents (section 4), grows while the other shrinks. That is how one species out-competes another and comes to dominate.

**Shape of a competition mission:**

- **Two fleets with mirror-image bases** on a point-symmetric map, so neither side has the better ground.
- **Scoring by share, not quota** (decided). A fleet "wins" with more than half of all ore delivered by the storm. A *dominant* win is two thirds or more. The quota and the win/lose rule generalise to `objective: 'quota' | 'share'`.
- **The player sets both fleets** (decided). It is a lab for comparing approaches. Each mission ships with defaults that pose a question, such as Fleet A on trails against Fleet B on radio.
- **Growth is on** (decided, section 4): ore pays for new agents, so an advantage turns into a bigger population, and the share-over-time chart shows one population displacing the other.
- **Fair checks.** Every comparison runs twice per seed, with the fleets' bases swapped, so map side cannot decide it. `judge` gets a two-fleet form: the claim names an approach, and the measure is its share averaged over both sides.

**Missions, one idea each, chosen by a study before any is built:**

1. **Head to Head** (rank 5). One field, trails against radio, equal budgets. The claim is whichever the study shows, for example: on many small, short-lived deposits, radio's speed outweighs its 3-slot cost.
2. **Two Niches** (rank 5). The same two approaches on a second map where the advantage flips, for example a few large, distant deposits, where a trail is a lasting road and radio's slots are better spent on haulers. The lesson is the pair: **no approach dominates everywhere**. The environment selects.
3. **Contested Ground**, kept as its own mission (decided), rebuilt on the fleet model in phase 3: hostility, and whether keeping clear pays.
4. **A mission on eavesdropping**, if the tournament shows a clear claim, for example that a trails fleet feeds an eavesdropper and a radio fleet does not.

A **tournament study** (`studies/tournament.study.ts`) comes first. It plays every pair of a short list of approaches against each other: silent, trails, radio, radio with relay, survey and silent, scouts-heavy, hauler-heavy, aggressive, and each with and without eavesdropping. It covers several map types, 40 seeds each, both sides. The resulting table of share by pairing and map is the evidence for which missions to build and their claims. It belongs in a new `docs/competition.md`.

## 4. Growth: turning advantage into dominance

Share alone shows advantage. *Dominance*, one population displacing another, needs populations that change in size. Growth is the first part of Evolution (decided 30 November), as a level setting (`growth: { cost, cap, life }`), off unless a level turns it on, so every existing mission's fingerprint stays unchanged:

- **Reproduction.** A fleet turns ore at its base into new agents: every `cost` ore (say 8) spawns one agent of the kind its crew mix calls for, up to a cap. The ore spent is kept apart from the ore delivered, so scoring is unchanged.
- **Attrition.** Agents wear out: each has a working life, drawn per agent from its own fleet's dice. Whether a guard can also end an agent's life is left for Evolution to decide.
- **A newborn knows nothing yet** but where its base is: it starts with a blank map, so the world-models rule holds.
- **The field must last.** A population needs ore over many generations, so a growth level needs deposits that resurface (as on Running Dry); a field mined out in five minutes cannot carry one.
- **What it shows:** a fleet that gathers faster grows, takes still more, and squeezes the other out (competitive exclusion), unless the map gives each a niche it alone exploits well (coexistence). The share-over-time chart becomes population-over-time, alongside ore.

This is the bridge to evolution: once agents are born, they can inherit.

## 5. The final mission type: an evolving swarm

> **Settled on 5 December** ([evolution.md](evolution.md)). This section is the design as first sketched, kept for its ideas.
> What was built differs:
> - **The trait:** one trait, a speed-against-capacity trade-off, in four hauler types. Not a genome of many dispositions.
> - **The pressure:** near ore whose regrowth fades.
> - **No rival:** one fleet only.
> - **The player sets** mutation and the fade, not the starting population.
>
> A rival as the pressure is phase 7, Co-evolution ([next-phases.md](next-phases.md)).

Built on fleets with growth. Each **agent carries a genome**: the dispositions that today are set per fleet or drawn once per agent (`VARY`). For example:

- the chance a newborn becomes a scout;
- curiosity, patience (Shuffle's give-up), and the threshold for keeping clear of rivals;
- a speed-against-capacity trade-off (fast and light, or slow and strong);
- the digging threshold (from All Hands).

- **Inheritance.** A newborn copies the genome of an agent that brought the ore that paid for it, with small mutations. Fitness is not scored by anyone: agents that deliver more leave more offspring.
- **Pressures, as level settings:**
  - **environment:** ore that moves, rockfalls, deposits that suit scouts or haulers;
  - **rival:** a second population, fixed or itself evolving;
  - or both.
- **What the player sets:** the starting population, the mutation rate, and the pressures. The player then watches the population drift. They do not set the rules.
- **What it shows:** trait distributions over time (a histogram strip per trait, like the activity charts), population per fleet, and ore. A claim, for example: under a guarding rival the population's keep-clear disposition shifts, and shifts back once the rival is gone. **The direction is for a study to find, not to assume:** on Contested Ground keeping clear does *not* pay on trails (a hauler that turns away knows of nowhere else to go), so on trails selection may favour working alongside; on radio it may favour keeping clear.
- **Most dispositions are not per agent yet.** Speed and capacity are drawn per agent (`VARY`), but independently, not as a trade-off. Curiosity and keeping clear (`contest`, an on/off choice) are fleet settings, and patience (`SHUFFLE.giveUp`) and the keep-clear timings (`RIVAL.avoid`, `detour`) are game-wide constants. Each trait that evolves has to become a number on the agent first, filled from the fleet's setting so that missions without evolution play exactly as before.
- **Runs** are long: many generations. They need the existing 8× speed plus a fast-forward that skips drawing. Studies run headless.
- **Responses a pressure might select for** (ideas, 29 November): Contested Ground keeps its two fleets equal but for the rival's hostility and the player's choice to keep clear, so it shows how two fixed strategies interact. Evolution is where strategies themselves change under pressure. An overly aggressive rival might select for:
  - more aggression in return (raiders of one's own);
  - **deception:** laying scent that looks like the rival's and leads nowhere. This needs a fleet able to sense another fleet's scent (eavesdropping, section 2.5), and deceptive scent is still a signal, a false one, in the ontology;
  - **defence:** agents that form a wall around rival agents or around deposits. Blocking is physical interference, neither signal nor stigmergy;
  - changes in agent capabilities (speed, capacity, vision) and in fleet mix.
- **Ontology:** inheritance is neither a signal nor stigmergy. It is a third channel, from parent to offspring, carrying dispositions, not news. The world-models rule holds: a genome is how an agent is built, not anything it knows about the map. Both docs get a row.

## 6. Phases

| Phase | Delivers | Done when |
| --- | --- | --- |
| 1. Fleets, no behaviour change (done) | `Fleet`, `cfg(s)`, per-fleet trails/radio/board/dice, fingerprint test | Every mission's fingerprint matches exactly; tests and lesson checks unchanged |
| 2. Shared view and fleet UI (done) | Union view and view control, fleet colours, fleet tabs, per-fleet saved settings with migration, two-fleet HUD | A two-fleet test map is playable with different comm per fleet; old saved settings load as Fleet A |
| 3. Contested Ground on fleets (done) | Rival as a fleet; `prior`, `aggression`, raider role; `actRival` retired | Its study and lesson check rerun and the doc updated; the claim still holds |
| 4. Growth (done, PR 27) | `Level.growth` (births from ore, a working life per agent, a cap), ore that regrows, surfaces or comes up buried, colony charts and HUD tile; agents as machines, one per cell | Tests cover births, deaths and the cap; a study shows a population that neither explodes nor dies out over many seeds |
| 4b. Boom and Bust (done, PR 28) | The limits-to-growth mission: a colony panel, booms and busts measured (`cycles.ts`), a colony story in the report | A colony held to 40 beats one that may grow to 150, 40/0/0 over 40 seeds and on its own seed; every other fingerprint unchanged |
| 5. Hauler types and inheritance (done, PR 36) | Four hauler types trading speed against capacity; a newborn takes the type of a hauler whose ore came home lately, with mutation; near ore whose regrowth fades; ontology and world-models rows (inheritance: a third channel, parent to offspring) | Every existing fingerprint matches exactly; tests cover types, inheritance, mutation and the fade; a study shows the colony turning heavy, then light |
| 6. Evolution (done, PRs 37 to 39) | The Evolution mission, type colours on the map, type charts, live charts under the map on every mission, 64× and Max speeds | The colony turns heavy, then light, on 40 of 40 new seeds and on its own seed; with no fade it stays heavy |
| 7. Co-evolution (done) | A mission where the rival's guards are the pressure and the rival evolves too; see [next-phases.md](next-phases.md), phases G and H | To be agreed with the user |
| Dropped | Tournament study, Head to Head, Two Niches; eavesdropping (section 2.5) parked until Evolution wants deception | – |

Each phase ships as its own PR, merged once CI passes and the user says so. Phases 1, 2 and 4 were the bulk of the engineering; phases 4b, 5 and 6 were mostly design and balance, driven by studies, and phase 7 will be too.

## 7. Risks

- **Performance.** Two fleets roughly double the agents, and growth adds more. Profile Sandbox-sized runs after phase 1; the lesson-check test already takes about 3 minutes on CI.
- **Balance noise.** Contests amplify luck: an early find snowballs, especially with growth. That is why there are side swaps, 40 seeds, and the own-seed check.
- **UI weight.** Two sets of controls double the settings column. Tabs keep one fleet on screen at a time, and the world settings stay short.
- **Scope creep.** Alliances and three or more fleets fit the model but are left out until a mission needs them.

## 8. Decisions

1. **Who controls Fleet B:** the player sets both fleets on competition missions, a lab for comparing approaches; each mission ships with defaults that pose a question.
2. **What winning means:** share of all ore delivered by the storm; more than half wins, two thirds or more is dominance.
3. **Eavesdropping:** yes, as two per-fleet options, read rival trails and overhear rival radio, off by default (2.5). Parked on 30 November until Evolution wants deception.
4. **Contested Ground:** kept as its own mission, rebuilt on the fleet model (phase 3).
5. **Growth:** the first part of Evolution (30 November; it was to come with the competition missions, which are dropped).
6. **Competition missions and the tournament study:** dropped (30 November; section 3).

## Phase 1: what was done

- **`Fleet`** (`types.ts`): id, name, base, rules (`cfg`, `startCfg`), ore delivered, its own trail layer, radio rings, board, seen ground and dice. `Sim.fleets` holds them; every mission has one.
- **Agents read their own fleet.** `cfgOf(s, a)`, `fleetOf(s, a)` and `roll(s, a)` replace the global config, base and dice in every agent behaviour: radio, trails, the board, digging, right of way, target choice. Radio repeats and live board syncs run per fleet; trails fade by each fleet's own memory. `Agent.fleet` says which fleet an agent is in. Contested Ground's rival is still in fleet 0 (as `team` 1) until phase 3.
- **The UI reads the player's fleet** through `player(s)`. The Sim no longer has `cfg`, `base`, `delivered`, `ph`, `pings` or `picture` of its own. (Forwarding them with getters made the whole simulation about half again slower, because V8 then looks up every property of the Sim the slow way; explicit reads cost nothing.)
- **World dice** (turn order, the map, cave-ins) stay on the Sim. Fleet 0 shares the world's stream, so a one-fleet mission rolls exactly the same numbers as before.
- **Fingerprint test** (`src/sim/fingerprint.test.ts`): 308 runs, every mission at its defaults and under 12 other rule sets (silent, trails, radio with relay, each right-of-way rule, both board links, each rival stance, beacons), compared down to every agent's position, cargo and cooldown at the end. It matched exactly after the refactor. Tests (73) and the build pass, and the game runs with no errors in the browser, rules changed mid-run included.

## Phase 2: what was done

- **Several fleets per mission.** `Level.fleets` lists the fleets past the player's (name, base, defaults over the mission's). `createSim` takes one config per fleet; a fleet given none starts on `fleetDefaults`. Fleets past the first roll their own dice, seeded from the run seed and the fleet's number, so changing fleet B never reshuffles fleet A.
- **Signals stay inside a fleet.** Radio reports, map snapshots, rival warnings and crowding (claims heard) reach only the sender's fleet; a fleet's beacons space themselves only from its own; each fleet lays and follows its own scent. Tests show a silent fleet A never holds a report it heard while fleet B radios, and never carries scent while fleet B lays trails.
- **The report and HUD follow the player's fleet** for everything that was already there (first sightings, when news reached a hauler, chatter, activity, waiting); every fleet's ore is sampled (`Fleet.series`). Agents past fleet A are labelled with their letter (B·H3). Replays and lesson checks rebuild the other fleets on the rules they started with (`otherFleets`).
- **The view.** The fog lifts where any fleet has looked; **Map shows** switches to one fleet's sightings (`Fleet.seen`). Fleet B's agents are ringed in green, and its base, trails, radio rings and live-link reach are green too. The legend explains it.
- **Per-fleet settings.** Tabs above the settings choose the fleet the panels edit (`configure(patch, fleet)`); the inspector reads the selected agent's own fleet. The player's fleet keeps the old saved-settings key, so nothing needed migrating; other fleets are saved under `swarm-dispatch-fleet-settings`. Reset settings resets every fleet.
- **HUD and report.** One ore counter per fleet, with its share of all ore; the report's ore chart draws every fleet's line.
- **Two Fleets** (mission 12, rank 5): a point-symmetric medium map, fleet A on trails against fleet B on radio by default, no quota (it runs to the storm, as an experiment does), and no checked claim yet. With the same rules on both sides the two fleets take within 5% of each other's ore over 12 seeds (a test); with these defaults the field is mined out and they split it about evenly, so balance is left for the competition missions (phase 5).
- **Checks.** All 308 earlier fingerprints match exactly (28 added for Two Fleets). Tests (78) and the build pass. In the browser: tabs, per-fleet settings, the view control, the HUD, the legend and the report work with no errors.

## Phase 3: what was done

- **The rival is a fleet.** Contested Ground lists it in `Level.fleets` as an `opponent`: a fleet the player does not set, so it gets no tab, no settings of its own in the panels, and its red drawing, HUD tile, legend group and log lines (`RIVAL`). `rivalFleet(s)` finds it and `played(s)` lists the fleets the player sets. `Sim.rivals`, `rivalBase`, `rivalDelivered`, `rivalSeen`, `Trace.rival` and `Agent.team` and `raider` are gone; the rival's agents are in `s.agents` with `fleet` 1.
- **New fleet options**, all per fleet and read only through the agent's own fleet (`cfgOf`):
  - `prior`: `'none'` or `'survey'`, a survey of where the deposits were before the run. The rival's is a survey.
  - `aggression`: `'passive'`, `'pushy'` (gives way to no agent of another fleet, shoves past them, and its haulers jostle them) or `'hostile'` (pushy, and its raiders go out).
  - `pick`: how silent haulers choose among known deposits, `'spread'` (the usual: at random, nearer more likely) or `'nearest'`. Not in the plan; added because the rival's haulers, picking the usual way, spread over the field while its raiders guarded the nearest deposit, and keeping clear then helped much less. See [rival-fleets.md](rival-fleets.md).
  - `FleetSpec.budget` and `FleetSpec.roles`: a fleet's own slots and agent types. The rival has 13 slots, haulers and raiders.
- **The raider role** (`raider` in `ROLES`, costing a slot). A fleet fields its raiders only while hostile; their slots stay spent otherwise.
- **The stance stays the player's choice.** The `rival` setting is a setting of the world kept with the player's own (like cave-ins): it sets the rival fleet's `aggression` when the run is built, when it changes, and in replays. So the run report's "a hostile rival" rows, the lesson check and saved settings work as before.
- **Between any two fleets.** Shoving, jostling, raiding, warnings of rivals and keeping clear act between agents of different fleets, by each one's own `aggression` and `contest`. Raiders hunt any other fleet's loaded haulers.
- **Checks.** Fingerprints: all 28 of Contested Ground's changed, as meant; so did Two Fleets' 4 runs with keep clear on, because keeping clear now works there too. The other 304 match exactly. Tests (85) and the build pass. `studies/rivals.study.ts` and the lesson check were rerun: the claim holds, 20 shown, 2 against, 18 even, and shown on the mission's own seed. Two studies read the player's ore as `s.delivered`, which had not existed since phase 1; they read `player(s).delivered` now.
- **Still counted for the player's fleet only**, as before: the report's first sightings, news delay, activity shares, waiting and the debrief's `unheard`. Raids, ore lost to them and shoves are counted for the whole run (`Sim.spilled`, `raids`, `shoves`), not per fleet; with one aggressor that is the same thing. Phase 5 may want them on `Fleet`.

## Phase 4: what was done

PR 27, 2 December. Design and studies in [growth.md](growth.md).

- **Growth** (`Level.growth`), off unless a mission sets it:
  - births from the store, with deaths of age and of hunger, upkeep and a cap;
  - a newborn is the type furthest below its share of the crew mix, and knows only its base and the survey.
- **Ore that lasts:**
  - it regrows in place, slower to work when thin, with optional seepage;
  - or it surfaces on open ground;
  - or it comes up buried under rubble for diggers to uncover.
- **Agents as machines:** two agents never share a cell, on the base and deposits too.
  - Priority keeps one exception: a loaded hauler gets past an empty agent.
  - A test checks every mission tick by tick.
- **Checks:** every mission was rechecked over 40 seeds and its own seed, and the fingerprint was rewritten on purpose, since play changed.

## Phase 4b: what was done

PR 28, 3 December. Boom and Bust, a mission on the limits to growth. Design in [growth.md](growth.md).

- **The player sets** how the colony grows, not how it shares news: most agents, birth cost, upkeep, working life and regrowth.
- **Booms and busts are measured** (`src/sim/cycles.ts`): extinct, collapse, cycles or steady. The run report tells the colony's story.
- **The lesson holds** on the mission's own seed and 40/0/0 over 40 seeds: a colony held to 40 agents brings home more than one that may grow to 150, 1609 ore to 1363.
- **Checks:** every other fingerprint was unchanged.

## Phase 5: what was done

PR 36, 6 December. Design, study and research notes in [evolution.md](evolution.md).

- **Types:** on a growing colony whose fleet sets `evolve`, each agent is one of four types. On a hauler the type sets capacity and pace, from light (1 unit, 0.8×) to heavy (4 units, 1.4×).
- **Inheritance:** ore home is credited to the type that brought it. A newborn takes the type of a hauler behind the latest 40 units, chosen in proportion, or one type either side at the mutation rate. Nobody scores fitness.
- **The pressure:** a deposit can regrow a fixed amount a minute and fade on the colony's schedule.
- **Ontology:** inheritance is a third channel, parent to offspring. A newborn inherits its parent's type, never what its parent knew.
- **Checks:**
  - every existing fingerprint matched exactly;
  - 8 new tests;
  - the study shows every seed turning heavy, then light, and staying heavy with no fade.

## Phase 6: what was done

PRs 37 to 39, 6 December.

- **The Evolution mission** (rank 4, natural selection), PR 37. The player sets mutation and the fade.
  - Haulers are drawn in their type's colour and size.
  - The report charts the colony's make-up and the ore each light and heavy hauler brings home.
  - The what-if rows are Evolution's own.
- **The lesson holds** on 40 of 40 new seeds and on its own seed. A test checks that every what-if row, on every mission, changes the rules it replays.
- **Live charts under the map on every mission**, PR 38. Each mission shows the report chart that carries its lesson, as the run goes. Contested Ground and Two Fleets get a new chart: each fleet's ore over time.
- **64× and Max speeds**, PR 39. A frame budget replaces the 12-step limit, and Max redraws the map about ten times a second. A run comes out the same at any speed.
