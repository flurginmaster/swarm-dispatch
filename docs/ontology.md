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
| Diggers moving rubble (Shifting Ground) | **Stigmergic** | Moving rubble is task work: it keeps the way to the ore clear. Every load leaves two marks in the environment, a thinner cell where it was taken and a new or bigger pile where it was dropped. Other diggers respond only to those: each works the biggest pile it can see, takes from its thinnest cell, and will not drop onto a pile past the pile limit. A road cleared or blocked this way changes every hauler's route. |
| Worn paths (Shifting Ground) | **Stigmergic** (a by-product of work) | Haulers wear the ground they walk while hauling; nobody lays the path to inform anyone, which is what separates it from a scent trail. Diggers that keep off worn ground respond to that changed state, so hauling work steers digging work. |
| Workers' urge to dig falling as rubble is cleared (All Hands) | **Stigmergic** | A worker's urge follows the rubble in the way it sees. Digging is task work that removes that rubble, so one worker's digging lowers the next worker's urge, and the crew goes back to hauling as the road clears. Nobody is told the job is done. |
| Calling out rubble seen (All Hands, with radio) | Signal (direct) | A worker tells others in range how much rubble it sees. The call exists only to inform; listeners react to it as if they saw that much themselves. |
| Being cut off (All Hands) | Neither (a simplification) | A worker judges whether it can still reach ore, or home, from the fleet's shared map. See the shared map row below. |
| Thresholds, their spread and the gap (All Hands) | Neither (agent structure) | Each worker's own rule for when to switch task. Nothing is laid or sent. |
| Rockfalls (All Hands) | Neither (the environment) | Scripted collapses that close or narrow the road; the disturbance the crew responds to. |
| Cave-ins | Neither (the environment) | Rubble falling is not agent work or a message; it is the change the crew has to keep up with. |
| The survey (Shifting Ground) | Neither (prior knowledge) | Every agent starts knowing where the ore is. Nothing is sent during the run, and from then on each agent only learns what it sees. |
| Pile limit | Neither (a rule) | A fixed rule each digger follows about where it may drop. It responds to a pile's size, which is environmental state, but nothing is laid to inform anyone. |
| Blocking and right of way | Neither | Physical interference between agents, not a product of work or a message. |
| The fleet's shared map | Neither (a simplification) | Agents plan routes over one map everyone draws on, without modelling how it is shared. On Shifting Ground haulers plan around rubble on this map once anyone has seen it, and see it gone once anyone sees it gone. Diggers do not use it to find rubble: they only react to piles in their own sight. |

Mission types in the expansion plan should be classified the same way before they are named. For example, "already searched" markers in a Search mission are signals, while rubble moved by diggers on Shifting Ground, which reopens a route for others and leaves piles that steer other diggers, is stigmergic.
