---
id: "lecture-16"
order: 17
title: "16. Autonomous RL"
date: "May 23, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/16_cs224r_autonomy_2025.pdf"
pages: "5–32, 40–44"
---

Many RL experiments depend on someone resetting the environment after each attempt. A person moves the objects back, restores the robot, or returns the agent to its starting state. Autonomous RL treats that work as part of the learning problem and its cost.

### Removing resets changes the state distribution

Without resets, an agent may drift into a small part of the environment or reach a state it can't recover from. A policy that earns reward while running indefinitely may still perform poorly from the starting states used in evaluation. Making episodes longer doesn't resolve that mismatch by itself.

The system needs a way to return to useful states. That might come from recovery behavior, a curriculum that keeps relevant states reachable, or tasks that naturally lead into one another. Which option is feasible depends on the environment as well as the learning method.

### Forward and backward behavior

Forward-backward methods alternate between a task policy and a reset policy. Learning to reset can reduce human intervention, provided recovery is possible from the states the task policy visits. A backward policy can't undo every dropped or broken object.

MEDAL allows the agent to return to states from a demonstration distribution instead of one exact starting configuration. In a multi-task system, one task's ending can also serve as another task's beginning. A planner can help choose behaviors that keep this cycle useful for learning.

### Deployment may allow only one attempt

In a single-life setting, the agent may not get another attempt after a mistake. Pretrained skills and prior data become especially useful. They still need to work under distribution shift, since deployment may differ from the environment where those skills were learned.

Alongside reward, count interventions, resets, elapsed time, and failures. A high final score after frequent human rescue tells us something different from successful learning without supervision. Both the outcome and the help needed to reach it matter.
