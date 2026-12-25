---
id: "q-learning-lab"
order: 7
title: "Supplement. Q-learning in practice"
date: "April 18, 2025"
lecturer: "Anikait Singh"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/section_q_learning_tutorial.pdf"
pages: "18–31"
---

The supplementary session connects Bellman updates to the mechanics of a neural-network implementation. Its most useful distinction is between an algorithm's mathematical target and the computation graph used to fit that target.

### Which quantity gets differentiated?

The online network predicts Q(s, a) for the action actually stored in the transition. The target is computed from the observed reward and a next-state estimate, then detached. The optimizer moves the prediction toward that fixed number for the current update. A target network alone is not a substitute for checking gradient flow.

A hard target update periodically copies online weights. A Polyak update moves target weights a small fraction toward the online network each step. Both slow target drift, but they operate on different schedules and require corresponding hyperparameter choices.

### Three checks before tuning

- **Action indexing:** a discrete Q-network outputs a value for every action, but the regression loss uses the component corresponding to the recorded action.
- **Episode boundaries:** a true terminal target contains no future value. Time-limit truncations require the environment's intended semantics and the correct final observation.
- **Value scale:** reward magnitude, discounting, and episode duration affect the scale of Q. A growing loss can reflect a scale problem as well as an algorithmic bug.

Huber loss and gradient clipping can reduce the influence of large updates. Neither repairs an incorrect target. Replay reduces adjacent-sample correlation, but the buffer can still have poor coverage or stale behavior.

### Reading value estimates skeptically

Maximization turns estimation noise into selection bias. Double estimators reduce this coupling; taking a minimum across critics introduces a different, conservative tendency. More critics are not automatically more accurate. It is useful to compare predicted values with realized returns under the evaluated policy, while accounting for discounting and stochastic outcomes.
