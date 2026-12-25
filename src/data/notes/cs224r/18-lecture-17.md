---
id: "lecture-17"
order: 18
title: "17. Sim-to-real transfer"
date: "May 28, 2025"
lecturer: "Ashish Kumar"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/17_rl_for_robotics.pdf"
pages: "14–20, 39–60, 61–77"
---

Simulation makes large-scale robot training possible, but a policy eventually encounters real friction, contact, latency, and sensing. The lecture focuses on how to bridge that gap with learned adaptation and carefully chosen information interfaces.

### Privileged information during training

Rapid Motor Adaptation trains a base policy in simulation with a latent representation of environmental properties. An adaptation module learns to infer that representation from recent proprioception and action history. At deployment, the policy uses the inferred latent instead of privileged simulator parameters.

The system can therefore adapt its behavior online while keeping its trained weights fixed. This is inference from recent experience, distinct from running gradient-based policy learning on the physical robot. Domain randomization supplies variation during training; the adaptation mechanism uses interaction history to respond to the current setting.

<!-- visual:adaptation -->

### Seeing terrain before contacting it

Proprioception reveals terrain through its effect on motion, often after contact. Vision offers the possibility of anticipating an obstacle. The lecture develops teacher-student approaches in which a teacher has privileged terrain information and a deployable student learns from depth observations and history.

Distillation turns an easier training-time information problem into a harder deployment-time perception-and-control problem. Its success depends on the student observations containing enough information, and on exposure to the situations encountered in deployment.

### Representation is an empirical choice

An explicit map can support planning and inspection, but also introduces estimation errors and integration costs. Direct learned representations remove some of that machinery while making other failure modes harder to diagnose. The lecture's comparisons support conclusions about the evaluated systems, rather than a universal claim that mapping is unnecessary.

The later manipulation examples emphasize contact-rich behavior and the limits of simulation for more difficult physical interactions. Better dynamics, better task rewards, and robust sensing remain intertwined challenges.

Further reading: Kumar et al., [RMA: Rapid Motor Adaptation for Legged Robots](https://arxiv.org/abs/2107.04034).
