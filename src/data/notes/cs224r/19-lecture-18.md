---
id: "lecture-18"
order: 19
title: "18. Frontiers and doing research"
date: "May 30, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/18_cs224r_frontiers_how_to_research.pdf"
pages: "4–27, 34–47"
---

The final lecture returns to several open questions: choosing useful objectives, drawing on prior knowledge, learning from large datasets, and evaluating behavior after deployment. This is the course's Spring 2025 view of the field, rather than a survey of the latest results.

### Capable optimization exposes weak objectives

As agents become more capable, they can find more ways to exploit a proxy reward. That makes reward specification and evaluation increasingly important. Learning the reward can help with difficult objectives, but then data quality, generalization, and feedback become part of getting that objective right.

World models and pretrained policies bring substantial prior knowledge. The question is how reliably they can use it when the environment or objective changes. Predicting familiar observations doesn't, by itself, establish that a model can guide unfamiliar actions successfully.

### Scaling requires an evaluation story

More offline data doesn't automatically fix estimates for unsupported actions. More online experience doesn't automatically make the value function accurate. Evaluation needs to cover the tasks and decisions we care about, including likely deployment shifts. A single aggregate benchmark may leave those questions unanswered.

### Research as reducing uncertainty

A promising project starts with an important problem and a manageable way to investigate it. Before building a large system, find the assumption most likely to make the idea fail. Then design a small experiment that tests that assumption directly.

Start with a simple baseline, isolate the mechanism you want to study, and decide what result would change your next step. If the experiment fails, check whether the implementation or the hypothesis is responsible. If it succeeds, look for a simpler explanation of the improvement.

This connects back to exploration: spend limited resources on evidence that can change a decision. A negative result can still be useful when it rules out a specific possibility and includes enough detail for someone else to understand why.
