# Swarm Dispatch

A browser game about multiagent systems. You never move a unit: you set the rules an autonomous fleet follows, then watch what the group does with them.

A fleet of scouts and haulers works a fogged grid to bring ore back to base before a storm hits. Each agent only acts on what it has seen or heard: it targets deposits it has a report of, plans routes around rock the fleet has seen (unseen ground counts as open until someone looks), and judges crowding from the destinations it can hear on the radio. You choose:

- **Fleet mix:** a fixed budget split between scouts (fast, see 7 cells, carry nothing), haulers (carry ore, see 2 cells) and, where a mission offers them, beacons.
- **How they share news:** Silent, Trails (a fading scent; a scout that spots ore walks to it, then lays the trail home from there), or Radio (sightings reach only agents within radio range, costs 3 fleet slots).
- **Radio range and relay hops:** how far a broadcast carries, and how many times agents may pass on news they only heard.
- **Beacons and spacing:** beacons walk out toward the farthest news, plant themselves a set distance past the last beacon they passed, and relay everything they hear.
- **Trail memory and curiosity:** how long scent lasts, and how often a hauler ignores a lead.
- **Right of way:** Stubborn, Shuffle or Priority, for when agents block each other.
- **Digging,** on maps with rubble: Never, Own line (each hauler digs where its own route meets the rubble), or Follow the work (haulers count rubble others have dug into as cheaper). A hauler digs only a few turns per trip, and dug ground stays dug.

Every run ends with a **run report**: a short account of what happened (when each find was spotted, how long news of it took to reach a hauler, where the haulers' time went), ore home over time with the key moments marked, a table of every deposit, and **Same map, one change**, which replays the run from your opening rules with one rule changed at a time. Each replay uses the same map and dice as your run, plus four more runs with new dice to show whether a result was luck. Changing rules before you press Start rebuilds the run from its seed, so the replay of your own rules matches what you watched.

Your settings are remembered per mission, across Try again, mission switches and reloads. **Reset settings** puts a mission back to its own defaults.

On the map, an empty hauler turns violet while it heads out on a lead (a trail or a radio call), and goes back to blue once it loads ore or loses the lead. Beacons are pink diamonds; planted ones get a ring, and dotted lines join beacons close enough to hear each other. Rubble is brown, and a block shrinks as haulers dig into it.

Trails and radio are signals: they exist to inform. Stigmergy, in this game, is narrower: work changes the environment, and the changed environment steers later work. See [docs/ontology.md](docs/ontology.md).

| Mission | Idea it teaches |
| --- | --- |
| First Light | Division of labor |
| Needle Field | Persistent signals vs. broadcast: a scent trail left on the ground, or radio |
| The Gap | Coordination and deadlock |
| Running Dry | Adapting to change |
| Echo Canyon | Networks and relays: far finds only reach base if agents pass news on |
| Shifting Ground | Stigmergy: no hauler can dig through rubble alone, but each turn of digging stays in the ground, and haulers that choose to build on it open a tunnel |
| Free Play | Emergence, on a random map |
| Sandbox | Emergence at scale: a large random map with 52 agents, beacons included |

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
```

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
```

The simulation is deterministic for a given seed, so every retry of a scripted mission is on the same map, and the tests can assert each mission's lesson (for example, Stubborn deadlocks in The Gap and Priority wins).

## Stack

Vite, React, TypeScript and Vitest. Fonts are self-hosted through Fontsource.
