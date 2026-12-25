---
id: "lecture-14"
order: 15
title: "14. Exploration"
date: "May 16, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/14_cs224r_exploration_2025.pdf"
pages: "7–13, 16–32"
---

Random actions may not get an agent very far when a useful discovery requires a sequence of coordinated steps. Sometimes it has to pass through several unrewarding states before finding evidence that another strategy is worth trying.

### Uncertainty should affect behavior

Optimism-based methods favor actions that look valuable or remain uncertain. In a bandit problem, an upper-confidence rule adds an uncertainty bonus to the reward estimate. Thompson sampling takes a different approach: sample a plausible model or value hypothesis, then act according to it. Different samples lead the agent to explore different possibilities.

These ideas become harder to apply in deep, sequential control. We need meaningful uncertainty estimates, and each action changes both future rewards and what we can learn next. Pretraining and demonstrations help narrow the search, but their coverage also influences what the agent is likely to find.

### Explore information that changes decisions

DREAM separates learning to perform a task from learning what information is needed to perform it. During training, a task-aware policy learns a compressed task representation. An exploration policy then collects experience that makes this representation possible to infer.

The compression encourages the representation to keep distinctions that matter for the task. The explorer earns reward by making that useful information recoverable. Improving predictions of unrelated visual details wouldn't necessarily help.

### Information has value through its use

Imagine a robot choosing between two doors. Finding out which one is unlocked helps it decide. Learning more about the wall's texture might improve prediction accuracy without changing the choice. The value of information depends on what the agent can do with it.

The lecture extends this idea to feedback and program understanding. The same condition applies: separating exploration from execution helps when the learned representation preserves the information the later policy needs. The separation alone doesn't guarantee that it will.

Further reading: Liu et al., [Decoupling Exploration and Exploitation for Meta-Reinforcement Learning without Sacrifices](https://proceedings.mlr.press/v139/liu21s.html).
