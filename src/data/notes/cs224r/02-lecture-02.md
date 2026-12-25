---
id: "lecture-02"
order: 2
title: "2. Imitation learning"
date: "April 4, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/02_cs224r_imitation_2025.pdf"
pages: "5–25"
---

Demonstrations turn policy learning into a supervised problem. Behavioral cloning fits the demonstrated action distribution given an observation, usually by minimizing negative log likelihood. It is a strong starting point when interaction is costly and competent behavior is easier to demonstrate than to specify with a reward.

### Averages are not always actions

Suppose an expert can pass an obstacle on either side. A deterministic policy trained with squared error may predict the average of the two demonstrated actions, straight into the obstacle. A larger network does not solve a mismatch between a multimodal action distribution and a unimodal output model.

Mixture models, autoregressive action representations, and diffusion policies offer different ways to represent several plausible behaviors. Their costs differ: action discretization introduces resolution choices, while iterative generation can add latency. The policy's distributional assumptions matter alongside its network capacity.

<!-- visual:imitation -->

### The policy changes its own inputs

Cloning trains on expert states but runs on states induced by the learned policy. One small mistake can move it away from the demonstrations; errors then compound because recovery behavior is missing. Low held-out imitation loss is useful evidence about prediction, but it does not directly measure closed-loop competence.

DAgger addresses this mismatch by collecting expert labels on states visited by the learner, aggregating them with the dataset, and retraining. The expert is supplying the action that should have been taken in the learner's situation. Human-gated variants use interventions, which reduce some supervision burden but introduce decisions about when the human takes over.

### What makes a demonstration useful?

Coverage, recovery examples, and the collection interface all matter. Kinesthetic teaching, teleoperation, and paired robot mechanisms trade off ease of control and fidelity to deployment. Human video also raises an embodiment problem: the action a human performs may not correspond directly to the robot's controls.

Further reading: Chi et al., [Diffusion Policy](https://arxiv.org/abs/2303.04137), for a concrete generative policy representation.
