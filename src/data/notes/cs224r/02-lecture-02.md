---
id: "lecture-02"
order: 2
title: "2. Imitation learning"
date: "April 4, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/02_cs224r_imitation_2025.pdf"
pages: "5–25"
---

Demonstrations give us a straightforward place to start: learn to take the actions an expert takes. Behavioral cloning treats this as supervised learning, usually by minimizing negative log likelihood. It's especially useful when collecting experience is expensive and showing good behavior is easier than writing a reward for it.

### Averages are not always actions

Imagine an expert going around an obstacle, sometimes on the left and sometimes on the right. A deterministic policy trained with squared error may average those actions and head straight into the obstacle. Making the network larger doesn't fix that output assumption. The policy needs a way to represent more than one reasonable action.

Mixture models, autoregressive action representations, and diffusion policies can represent these alternatives. Each comes with tradeoffs. Discretizing actions requires choosing a resolution; generating them iteratively can add latency. The shape of the output distribution matters as much as the network's capacity.

<!-- visual:imitation -->

### The policy changes its own inputs

Cloning learns from states the expert visited. Once deployed, the policy visits states created by its own actions. A small mistake can take it somewhere unfamiliar, where the demonstrations offer little guidance on recovery. Low imitation loss on held-out data is encouraging, but we still need rollouts to see how the policy behaves over time.

DAgger collects expert labels on states the learner actually visits, adds them to the dataset, and retrains. The expert answers what the learner should have done in that situation. Human-gated versions collect feedback through interventions. This can reduce the labeling burden, though someone still needs to decide when to take over.

### What makes a demonstration useful?

Useful demonstrations cover a range of states, including ways to recover from mistakes. How we collect them matters too. Kinesthetic teaching, teleoperation, and paired robot mechanisms differ in ease of use and how closely they match deployment. Learning from human video adds another challenge: human movements don't map directly to a robot's controls.

Further reading: Chi et al., [Diffusion Policy](https://arxiv.org/abs/2303.04137), for a concrete generative policy representation.
