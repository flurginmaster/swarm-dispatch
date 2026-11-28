# Swarm Dispatch

A browser game about multiagent systems. You never move a unit: you set the rules an autonomous fleet follows, then watch what the group does with them.

A fleet of scouts and haulers works a fogged grid to bring ore back to base before a storm hits. Each agent only acts on what it has seen or heard: it targets deposits it has a report of, plans routes on its own map, around rock it has seen itself (unseen ground counts as open until it looks; no map is shared by the fleet), and judges crowding from the destinations it can hear on the radio. You choose:

- **Fleet mix:** a fixed budget split between scouts (fast, see 7 cells, carry nothing), haulers (carry ore, see 2 cells) and, where a mission offers them, beacons.
- **How they share news:** Silent, Trails (a fading scent; a scout that spots ore walks to it, then lays the trail home from there), or Radio (sightings reach only agents within radio range, costs 3 fleet slots, free on All Hands).
- **Radio range and relay hops:** how far a broadcast carries, and how many times agents may pass on news they only heard.
- **Beacons and spacing:** beacons walk out toward the farthest news, plant themselves a set distance past the last beacon they passed, and relay everything they hear.
- **Trail memory and curiosity:** how long scent lasts, and how often a hauler ignores a lead.
- **Right of way:** Stubborn, Shuffle or Priority, for when agents block each other.
- **Board at base,** on Common Picture: no board, a board agents read and write only at base, or a live link that reaches agents near base (costs 3 fleet slots).
- **Who digs,** on All Hands: every agent is a worker. Set the threshold its urge to dig must pass, how far apart the workers' own thresholds lie, and how far the urge must fade before a digger goes back to hauling.
- **Diggers, the drop rule, worn paths and cave-ins,** on Shifting Ground: diggers (slow, see 4 cells, carry 4 units) work the biggest pile in sight and take from its thinnest cell. The drop rule sets where a load goes. **Clear out** (the default) takes only rubble where the rock closes in and carries it to open ground, such as the spoil chambers off the canyon, where spoil heaps may pile high. The older rules drop a load a few cells away, never onto or next to a pile bigger than the pile limit: heaped on the biggest pile nearby, spread where rubble is thinnest, or carried off until the rubble around thins out. Diggers can also keep off ground haulers have worn into a path. You also set how often the canyon caves in.

Every run ends with a **run report**: a short account of what happened (when each find was spotted, how long news of it took to reach a hauler, where the haulers' time went); **what the mission teaches**, with its claim tested on your run against the other side of the claim on the same map and dice, and on new dice, and an honest verdict when the run went the other way (see [docs/lessons.md](docs/lessons.md)); ore home over time with the key moments marked, a table of every deposit, and **Same map, one change**, which replays the run from your opening rules with one rule changed at a time. Each replay uses the same map and dice as your run, plus four more runs with new dice to show whether a result was luck. Changing rules before you press Start rebuilds the run from its seed, so the replay of your own rules matches what you watched.

Your settings are remembered per mission, across Try again, mission switches and reloads. **Reset settings** puts a mission back to its own defaults.

No two agents are identical. Each one's time per step is drawn within ±20% of its role's, and a digger's load within ±20% of 4 units, once when it is made, so some are simply quicker or stronger than others. The inspector shows how a selected agent compares. Runs stay repeatable from their seed. See [docs/variation.md](docs/variation.md).

On the map, an empty hauler turns violet while it heads out on a lead (a trail or a radio call), and goes back to blue once it loads ore or loses the lead. Beacons are pink diamonds; planted ones get a ring, and dotted lines join beacons close enough to hear each other. Diggers are tan squares, with a brown core while they carry rubble. Rubble is brown, and each block is sized by how much rubble the cell holds. Ground haulers have worn into a path shows a little lighter.

Trails and radio are signals: they exist to inform. Stigmergy, in this game, is narrower: work changes the environment, and the changed environment steers later work. See [docs/ontology.md](docs/ontology.md).

The Introduction button, left of Mission 1, opens a sheet on the agents, what shapes a swarm, the ways agents affect each other, patterns to watch for, and what each mission teaches. It opens by itself on the first visit.

**Complexity profiles.** Each mission is rated from 1 to 3 on five dimensions (`DIMENSIONS` in `src/sim/levels.ts`):
- the trifecta of **environment**, **agent build** and **purpose**;
- **connectivity**;
- **time**.

Each rating comes with a note on what puts the mission there.

**Complexity rank.** Each mission also has a rank from 1 (Simple) to 5 (Advanced), defined in `COMPLEXITY`. The rank follows the profile, and a test keeps the two in order. Each dimension tops out at 3, so the top missions can tie; rank 5 is for agents that switch role (All Hands), and later for rival fleets.

**Patterns to watch for.** This section names recurring System Dynamics patterns and the missions that show them:
- crowding;
- late news;
- herding;
- a tipping point;
- a fix that moves the problem;
- everyone acting at once;
- gridlock.

| Mission | Complexity | Idea it teaches |
| --- | --- | --- |
| First Light | 1 | Division of labor |
| Needle Field | 2 | Persistent signals vs. broadcast: a scent trail left on the ground, or radio |
| The Gap | 2 | Coordination and deadlock |
| Running Dry | 3 | Adapting to change |
| Echo Canyon | 3 | Networks and relays: far finds only reach base if agents pass news on |
| Shifting Ground | 4 | Stigmergy, as a 12-minute experiment with no quota: nobody communicates, the canyon road keeps caving in, and diggers keep it open only by reacting to rubble, the rock around it and the path haulers wear. Left alone, the canyon fills and the short way closes for good. The report measures how long the road stayed open, whether it was still open at the end, and what that cost |
| Free Play | 3 | Emergence, on a random map |
| Sandbox | 4 | Emergence at scale: a large random map with 52 agents, beacons included |
| All Hands | 5 | Task switching: every agent is a worker that hauls or digs, and switches by its own threshold as its urge to dig builds and fades. Rockfalls close or narrow the only road. Digging is a last resort, and each worker knows only what it has seen, so it finds a blockage by walking up to it; on the radio, workers tell those nearby what they have just seen change. See [docs/task-switching.md](docs/task-switching.md) |
| Common Picture | 4 | Shared situational awareness: a board at base holds one picture for the whole fleet, which agents upload to and read only when linked to it. A human and machine idea, set against radio between peers, on a map where ore runs out and new ore surfaces far out. See [docs/common-picture.md](docs/common-picture.md) |

The run report shows how the run moved over time, not just its totals:
- **Ore chart:** your rules replayed on new dice appear as faint lines behind this run's ore line, with the spread they cover.
- **Activity over time:** how many haulers, and diggers, were doing each thing moment by moment.
- **Shifting Ground stock and flows:** the canyon as a stock, rubble falling in against rubble carried out, with the crew's clearing capacity against the rate of collapse.

Maps come in four sizes (44 × 28 up to 132 × 84 cells), set per mission. Scroll or pinch to zoom, drag to pan, click the minimap to jump, and select an agent then press Follow to ride along.

## Run it

Requires Node 20 or later.

```sh
npm install
npm run dev        # http://localhost:5173
```

Other scripts:

```sh
npm test           # simulation tests (Vitest)
npm run build      # type-check and production build into dist/
npm run preview    # serve the production build
npm run study:diggers  # balance study for the Shifting Ground experiment (a few minutes)
npm run study:variation  # what changes when agents differ in speed and capacity (several minutes)
npx vitest run --config studies/vitest.config.ts studies/picture.study.ts  # Common Picture: every board link and comm across seeds
npm run study:switching  # All Hands: threshold, spread, gap and radio across seeds (GRID=spread,gap,threshold,radio,both,fair)
```

## Shipping changes

Work on a branch, commit, then:

```
npm run ship                  # test and build locally, push, open a PR (or update it), label it automerge
npm run ship -- --watch       # the same, then wait for CI and report
npm run ship -- --no-merge    # open the PR but leave the merge to you
npm run ship -- --skip-checks # skip the local test and build
```

CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs `npm test` and `npm run build` on every pull request and every push to main. When a pull request carries the `automerge` label and both pass, CI squash-merges it and deletes the branch. To stop a merge, remove the label before CI finishes. The repository is private on GitHub's free plan, so GitHub's own auto-merge and branch protection are not available; nothing stops a direct push to main or a manual merge of a failing PR.

## Project layout

```
src/
  sim/          pure simulation, no DOM: runs in the browser and in Node tests
    grid.ts       map sizes, the Grid class (indexing, legal steps, path fields), seeded RNG
    roles.ts      agent types as data: vision, capacity, speed, cost, rank
    levels.ts     mission definitions and the scalable random-map generator
    sim.ts        agents, communication, right-of-way rules, scoring
    sim.test.ts   determinism, invariants and per-mission balance checks
  game/         React hook that owns the sim loop, plus storage and formatting
  render/       canvas drawing, camera math, cached terrain layer and minimap
  components/   UI panels
studies/        slow balance studies, run on demand (not part of npm test)
docs/           the communication ontology and balance notes
```

The simulation is deterministic for a given seed, so every retry of a scripted mission is on the same map, and the tests can assert each mission's lesson (for example, Stubborn deadlocks in The Gap and Priority wins).

## Stack

Vite, React, TypeScript and Vitest. Fonts are self-hosted through Fontsource.
