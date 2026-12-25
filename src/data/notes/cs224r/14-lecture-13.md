---
id: "lecture-13"
order: 14
title: "13. Meta-reinforcement learning"
date: "May 14, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/13_cs224r_metarl_2025.pdf"
pages: "7–25, 29–37"
---

Multi-task RL supplies a task description. Meta-RL asks an agent to infer how to behave from experience with a task, often when the task identity is hidden. Training therefore optimizes not only behavior, but an adaptation procedure.

### A policy can learn without changing weights

A recurrent policy receives observations, previous actions, and rewards. Its hidden state summarizes the interaction history, allowing its behavior to change as it discovers what task it is in. Network weights may remain fixed at meta-test time even while the agent adapts through memory.

Reset boundaries are essential. Memory may persist across episodes belonging to one task, since earlier attempts contain useful evidence. It must be reset between independent tasks when the evaluation assumes no information carries over. Accidentally sharing context across tasks changes the problem being measured.

### Hidden tasks create partial observability

The same visible state can call for different actions depending on an unobserved goal or environment parameter. History is useful because it reveals that latent task. Seen this way, meta-RL is a partially observable control problem whose missing information includes the task itself.

Success depends on the relationship between training and test tasks. Fast adaptation within a familiar task family is not evidence of unrestricted adaptation to arbitrary new objectives or dynamics.

### Exploration must gather useful evidence

A meta-agent may need to spend early actions learning which task it faces, even when those actions earn little immediate reward. This creates a coupled problem: an exploration strategy is only useful if the later policy can exploit its information, and the later policy cannot learn to do so without informative experience.

Context-based approaches such as PEARL infer a latent task representation and use posterior sampling for behavior. This can be effective, but sampling plausible task behaviors need not discover a purely informational action, such as reading a sign before choosing a route.

Further reading: Duan et al., [RL²: Fast Reinforcement Learning via Slow Reinforcement Learning](https://arxiv.org/abs/1611.02779).
