# Lure: aggressive mimicry

Mission 16. Two colonies, alike but for one thing, mine one field until it is gone: some of the rival's agents are forgers, which lay the player's own scent out to nothing. The player's haulers cannot tell a forged trail from a real one. The player sets how long a hauler doubts trails after one led it to nothing, and how many of the rival's 16 agents are forgers.

## The biology

Aggressive mimicry: a predator copies a signal its prey trusts. *Photuris* fireflies answer the flash code of *Photinus* females and eat the males that come. Like Batesian mimicry, it is frequency dependent: a mimic does well only while it is rare beside the real thing, because receivers keep trusting a signal that is usually honest. Once fakes are common, it pays receivers to doubt. See `docs/mimicry-camouflage.md` for sources.

## How it works

- **Forgers** (`roles.ts`, `actForger` in `sim.ts`) are part of the rival colony: they take haulers' places (vision 7, stride 1, so twice as quick as a scout, capacity 0). The rest of the rival is the player's equal: it follows the player's rules (2 scouts, trails), mines the same field and brings ore home. Its haulers never doubt, since nobody forges their trails. A forger knows the player's base before the run (stated in the brief) and plans on its own map. Within its own sight it smells the player's scent (an intercepted signal) and, near the player's base (`Lure.near` cells), picks a cell of strong scent it did not branch from last time. From there it lays a false branch outward (each step further from the player's base, the only way haulers follow scent), keeping its heading, off the real scent and away from ore it has seen, `Lure.length` cells long at `Lure.lay` per cell. Then it rests `Lure.rest` seconds and looks for the next.
- **Forged scent** is a layer of its own on the fleet it fools (`Fleet.forged`), null on every other mission and on the rival. It fades with the fleet's own trail memory. Haulers read `ph + forged` and cannot tell them apart; a hauler at a dead end wipes both. Only the map draws the difference: zoomed in, a red diagonal stripe over the trail color; zoomed out (below 16 pixels a cell), a red speck. A forger is drawn as a red fish hook in the fooled fleet's trail color, or zoomed out a red square with a trail-colored center.
- **Doubt** (`Config.doubt`, seconds): a hauler that followed a trail to nothing ignores every trail, real ones too, until `Agent.doubtUntil`. With doubt 0 or unset nothing changes, so other missions play as before.
- **Trail choice** (`Config.trailPick`), on every trail mission: a hauler on trails steps to the neighbouring cell with the most scent that leads away from base (`'strongest'`, the default and how every mission played before), or picks among those cells at random in proportion to their scent (`'weighted'`, as ant trail-following is usually modelled). Both read only the hauler's own fleet's scent around it and roll its own fleet's dice.
- **Forgers** (`Config.forgers`): how many of the rival's agents are forgers, a setting of the world kept with the player's own, as `rival` is on Contested Ground. `follow()` writes it into the rival's crew, where forgers take haulers' places. No agent of the player's reads it.
- **For the record only**, read by no decision: `Agent.fooled` (the hauler's last trail step was on forged scent, and it has not had ore in mind since), `Trace.onLure` (haulers on a false trail now), `Trace.lost` and `Trace.lureTicks` (hauler time lost to false trails, on them or astray after, until the hauler next has ore in mind), `Trace.misled` (false trails followed to their end) and `Trace.deadEnds` (any trail followed to nothing).

A hauler a false trail has taken from work (`misled`), on it or astray after its dead end until it next has ore in mind, is drawn with the false trail's red stripe across it and a red outline; zoomed out, a red speck at its center. Only the observer sees it. The field is Contested Ground's, the same from either side, so only the forgers make the colonies differ. The live charts show each colony's ore home over time and, under it, the report's "False trails, over time" chart (`LureChart` in `Dynamics.tsx`) show haulers on a false trail, drawn as the map draws one, and under it the hauler-minutes lost so far.

## The study

`studies/lure.study.ts`, 40 seeds (`1000 + k × 7919`) and the mission's own seed (1522), 10 minutes or until the field (560 ore) is mined out, 16 agents a side. Each cell: the player's share of all ore home (own seed in brackets); the player's ore and the rival's; hauler-minutes the player's haulers lost to false trails.

Haulers always take the strongest scent (the default):

| Forgers | Doubt 0 s | Doubt 20 s | Best doubt |
|---|---|---|---|
| 0 | 50% (51%); 278–282; 0.0 min | 49% (51%); 272–288; 0.0 min | 0 s |
| 1 | 46% (40%); 255–305; 33.2 min | 48% (48%); 270–290; 20.3 min | 20 s |
| 2 | 43% (43%); 241–317; 49.5 min | 48% (46%); 272–289; 30.3 min | 20 s |
| 3 | 43% (43%); 239–315; 59.0 min | 51% (47%); 286–273; 30.4 min | 20 s |
| 4 | 44% (45%); 233–299; 67.7 min | 53% (46%); 295–265; 31.3 min | 20 s |
| 6 | 48% (39%); 237–250; 68.5 min | 58% (57%); 322–234; 37.3 min | 20 s |
| 8 | 53% (48%); 223–192; 73.3 min | 65% (59%); 341–181; 37.6 min | 20 s |

Haulers pick among trails in proportion to scent (`PICK=weighted`):

| Forgers | Doubt 0 s | Doubt 20 s | Best doubt |
|---|---|---|---|
| 0 | 50% (53%); 279–281; 0.0 min | 49% (49%); 277–283; 0.0 min | 0 s |
| 1 | 46% (45%); 255–305; 32.8 min | 49% (54%); 273–287; 19.3 min | 20 s |
| 2 | 43% (42%); 241–317; 51.0 min | 49% (47%); 275–285; 26.1 min | 20 s |
| 3 | 46% (43%); 258–299; 49.0 min | 52% (54%); 290–270; 26.6 min | 20 s |
| 4 | 45% (48%); 242–294; 64.0 min | 53% (53%); 298–261; 31.2 min | 20 s |
| 6 | 47% (45%); 226–247; 72.5 min | 59% (59%); 325–229; 34.0 min | 20 s |
| 8 | 54% (57%); 227–189; 72.4 min | 65% (69%); 338–180; 37.8 min | 20 s |

- With no forgers the colonies are alike, and each takes about half.
- A few forgers cost the player its share. With 3 of the rival's 16 agents forging, trusting haulers lose 59 hauler-minutes to false trails, bring home 239 ore, not 278, and the rival takes the ore they miss: the player's share falls from 50% to 43%. The field must be scarce for this: on a field neither colony can empty, ore one misses the other does not take, and forgers only cost their own colony its haulers.
- More forgers are not better. Each is a hauler the rival does without, and past about 6 of 16 the rival's share falls; at 8 the player takes more than half even while trusting.
- Doubt wins it back: against 3 forgers, 20 s of doubt halves the time lost and lifts the player's share to 51%. Picking among trails in proportion to scent helps much less (46%): a forged trail is laid at full strength, so it still draws most haulers that meet it.

**Claim:** when 3 of the rival's 16 agents are forgers, the player's colony, trusting its trails, takes the smaller share of the field. Judged against the same run with no forgers, with a 3-point tolerance on 40 pairs: shown 27, against 1, even 12; on the mission's own seed shown (43% against 51%). Checked by `lessons.slow.test.ts` from both sides.

## Tuning

The first version had a rival of forgers alone (3 of them, laying 4 per cell, 12–20 cells, resting 6 s): it cost the player about 2 ore in 170, and doubt only lost ore. The forgers now lay the most scent a cell holds (8), 30–45 cells, rest 1 s, and look for trails out to 16 cells from the player's base. The rival then became a whole colony that hauls, with forgers a fraction of it, so the mission shows what forgeries cost one colony against another on a shared field. Later the run became 10 minutes and the field larger, but a field neither colony empties hides the lure's cost: ore the player misses, the rival does not take, so forgers only cost the rival its haulers (a playtest run showed the player ahead with the rival fielding 5). The field is now scarce (rich deposits 170, small 25, 16 agents a side) and the forgers stronger (stride 1, trails of 50 to 70 cells with no rest, sniffing within 8 of the victim's base), so the run lasts most of its 10 minutes and the lure's cost shows as the rival's gain. The claim moved from doubt against trust to the cost of the forgers themselves, with doubt as the counter to try. Rerun the study after changing forgers, `Lure`, doubt, trail choice or the map.
