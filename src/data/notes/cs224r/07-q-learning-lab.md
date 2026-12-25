---
id: "q-learning-lab"
order: 7
title: "Supplement. Q-learning in practice"
date: "April 18, 2025"
lecturer: "Anikait Singh"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/section_q_learning_tutorial.pdf"
pages: "18–31"
---

This session connects the Bellman update to the code that trains a Q-network. A useful habit is to check two things separately: whether the target is correct, and whether gradients flow through the intended parts of the computation.

### Which quantity gets differentiated?

The online network predicts Q(s, a) for the action stored in the transition. We compute the target from the observed reward and a next-state estimate, then detach it. For this update, the optimizer moves the prediction toward a fixed number. Even with a target network, it's worth checking that gradients stop where they should.

A hard update periodically copies the online weights into the target network. A Polyak update moves the target weights a small fraction toward the online weights each step. Both slow down changes to the target, but their schedules and hyperparameters work differently.

### Three checks before tuning

- **Action indexing:** the network outputs a value for every discrete action. Use the value for the recorded action when computing the regression loss.
- **Episode boundaries:** a true terminal target has no future value. For time-limit truncations, check the environment's intended behavior and use the correct final observation.
- **Value scale:** reward size, discounting, and episode duration all affect the scale of Q. A rising loss can come from those scales as well as from a bug.

Huber loss and gradient clipping can soften large updates, but they won't fix a wrong target. Replay reduces correlation between adjacent samples. It still needs useful coverage, and its data can reflect outdated behavior.

### Reading value estimates skeptically

Maximization tends to select optimistic errors. Double estimators reduce that effect; taking the minimum across critics adds a more conservative tendency. Adding critics doesn't automatically make the values accurate. A useful check is to compare predictions with returns actually achieved by the evaluated policy, allowing for discounting and randomness.
