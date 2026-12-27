# Relocation: collective decision making

Mission 20. The ore around your colony's home is running out, and none of it grows back. Four other sites lie farther out, each with ore that does grow back. No agent decides where the colony lives. Scouts find sites and recruit for them at base; haulers whose searches for ore grow long start to listen, and become willing to move; a willing hauler that meets enough willing nestmates commits, and the colony moves. You set how much agreement a hauler waits for, how long a search makes it listen, and how many haulers go out exploring. The colony grows as in Boom and Bust, so it lives or shrinks on what its choices bring home. The run lasts 25 minutes, and ends early if the colony dies out.

## The biology

Rock ants (*Temnothorax albipennis*, formerly *Leptothorax*) move house by a quorum. Only about a third of the colony ever recruits. Recruiters lead nestmates to a new site one at a time, in slow tandem runs, until they meet enough nestmates there; then they switch to carrying the rest of the colony, about three times faster. An ant senses the quorum by how often it bumps into nestmates at the site. Most scouts see only one site, yet the colony picks the better of two, because a scout waits less before recruiting to a better site, so the better site gathers its quorum first. Colonies trade accuracy for speed: in harsh conditions they lower the quorum, and decide faster and less carefully. Sources are in `src/sim/research.ts`, under `relocation`.

Two things in this colony are simplifications, and the mission says so:

- **Distance.** Real rock ant colonies can choose a better site up to nine times farther away than a poor one in their path: scouts that find a poor site keep looking. Here scouts judge a site's worth less a toll for the walk to it, so a near site can win over a richer one farther off. The report's "near site wins" observation is about this colony, not about every ant.
- **Hurrying home.** A Matabele ant scout that finds termites takes the fastest way home to recruit a raid, not the shortest. Here a scout with news of a site simply moves faster, and so does a scout going back to a site it has seen before (experienced ants move faster and straighter on routes they know). No study we found measures house-hunting scouts speeding up.

The mission's lesson: a colony can choose without anyone choosing. How much agreement each hauler waits for trades speed against care. Wait for too little, and the colony may settle on the first site it hears of; wait for too much, and it lingers on ground that is running out, and shrinks.

## How it works

- **The map** is the extra-large map. Home, the First nest, is at (24, 42), with 24 deposits of 20 to 70 ore scattered 5 to 16 cells out, none of which grows back. The other sites: South gully (46, 64), near and poor, 4 deposits; East flats (70, 42) and Far ridge (104, 20), farther and rich, 8 each; Deep basin (106, 62), farthest and richest, 8. Each site's deposits grow back (`DepositSpec.per`, 4 to 8 a minute). Rock is kept clear of home's field and of the sites.
- **Growth** as in Boom and Bust (`Config.growth`, fixed on this mission): a birth costs 6 ore, every agent eats 0.4, and agents wear out at 300 s. The colony starts with 20. There is no cap that matters: the ore sets the colony's size.
- **Haulers forage** within 10 cells of home at first, ranging out to 18 as their own searches lengthen (`Relocate.forage`, `reach`, `widen`). A hauler back from a search that found nothing rests inside the nest a while, off the map (`rest`). Up to 3% of haulers at a time go out exploring beyond foraging range on a bearing of their own (`Config.explore`, `exploreFor`).
- **Room to dig.** A hauler that reaches a deposit where as many nestmates are already digging as the deposit holds ore gives it up for a minute and looks elsewhere (`crowdedDig`, reusing `putOff`). Without it, up to 9 haulers packed into a thin deposit at once, each digging up to 16 s for a share of 1 or 2 ore.
- **Scouts patrol**: a roaming scout walks to a point within its range of home, then picks another. Its range starts at 20 cells' walk and widens by 16 a minute, the longer the colony has lived at its home (`scoutRange`, `scoutWiden`), so it finds near sites first and far ones later. It patrols at a hauler's pace (`scoutStride`, 3 ticks a step).
- **Judging a site.** A scout that passes a site walks a loop about it and counts the ore within foraging range of it. Its worth is that ore less 3 for each cell of the walk from home (`toll`). Home is judged the same way, with no toll. A site worth more than 1.1 times home (`margin`) is worth reporting.
- **Reporting.** The scout lingers at the site, the poorer the site the longer (up to 45 s, `hesitate`), then hurries home (`scoutRush`, 2 ticks a step) and recruits at base: the better the site in itself, the longer, up to 60 s (`most`), and less each time it tells of the same site (`fade`). How good a site is in itself goes by its worth, half way at 50 (`quality`). A scout at base that sees another recruiting may go to see that site for itself.
- **Listening.** A hauler's readiness to listen goes by how long its own searches for ore take: half ready at the listen time (`Config.listen`, 10 s by default), all but deaf at half of it. A store heavily packed makes a hauler that has just unloaded less ready (`sated`). A ready hauler at base that sees scouts recruiting may become willing to move, to a site picked in proportion to its recruiters there. It stays willing 40 s without seeing a recruiter for that site again (`willing`).
- **Committing.** A willing hauler counts the haulers it meets at base, and how many of them are willing for the same site. Once that share reaches the threshold (`Config.quorum`, 15% by default), it commits, and gives the signal to move, which passes agent to agent (`signal`).
- **Moving.** Each agent takes up the new home as the signal reaches it; a hauler digging when the signal reaches it stops at once. The store stays at the old nest, spoiling 10% a minute (`spoil`); the haulers that committed carry it over a load at a time, now and then enlisting a nestmate they meet at the new home (`enlist`). The hauler that committed shuttles between the nests a while, gathering any left behind (`shuttle`). On the way, a hauler's search clock is paused; it begins again once the hauler reaches foraging range of the new home, and scouts look at the new home afresh before they weigh other sites against it.
- **Splitting.** If a second site wins within 20 s of a first (`split`), the colony splits, and the half with fewer nestmates at home rejoins the other as they meet. No run in the studies below split.
- **Right of way** is fixed at Priority: in these large colonies, Shuffle's sidestepping made jams of its own at base.
- **For the record only**, read by no decision: `Trace.moves` (each move, the ore about each site then, and the haulers willing for each), and `Trace.relocSeries` (willing haulers and recruiters by site, what willing haulers sense, and the haulers' searches).

Nobody counts the colony, knows how much ore is left, or compares the sites. Each scout knows only the sites it has sampled; each hauler knows only its own searches and the nestmates it has met.

## What the player sees

- **2D.** Each site is a dashed ring in its own color, named; around the home, faint rings show how far haulers forage. A scout recruiting at base wears a pulsing ring in its site's color; a hauler willing to move, a ring in the color of the site it would move to; one that committed and shuttles, a doubled ring; a hauler carrying the old store, a square ring; an agent that has not heard the colony moved, a dashed grey ring (a hauler waits at the old nest, a scout keeps up its rounds); an explorer, a faint ring. The old store is a boxed stockpile, named with what is left. Haulers resting inside the nest are counted at its name.
- **3D and 3D+.** The same rings and labels.
- **Panels.** The threshold, the listen time, and the share of haulers out exploring, with how many are out now.
- **Live charts.** The vote: for each site, the willing hauler closest to committing (a line) and the middle willing hauler (a band), against the threshold. A move comes when a line crosses it. A line can stay up after a move, for a second or two and now and then for up to half a minute: haulers out in the field that have not yet heard of the move are still willing, and still count the nestmates they last met. A hauler whose willingness has run out is not counted, though it lets it lapse only when it next weighs the scouts at base. The haulers' search for ore: the middle hauler and the longest-searching tenth, against the listen time. The colony and its ore.
- **The report.** The same charts; observations on how the colony decided (a near site winning over a richer one, a circuit of sites grazed in step with the ground, a colony too small to decide); and what-if replays measured by how soon the colony first moved; and a note when the colony went through a pinch (below).

## The study

`studies/relocation.study.ts`: one run per seed and setting, judged on the colony's survival over time. 8 seeds each (1 to 8), the defaults but for the threshold, with the listen time at 10 s.

| Threshold | First move (median) | First move to East flats | Moves (median) | Returns to a site left before (all runs) | Colony, minutes 20–25 (median) | Lowest after minute 5 (median) | Died out |
|---|---|---|---|---|---|---|---|
| 5% | 3.8 min | 3/8 | 8.5 | 39 | 113 | 73 | 0/8 |
| **15%** | **4.6 min** | 2/8 | 7.5 | 30 | 121 | 81 | 0/8 |
| 25% | 4.9 min | 5/8 | 6.5 | 24 | 110 | 76 | 0/8 |
| 30% | 5.0 min | 5/8 | 6 | 22 | 117 | 82 | 0/8 |
| 40% | 5.5 min | 6/8 | 5 | 16 | 98 | 77 | 0/8 |
| 50% | 6.0 min | 7/8 | 4.5 | 9 | 89 | 62 | 0/8 |

What it shows:

- **Waiting for more agreement trades speed for care.** Scouts nearly always find South gully, the nearest site and the poorest, first: a median 1.2 minutes in, against 2.5 for East flats, 6.3 for Far ridge and 6.5 for Deep basin. At a low threshold the colony usually moves there. At a higher one it moves later, and the richer East flats, whose scouts recruit for longer, often overtakes the site found first. Over 40 seeds, the first move was to East flats in 12 runs at 15%, 25 at 40%, and 28 at 50%.
- **Listen time is the sensitive setting.** With a listen time of 5 s, haulers grow willing before scouts have found East flats, and the threshold hardly changes where the colony goes: on 8 seeds, 15% and 40% made the same first choice on every seed. With 20 s, haulers listen so late that colonies at 40% and 50% never moved and died out.
- **Colonies keep moving at every threshold up to 50%,** and come back to sites they left once those have grown back: a circuit nobody planned. The higher the threshold, the fewer the moves and the smaller the colony late in the run.
- **Pinches come with high thresholds.** A colony that falls to a fifth of the most it had been, and lives on, went through a pinch: in 1 run of 40 at 15% and at 40%, and in 10 of 40 at 50%. The report notes it, as it does on every mission where the colony grows.

Haulers first become willing at about 3 minutes.

The lesson's check (`lessons-growth.slow.test.ts`) compares a threshold of 15% against 40%, and 40% against 10%, measured by how soon the colony first moved, within 20 s. Over 40 seeds at 15% against 40% it was shown 36 times, never against, and 4 even; on the mission's own seed, the colony first moved at 4.6 minutes against 5.0, both times to South gully. In the report, the what-if replays rerun the same map, on the same dice, with each setting changed.

## Tuning

- **No modest site close by.** With a sixth site, North hollow, near home and worth about as much as home was, every colony moved there first, at every threshold, and the threshold changed only what came after. Without it, support splits between a poor near site and rich far ones, and the threshold decides which wins, and whether the colony moves at all.
- **Scouts search outward.** At first scouts found every site within the first minute, long before haulers listened, so the threshold changed only how soon the colony moved, never which way. A range that widens with time lets news of the far sites arrive while the colony is deciding. A first version turned a scout back at the edge of its range, and it jittered in place there; the patrol replaced it.
- **A site's quality is half way at 50.** At 150, the sites, once the toll for the walk was taken off, looked so poor that scouts recruited for them only a few seconds at a time, willingness never reached 15%, and the default colony starved at minute 12 with willing haulers split between two sites.
- **The toll is 3 a cell.** At 5, a colony that ate out a rich site never moved back to the ground it had left once it grew back: no site, once the walk was taken off, looked better than an eaten-out home, so the colony settled small. At 3, colonies return to sites that have grown back, and a high threshold leaves a colony small rather than dead.
- **Two sites.** A layout with only a near, sparse site and a far, rich one was tried. A colony that went to the rich site first boomed, ate it out, and had nowhere good left to go; the near site worked as a stepping stone. The five-site map replaced it.
- **The claim.** It was first that a colony waiting for less agreement stays larger. Once haulers stopped packing into thin deposits, colonies at 15% and 40% ended the run about the same size (13 shown, 15 against, 12 even over 40 seeds), and only how soon, and where, the colony first moved still followed the threshold.
- **Ore.** Earlier versions had enough ore for colonies of 350 or more, which jammed at base. The site fields were trimmed to keep peaks under about 200.
