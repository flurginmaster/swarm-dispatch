# Symbiosis: mutualism

Mission 19. Two colonies, each living on what only the other can mine. Your colony lives on ore, but the ore lies on the miners' side of the map. The miners live on food, which lies on yours. Each colony mines the other's food and carries it to a trade zone in the canyon between them. Both colonies grow as in Boom and Bust: births are paid from the store, every agent eats from it, and agents die of age or hunger. You choose how goods change hands in the zone, and how willing each side is to bring goods rather than turn up empty-handed, hoping to get something for nothing. The run ends when either colony dies out, since neither can live without the other.

## The biology

In an obligate mutualism neither partner thrives, or even survives, without the other: a coral and the algae in its tissues, a legume and the bacteria in its root nodules, a yucca and the moth that pollinates it. Such partnerships last because cheating does not pay. Plants send more carbohydrates to the root fungi that deliver more nutrients, and the fungi deliver more to the roots that give more carbon. Soybeans penalize nodule bacteria that fix no nitrogen. Yuccas drop flowers carrying too many moth eggs. A partner that gives less gets less. Sources are in `src/sim/research.ts`, under `symbiosis`.

The mission's lesson is the same: a symbiosis lasts only while both sides gain from it. When each side brings goods half the time, the two colonies are in balance. Each takes home about as much as it gives, and both last the run. Neither side has a reason to short-change the other, because it only short-changes itself.

## How it works

- **The map** is Shifting Ground's three chambers with no rubble. On the left, your base (5, 21) and two deposits of the miners' food. On the right, the miners' base (60, 21) and two deposits of your ore. Between them, the canyon is widened to 13 rows (15 to 27), and all of it, x 19 to 44, is the trade zone. Each deposit holds 40 and grows back a flat 30 a minute (`DepositSpec.per`).
- **Two colonies, one role each.** Your colony is haulers; the miners' colony (an opponent fleet with one role) is miners (`roles.ts`: vision 2, stride 3, loaded stride 4). Both start with 20 and grow by the same rules (`Fleet.growth`: cost 3, upkeep 0.4, life 150 s, no cap that matters). A hauler or miner does every job of its colony: mining, carrying and trading (`actTrader` in `sim.ts`, phases in `Agent.trader`).
- **An errand.** At home, an agent drops off what it carries and picks its next errand. With its colony's willingness to give (`Config.give` for yours, `Config.minerGive` for the miners, 0.5 each by default), it goes to mine the other colony's food: to a deposit on its own side, the richer and nearer likelier. It mines `Trade.carry` (2) in `Trade.mine` (1 s), and carries it to the zone to offer. Mined bare, a deposit keeps the agent waiting there for it to grow back, unless it picks another. Otherwise it goes to the zone **empty-handed**, hoping to get something for nothing (`Trace.trade.free.trips`).
- **Trade** (`Config.exchange: 'trade'`, the default). Goods change hands only in a swap: two agents of the two colonies, side by side, each offering the other's food. They swap loads and go home. An agent offering heads for one it sees offering within `Trade.sight` (3), and otherwise wanders the zone. After `Trade.patience` (20 s) with no swap, it sets its load down at its own colony's stash, at its own edge of the zone, and goes back to mine. A nestmate that sees goods in the stash fetches them on its next willing errand, before mining. An agent that came empty-handed finds no one to swap with and nothing to take (a stash is its own colony's), and goes home with nothing after `Trade.patience`.
- **Drop and take** (`Config.exchange: 'drop'`). An agent offering sets its load down at a cell of the zone drawn at random. Any agent of the other colony that sees it, empty-handed, picks it up and takes it home. An agent that came empty-handed, or has just dropped its load, looks over the zone for its own colony's goods and takes what it finds. With nothing found in `Trade.patience`, it goes home.
- **Death.** An agent that dies carrying goods drops them where it stands with Drop and take; with Trade, they are lost.
- **The end.** No quota and no stars: the run lasts 25 minutes, and ends early when either colony dies out (`extinct()`, `minersStarved()`).
- **For the record only**, read by no decision: `Trace.trade` (swaps, empty-handed trips and what they got, goods stashed, dropped and taken), `Trace.tradeSeries` (both colonies' sizes, what each took home, swaps and goods lying, sampled with the rest of the trace), and each deposit's `mined` and `firstMined`.

No agent reads the other colony's willingness, its size or its store, and none treats another differently for what it did before. Willingness is each colony's own rule.

## What the player sees

- **2D.** Your haulers are blue circles, the miners lilac hexagons; a core shows what each carries (green for food, orange for ore). An agent in the zone empty-handed is drawn hollow. The zone is a dashed outline, with each colony's stash at its edge shown only with Trade. Goods lying in the zone are small squares, numbered past 6. A white ring flashes where two agents swap.
- **3D and 3D+.** Miners have a model of their own: a hexagonal body on four legs, with a pick. Food deposits and goods are tinted green; an agent in the zone empty-handed is drawn faded.
- **Panels.** The way goods change hands, and the two willingness sliders.
- **Live charts.** The two colonies' sizes; what each has given the other so far (food that reached the miners, ore that reached your colony); and what each took home a minute.
- **The report.** Tiles for what each colony gave the other, empty-handed trips and each colony's peak; the same charts; a deposit table of what was mined at each deposit and by whom; and what-if replays measured by how long both colonies lived.

## The study

`studies/symbiosis.study.ts`: willingness against each way of trading, over 10 seeds (`1000 + k × 7919`), the miners' willingness at 0.5 unless shown. Mean size is each colony's agents averaged over the run, to its end. Ore home is what the miners gave your colony; food home is what your colony gave the miners.

| Exchange | Yours : miners' | Both alive at the end | Mean end (min) | Mean size, yours / miners | Ore home / food home |
|---|---|---|---|---|---|
| Trade | 0.05 : 0.5 | 0/10 | 3.0 | 15 / 15 | 8 / 7 |
| Trade | 0.1 : 0.5 | 0/10 | 4.5 | 12 / 12 | 20 / 19 |
| Trade | 0.2 : 0.5 | 0/10 | 6.2 | 12 / 12 | 56 / 53 |
| Trade | 0.35 : 0.5 | 5/10 | 21.9 | 21 / 21 | 694 / 683 |
| Trade | **0.5 : 0.5** | **10/10** | 25.0 | 35 / 34 | 1345 / 1326 |
| Trade | 1 : 0.5 | 10/10 | 25.0 | 35 / 32 | 1350 / 1232 |
| Trade | 0.2 : 0.2 | 0/10 | 4.9 | 12 / 12 | 33 / 34 |
| Trade | 1 : 1 | 10/10 | 25.0 | 35 / 34 | 1357 / 1350 |
| Drop and take | 0.05 : 0.5 | 0/10 | 5.4 | 19 / 10 | 93 / 20 |
| Drop and take | 0.1 : 0.5 | 0/10 | 8.1 | 15 / 9 | 119 / 46 |
| Drop and take | 0.2 : 0.5 | 1/10 | 15.0 | 14 / 9 | 242 / 147 |
| Drop and take | 0.35 : 0.5 | 10/10 | 25.0 | 36 / 32 | 1381 / 1225 |
| Drop and take | **0.5 : 0.5** | **10/10** | 25.0 | 37 / 37 | 1447 / 1456 |
| Drop and take | 1 : 0.5 | 10/10 | 25.0 | 37 / 37 | 1450 / 1461 |
| Drop and take | 0.2 : 0.2 | 0/10 | 5.8 | 13 / 13 | 54 / 52 |
| Drop and take | 1 : 1 | 10/10 | 25.0 | 37 / 37 | 1453 / 1448 |

What it shows:

- **At 0.5 and 0.5 the two colonies are in balance** under either way of trading: both live the whole run, at about the same size, each taking home about as much as it gives.
- **With Trade, short-changing gains nothing.** Ore home matches food home at every setting, within a few percent: every load your haulers hold back is a load of ore your colony goes without. Holding back shrinks both colonies alike, and below about 0.35 the partnership collapses within minutes.
- **With Drop and take, freeloading pays for a while.** At 0.05 your colony averages 19 agents to the miners' 10 and takes home almost five times what it gives, but the miners die out in every run, after 5.4 minutes on average, and the run ends.
- **Giving more than half the time adds little.** The deposits, not the trade, set how big the colonies grow. With Trade, food your haulers bring beyond what the miners offer back waits in your stash for a swap.

The lesson's check (`lessons-growth.slow.test.ts`) compares your haulers giving at 0.5 against 0.05, measured by how long both colonies lived. In the report, the what-if replays rerun the same map with each setting changed.

## Tuning

- **The zone's width.** In Shifting Ground's 7-row canyon, Drop and take jammed: over 5 seeds, about half the agents in the zone stood blocked at any moment (1% with Trade). At 13 rows it fell to 7% (0% with Trade); at 17 rows, 4%. The mission uses 13.
- **Regrowth.** Deposits that grow back fastest half full, as in Boom and Bust, let both colonies boom to about 85 each, mine all four deposits bare, and crash together after about 4.5 minutes. A flat 30 a minute holds both near 35 and lets the willingness settings, not a boom and bust, decide the run.
