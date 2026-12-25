---
id: "lecture-17"
order: 18
title: "17. Sim-to-real transfer"
date: "May 28, 2025"
lecturer: "Ashish Kumar"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/17_rl_for_robotics.pdf"
pages: "14–20, 39–60, 61–77"
---

Simulation lets us train robots at a much larger scale. The challenge comes when the policy meets real friction, contact, delays, and sensor readings. This lecture looks at ways to adapt to those differences and choose what information the policy should use.

### Privileged information during training

Rapid Motor Adaptation trains a base policy in simulation using a latent representation of environmental properties. An adaptation module learns to estimate that representation from recent proprioception and action history. On the real robot, this estimate replaces the privileged simulator information.

The robot can then adjust its behavior while keeping its trained weights fixed. It is inferring the current situation from recent experience, rather than running gradient-based policy learning on the robot. Domain randomization provides varied training conditions; the adaptation module uses history to respond to the conditions it encounters.

<!-- visual:adaptation -->

### Seeing terrain before contacting it

Proprioception tells the robot about terrain through its effect on movement, often after contact. Vision can help it anticipate what's ahead. The lecture uses teacher-student approaches: a teacher gets privileged terrain information during training, while the deployable student learns from depth observations and history.

The student has to learn to control the robot with less direct information than the teacher had. For distillation to work, its observations need to contain enough useful evidence, and training needs to cover the situations it will encounter during deployment.

### Representation is an empirical choice

An explicit map can help with planning and inspection, but it adds estimation errors and integration work. Direct learned representations remove some of those components, while making certain failures harder to diagnose. The lecture's comparisons tell us about the systems tested; they don't establish that maps are unnecessary in general.

The later manipulation examples show how demanding contact-rich tasks can be for simulation. Accurate dynamics, useful rewards, and reliable sensing all matter, and improving one doesn't remove the need for the others.

Further reading: Kumar et al., [RMA: Rapid Motor Adaptation for Legged Robots](https://arxiv.org/abs/2107.04034).
