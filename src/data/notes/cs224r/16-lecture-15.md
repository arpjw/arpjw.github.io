---
id: "lecture-15"
order: 16
title: "15. Hierarchical RL"
date: "May 21, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/15_cs224r_hierarchy_2025.pdf"
pages: "5–21, 27–43"
---

A hierarchy separates decisions about what to accomplish from the low-level actions that accomplish it. A high-level policy chooses a goal or skill; a low-level policy translates that choice into several environment actions.

### Choosing an abstraction

A high-level action might be a target state, an image of a desired scene, or a language instruction. These representations differ in precision, expressiveness, and how easily a controller can follow them. A compact vocabulary of skills simplifies planning but can exclude behaviors the task eventually requires.

The hierarchy also operates at different timescales. Holding a goal fixed lets the low-level controller make progress; changing it too frequently can defeat that purpose. Waiting indefinitely for an unreachable subgoal can stall the agent. Fixed switching periods and learned termination rules make different compromises.

<!-- visual:hierarchy -->

### Training the levels together or separately

Separately trained controllers make it possible to reuse skills and demonstrations. Joint training can adapt the components to one another, but each level changes the effective problem faced by the other.

For off-policy hierarchical learning, this becomes a specific replay issue: the same high-level command can produce a different state transition after the low-level policy changes. Old high-level experience is therefore stale in more than its action probabilities. Methods such as HIRO address the mismatch through high-level action relabeling or correction.

### Goals as interfaces

Language-conditioned hierarchies use a familiar, compositional interface, while image-goal approaches specify visual outcomes directly. The lecture's examples connect language feedback and generated visual subgoals to learned controllers. In both cases, the proposed goal must remain grounded in what the low-level system can actually achieve.

A useful evaluation checks whether the hierarchy extends the achievable horizon, reuses skills across tasks, and recovers when a subgoal fails. Attractive intermediate plans are not sufficient if the controller cannot realize them reliably.
