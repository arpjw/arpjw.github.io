---
id: "lecture-12"
order: 13
title: "12. Multi-task and goal-conditioned RL"
date: "May 9, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/12_cs224r_mtrl_gcrl_2025.pdf"
pages: "11–27"
---

Rather than training a separate policy for each task, condition a shared policy on a task description. The condition might be an identifier, a goal state, an image, or language. The resulting policy π(a | s, z) must respond to both the situation and the requested behavior.

### Sharing is a modeling choice

Shared parameters can transfer useful features and behavior across tasks. They can also create interference when tasks compete for capacity or produce gradients at different scales. The sampling distribution matters: a dataset dominated by easy or frequent tasks can make aggregate performance look healthy while difficult tasks receive little learning signal.

A task-conditioned value function Q(s, a, z) evaluates actions for a particular objective. Omitting z when different goals assign different rewards can force the critic to average incompatible targets.

### Hindsight experience replay

A failed attempt to reach one goal may have successfully reached another. HER relabels an observed trajectory with an achieved goal, recomputes rewards for that goal, and reuses the transitions in an off-policy update.

For example, a robot trying to move an object to the far corner may stop halfway. The same movement is evidence about reaching the halfway position. Relabeling creates a useful learning problem from the transition; it does not invent a new transition or pretend the original goal was achieved.

<!-- visual:hindsight -->

### When is relabeling legitimate?

The dynamics must remain compatible with the changed goal, and the reward for the new goal must be computable from the recorded experience. Goal-dependent termination also needs consistent treatment. Relabeling a target location is much simpler than relabeling a task that changes the robot's physics.

The broader lesson is to distinguish learning a collection of goals under shared dynamics from generalizing to genuinely new environments. Strong performance on relabeled training experience does not establish the latter.

Further reading: Andrychowicz et al., [Hindsight Experience Replay](https://arxiv.org/abs/1707.01495).
