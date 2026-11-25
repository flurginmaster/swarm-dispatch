# Communication and coordination ontology

The simulation distinguishes mechanisms according to the causal role played by environmental modifications.

## Signal-mediated behavior

A modification is a signal when its primary functional role is to alter another agent's behavior by conveying information.

Signals may be direct or environmentally persistent. Persistence, locality, or asynchronous reception does not by itself make a signal stigmergic.

Examples include pheromone trails, deposited markers, alarm chemicals, calls, and other behaviors whose principal function is informational.

## Stigmergic behavior

A behavior is stigmergic when:

1. Agent A performs task-directed work upon the environment.
2. That work changes the state or structure of the shared task environment.
3. Agent B subsequently perceives the resulting environmental state.
4. The changed state alters the probability or character of Agent B's task-directed behavior.
5. Repetition of this process produces coordination or structure at the system level without requiring an explicit representation of the collective plan.

The key distinction is that the product of one agent's work becomes a stimulus affecting subsequent work. Therefore:

- work → environmental state → work is **stigmergic**, whereas
- agent → communicative marker → recipient behavior is classified as **signaling**.

Some scientific literature uses "stigmergy" broadly enough to include marker-based or pheromone-mediated coordination. The simulation deliberately uses the narrower distinction because its educational purpose is to expose different causal mechanisms through which individual behaviors generate emergent system behavior.

When naming behaviors, variables, UI labels, documentation, or explanatory text, preserve this distinction.

## How the current game maps onto it

| Mechanism | Class | Why |
| --- | --- | --- |
| Trails: scent laid by scouts walking a find home, and by loaded haulers | Signal (persistent, environmental) | The scent exists to inform other agents. It is laid during work, but it is not the product of that work. |
| Radio broadcasts and relay hops | Signal (direct) | Messages whose only role is to inform. |
| Beacons | Signal relays | They do no task work; they only pass messages on. |
| Destinations heard on the radio (crowding) | Signal (direct) | A hauler hears others say where they are heading. |
| Deposit depletion | **Stigmergic** | Mining is task work that changes the deposit; a hauler that later sees it empty changes course. |
| Digging through rubble (Shifting Ground) | **Stigmergic** | Digging is task work: it clears the way to ore. Each turn leaves the rubble thinner. Under *Follow the work*, a hauler counts rubble others have dug into as cheaper and so chooses it, and a tunnel opened by digging changes every later route. Under *Own line*, haulers still dig, but ignore partial digging, which is the comparison the mission draws. |
| Blocking and right of way | Neither | Physical interference between agents, not a product of work or a message. |
| The fleet's shared map | Neither (a simplification) | Agents plan routes over one map everyone draws on, without modelling how it is shared. On Shifting Ground this map also holds how much rubble is left in each cell anyone has seen, so a hauler can weigh a hollow it has not yet seen itself. The cue it responds to is still the dug ground, not a message. |

Mission types in the expansion plan should be classified the same way before they are named. For example, "already searched" markers in a Search mission are signals, while rubble dug out on Shifting Ground, which reopens a route for others, is stigmergic.
