# Swarm Dispatch

A browser game about multiagent systems. You never move a unit: you set the rules an autonomous fleet follows, then watch what the group does with them.

A fleet of scouts and haulers works a fogged 44 × 28 grid to bring ore back to base before a storm hits. Each agent only knows what it can see. You choose:

- **Fleet mix:** a fixed budget split between scouts (fast, see 7 cells, carry nothing) and haulers (carry ore, see 2 cells).
- **How they share news:** Silent, Trails (a fading scent laid on the way home), or Radio (first-hand sightings reach only agents within radio range, costs 3 fleet slots).
- **Radio range:** how far a broadcast carries. Nobody relays news they only heard.
- **Trail memory and curiosity:** how long scent lasts, and how often a hauler ignores a lead.
- **Right of way:** Stubborn, Shuffle or Priority, for when agents block each other.

On the map, an empty hauler turns violet while it heads out on a lead (a trail or a radio call), and goes back to blue once it loads ore or loses the lead.

| Mission | Idea it teaches |
| --- | --- |
| First Light | Division of labor |
| Needle Field | Stigmergy vs. broadcast |
| The Gap | Coordination and deadlock |
| Running Dry | Adapting to change |
| Free Play | Emergence, on a random map |
| Sandbox | Emergence at scale: a large random map with 52 agents |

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
