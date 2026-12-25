---
id: "lecture-11"
order: 12
title: "11. Model-based RL"
date: "May 7, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/11_cs224r_mbrl_2025.pdf"
pages: "10–29, 32–36"
---

A dynamics model predicts what might happen after an action. We can use it to explore possible plans before trying them in the real environment. This can save real interactions, but it also means our decisions depend on how well the model captures the environment.

### Learning a model is not the whole problem

A model can fit recorded transitions well and still fail on states a planner chooses to visit. Errors can build up over a rollout. The planner also searches for high predicted rewards, so it may discover plans that exploit the model's mistakes.

A low one-step validation loss is useful, but it doesn't tell us everything about control quality. We need to understand the errors the planner and policy actually encounter while pursuing their objectives.

### Planning and replanning

The cross-entropy method samples action sequences and scores them with the model. It keeps the best subset, refits the sampling distribution around them, and repeats. This searches for promising plans without needing derivatives through the whole planning process.

Model predictive control takes a simple precaution: execute the first action, observe the new state, and plan again. That avoids committing to a long prediction that may be wrong. A shorter horizon limits accumulated model error, though it can miss delayed consequences unless a terminal value estimate accounts for what comes afterward.

<!-- visual:planning -->

### Models can supply training data

A model can also generate synthetic transitions to train a policy. MBPO uses short model rollouts starting from real states. Keeping those rollouts short helps keep simulated experience close to the real-data distribution. We get more inexpensive training experience in exchange for some model bias.

Ensembles help reveal where models disagree. Agreement is less reassuring when the models share the same data and assumptions. It helps to ask where a model is reliable enough to be useful. Short rollouts, local planning, and structured control may be more manageable than unrestricted long-horizon simulation.

Further reading: Janner et al., [When to Trust Your Model: Model-Based Policy Optimization](https://arxiv.org/abs/1906.08253).
