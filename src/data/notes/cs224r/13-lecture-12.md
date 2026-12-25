---
id: "lecture-12"
order: 13
title: "12. Multi-task and goal-conditioned RL"
date: "May 9, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/12_cs224r_mtrl_gcrl_2025.pdf"
pages: "11–27"
---

One policy can handle several tasks if we also tell it which task to perform. The description might be an identifier, a goal state, an image, or language. The policy π(a | s, z) then responds to both the current situation and the requested behavior.

### Sharing is a modeling choice

Sharing parameters lets tasks benefit from common features and skills. It can also cause interference when tasks compete for capacity or produce gradients at different scales. How we sample tasks matters too. If easy or frequent tasks dominate the data, the overall score can look good while difficult tasks get little attention.

A task-conditioned value function Q(s, a, z) judges an action for a specific objective. If we leave out z while different goals give different rewards, the critic may end up averaging incompatible targets.

### Hindsight experience replay

An attempt that fails at one goal may still reach another. HER takes the observed trajectory, labels it with an achieved goal, recomputes the rewards, and reuses those transitions in an off-policy update.

Suppose a robot tries to move an object to the far corner but stops halfway. We can still learn from how it reached the halfway point. The movement really happened; we're changing the goal used to learn from it. We aren't claiming that the robot reached the original target.

<!-- visual:hindsight -->

### When is relabeling legitimate?

Relabeling works when the new goal is compatible with the recorded dynamics and we can compute its reward from the experience. If the goal changes when an episode should end, termination needs to be handled consistently too. Changing a target location is much simpler than changing a task's physics.

Learning several goals under shared dynamics and adapting to a new environment are different challenges. Doing well on relabeled training experience is useful evidence for the first, but doesn't establish the second.

Further reading: Andrychowicz et al., [Hindsight Experience Replay](https://arxiv.org/abs/1707.01495).
