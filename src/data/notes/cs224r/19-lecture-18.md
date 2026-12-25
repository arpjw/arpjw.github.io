---
id: "lecture-18"
order: 19
title: "18. Frontiers and doing research"
date: "May 30, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/18_cs224r_frontiers_how_to_research.pdf"
pages: "4–27, 34–47"
---

The final lecture brings the course back to a few unresolved questions: how to specify the right objective, how to use prior knowledge, how to learn efficiently from large datasets, and how to evaluate behavior that changes after deployment. These are the frontiers discussed in the Spring 2025 course, rather than a claim about the latest state of the field.

### Capable optimization exposes weak objectives

A stronger agent has more ways to exploit a proxy reward. Reward specification and evaluation therefore become more important as optimization improves. Learned rewards can help express difficult objectives, but they move part of the specification problem into data collection, model generalization, and feedback quality.

World models and pretrained policies offer substantial prior knowledge. The open question is how reliably that knowledge supports decisions under a changed environment or objective. Predicting familiar observations is different from controlling a system through unfamiliar interventions.

### Scaling requires an evaluation story

More offline data does not automatically fix errors on unsupported actions. More online experience does not automatically produce a faithful value function. Evaluate the actual distribution of tasks and decisions, including the shifts that matter in deployment, rather than relying only on a convenient aggregate benchmark.

### Research as reducing uncertainty

A promising project combines an important problem with a tractable way to learn something about it. Before building a large system, identify the assumption most likely to invalidate the idea and design a small experiment that tests it directly.

A practical sequence is to establish a simple baseline, isolate one proposed mechanism, and decide in advance what outcome would change the next step. If a result fails, distinguish a broken implementation from an incorrect hypothesis. If it succeeds, test whether a simpler explanation accounts for the gain.

The connection to the rest of the course is close: good research, like good exploration, spends limited resources on observations that can change a decision. A negative result can be useful when it rules out a concrete possibility and is reported with enough detail to interpret.
