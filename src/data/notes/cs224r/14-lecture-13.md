---
id: "lecture-13"
order: 14
title: "13. Meta-reinforcement learning"
date: "May 14, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/13_cs224r_metarl_2025.pdf"
pages: "7–25, 29–37"
---

In multi-task RL, we give the agent a task description. In meta-RL, the agent often has to work out the task from experience. Training therefore needs to teach both how to act and how to adapt as more information arrives.

### A policy can learn without changing weights

A recurrent policy receives observations, previous actions, and rewards. Its hidden state keeps track of that history, so its behavior can change as it learns about the task. At meta-test time, the weights can stay fixed while memory drives the adaptation.

When memory resets matters. Keeping it across episodes of the same task lets the agent use what it learned in earlier attempts. Between independent tasks, reset it if the evaluation assumes no information carries over. Otherwise, shared context changes the problem we're measuring.

### Hidden tasks create partial observability

The same visible state may call for different actions depending on a hidden goal or environment parameter. History helps the agent infer that missing information. From this perspective, meta-RL is a partially observable control problem in which the task itself is partly hidden.

The relationship between training and test tasks still matters. Quickly adapting to a familiar family of tasks doesn't show that the agent can adapt to arbitrary new objectives or dynamics.

### Exploration must gather useful evidence

Early actions may be useful mainly because they reveal which task the agent faces. Learning this behavior is tricky: exploration needs to gather information the later policy can use, but that policy needs informative experience to learn how to use it.

Methods such as PEARL infer a latent task representation from context and use posterior sampling to guide behavior. This can work well, but trying behaviors for plausible tasks may miss actions whose main purpose is gathering information. Reading a sign before choosing a route is one example.

Further reading: Duan et al., [RL²: Fast Reinforcement Learning via Slow Reinforcement Learning](https://arxiv.org/abs/1611.02779).
