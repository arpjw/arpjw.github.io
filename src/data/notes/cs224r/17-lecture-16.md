---
id: "lecture-16"
order: 17
title: "16. Autonomous RL"
date: "May 23, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/16_cs224r_autonomy_2025.pdf"
pages: "5–32, 40–44"
---

Many RL experiments hide a human in the reset procedure. After each attempt, someone returns objects, restores the robot, or places the agent back in an initial state. Autonomous learning treats those operations as part of the problem and the cost of training.

### Removing resets changes the state distribution

A continuing agent may drift into a narrow region or an unrecoverable configuration. Optimizing reward over an indefinitely running process need not produce a policy that succeeds from the initial-state distribution used in evaluation. Simply increasing the episode length does not resolve this mismatch.

A learning system needs a way to return to useful situations, a curriculum that keeps relevant states reachable, or a task structure that naturally cycles through them. These are assumptions about the environment, not just choices of optimizer.

### Forward and backward behavior

Forward-backward approaches alternate a task policy with a reset policy. Learning the reset behavior can reduce manual intervention, but assumes that recovery is feasible from the states the forward policy visits. A dropped or broken object is not made reversible by adding a backward policy.

MEDAL relaxes the goal of returning to one exact starting configuration by encouraging states drawn from a demonstration distribution. Multi-task systems can also reuse one task's outcome as another task's starting point, with a planner deciding which behaviors maintain a useful cycle.

### Deployment may allow only one attempt

Single-life settings remove the convenience of repeated trial-and-error after a mistake. Pretrained skills and prior data become especially valuable, but distribution shift remains: the deployment environment may differ from the one in which those skills were learned.

The evaluation should count human interventions, resets, real elapsed time, and failures alongside task reward. A method that achieves a high final score after frequent manual rescue has solved a different problem from a system that learns unattended.
