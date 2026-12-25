---
id: "lecture-14"
order: 15
title: "14. Exploration"
date: "May 16, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/14_cs224r_exploration_2025.pdf"
pages: "7–13, 16–32"
---

Random action noise is a weak solution to exploration when useful behavior requires a coherent sequence. An agent may need to cross several unrewarding states before encountering evidence that a different strategy is better.

### Uncertainty should affect behavior

Optimism-based methods favor actions with high estimated value or high uncertainty. In bandits, upper-confidence rules add an uncertainty bonus to a reward estimate. Thompson sampling instead samples a plausible model or value hypothesis and acts according to it, producing exploration through uncertainty about the problem.

Extending these ideas to deep, sequential control is difficult. The uncertainty estimate must be meaningful, and actions influence both future reward and the information available for future decisions. Pretraining and demonstrations can narrow the search, but their coverage also shapes what the agent is likely to discover.

### Explore information that changes decisions

The DREAM approach separates learning to execute a task from learning to identify the information needed for execution. During training, a task-aware policy learns a compressed task representation. An exploration policy then gathers experience from which that representation can be inferred.

The bottleneck matters: it encourages retention of task-relevant distinctions rather than every observable detail. Exploration is rewarded for making useful task information recoverable, rather than for predicting arbitrary pixels more accurately.

### Information has value through its use

A robot that needs to choose the correct door benefits from discovering which door is unlocked. Learning the wall's texture may reduce prediction error without improving the choice. The distinction is between uncertainty in general and uncertainty that affects the task.

The lecture also connects this perspective to feedback and program understanding. These examples illustrate a design principle rather than a guarantee: separating information gathering from execution helps only when the learned representation preserves what the downstream policy needs.

Further reading: Liu et al., [Decoupling Exploration and Exploitation for Meta-Reinforcement Learning without Sacrifices](https://proceedings.mlr.press/v139/liu21s.html).
