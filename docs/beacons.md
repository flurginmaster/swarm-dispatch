# Beacons: fixed relays with strong radios

Beacons are fixed relays. Before the run they are set out across the map; after that they have no senses of their own. They do not detect terrain or ore, and do not reveal fog on the player's map. They receive radio messages within the sender's range and pass on what they hear on their beat, without using a relay hop. They do no task work, so they are signal relays ([ontology.md](ontology.md)). Echo Canyon and Sandbox offer them.

## The rules

- **Radio power by type.** A message is heard only within its sender's range. On Echo Canyon each type has its own radio: haulers 6 cells (`range`), only enough to tell those nearby; scouts 12 (`scoutRange`), because their job is to be out beyond the rest; beacons 32 (`beaconRange`). On every other mission all agents share one range, as before. There are no special receivers: a beacon hears a hauler only within the hauler's 6 cells, like anyone else.
- **Set out at the start.** Each beacon stands on a random open cell that can be reached from base, at least `spacing` cells (24 on Echo Canyon) from the fleet's other beacons and half that from base. If none of 400 drawn cells keeps that spacing, it takes the drawn cell farthest from the rest. The draws come from the fleet's own dice. Where beacons stand is the mission's setup, not a decision any agent makes, so no agent learns anything from it.
- **Free.** Beacons come on top of the budget, up to 8. They take no hauler's place.
- **Relaying.** A beacon repeats everything it knows on every radio beat (1 s), as planted beacons always did. A relay queue was tried (below) and left out.

## Why these rules

The old beacons walked out toward the farthest news and planted themselves. On Sandbox, the only mission that offered them, they never helped: radio with 4 beacons did no better than radio alone in 40 pairs (0 better, 13 worse, 27 even), because each beacon took a hauler's slot and 44 agents on radio already form a dense network.

Probes on a scratch branch, 20 seeds each, the mission's own seed among them, comparing each seed with and without the change ("better/worse" counts differences above 5% of the quota):

- **Sandbox does not need relays.** Cutting every radio from 16 cells to 4 costs only about 8% (score 1.38 to 1.27), and no mix of beacon count, range or spacing helped. Information is not what limits Sandbox, so beacons left it.
- **Echo Canyon does.** With haulers on 6 cells and no beacons it wins 4 of 20. Three free beacons with 32-cell radios win 18 of 20 (18 better, 1 worse), more than relay hops (14 of 20, 17/0).
- **Scouts need their stronger radio.** When scouts had the same short radio as haulers, beacons that only transmitted far barely helped (15 better, 3 worse, 2 wins): a scout deep in the canyon seldom came within 6 cells of one. With 12-cell scout radios, a scout's news reaches a beacon, and the beacon carries it home in one step.
- **Beacons should not cost slots.** Paid for with haulers, each one was a hauler fewer: on Echo Canyon (budget 20) 1 or 2 helped and 3 or more hurt; on Sandbox every beacon cost about 1% of the score.
- **A relay queue made no difference.** Beacons that resend only a few reports per beat, newest first, each at most a few times and none older than 30 or 60 s, came out within noise of repeating everything: Echo Canyon has only a handful of deposits, so the limit never binds, and a newer report already replaces an older one wherever it is heard. It would matter only where radio traffic is heavy or news goes stale fast.

## Echo Canyon

The mission's defaults field no beacons and no relay hops, and lose on its own seed (60 of 64 ore). Three beacons win it (64 ore at 2:37), as do two relay hops (64 at 2:46); one hop does not. The lesson check compares the run with the same rules and three beacons, or none. Over 40 pairs it is shown 37 times, never against, and 3 times too close to call, from either side, and it is shown on the mission's own seed ([lessons.md](lessons.md)). As a relay-hops claim it was 28 shown, 3 against, 9 even.
