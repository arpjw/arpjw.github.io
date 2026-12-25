---
id: "lecture-11"
order: 12
title: "11. Model-based RL"
date: "May 7, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/11_cs224r_mbrl_2025.pdf"
pages: "10–29, 32–36"
---

A learned dynamics model predicts what may happen after an action. This makes it possible to evaluate candidate behavior without executing every candidate in the real environment. The benefit is fewer real interactions; the danger is optimizing against a mistaken simulator.

### Learning a model is not the whole problem

A supervised model can fit observed transitions well and still fail on the states a planner seeks out. Prediction errors accumulate across a rollout, and optimization actively searches for action sequences with high predicted reward, including sequences that exploit those errors.

One-step validation loss is therefore incomplete evidence about control quality. The relevant errors are those encountered by the planner and policy, under the objectives they optimize.

### Planning and replanning

The cross-entropy method samples action sequences, evaluates them with the model, retains an elite subset, and refits the sampling distribution. Repeating this process searches for promising plans without requiring derivatives through the entire planning computation.

Model predictive control executes only the first action of a plan, observes the resulting state, and plans again. Replanning limits commitment to an inaccurate long prediction. A shorter planning horizon reduces exposure to accumulated error but can miss delayed consequences unless a terminal value estimate supplies the missing future.

<!-- visual:planning -->

### Models can supply training data

Instead of planning at every decision, a model can generate synthetic transitions for policy learning. MBPO uses short model rollouts branching from real states, limiting the distance between simulated experience and the real-data distribution. It trades some model bias for more inexpensive training experience.

Ensembles can expose disagreement among models, but agreement is not proof of correctness when they share data and assumptions. The useful design question is where a model is reliable enough to help: short rollouts, local planning, or carefully structured control may be easier than unrestricted long-horizon simulation.

Further reading: Janner et al., [When to Trust Your Model: Model-Based Policy Optimization](https://arxiv.org/abs/1906.08253).
