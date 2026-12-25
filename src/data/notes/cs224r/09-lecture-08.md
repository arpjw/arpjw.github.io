---
id: "lecture-08"
order: 9
title: "8. Learning rewards"
date: "April 25, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/08_cs224r_reward_learning_2025.pdf"
pages: "12–30"
---

Even a capable optimizer needs a useful objective. Handwritten rewards often measure convenient proxies rather than the intended task. Reward learning asks whether examples, comparisons, or human feedback can supply a better training signal.

### Success examples and distribution shift

A classifier trained on successful outcomes can act as a learned reward, but the policy may discover states that the classifier confidently mislabels. Updating the classifier with policy-generated examples can help address this changing input distribution. Its score still needs interpretation: a discriminator separating demonstrations from policy states is not automatically a calibrated probability of task success.

This connects reward learning to adversarial imitation. A discriminator identifies differences between expert and learner behavior; the policy tries to reduce those differences. The resulting interaction can provide useful feedback without an explicit task reward, but both models are moving during training.

### Preferences over trajectories

A person may find it easier to compare two attempts than to assign each a numerical score. A pairwise reward model can predict the probability that a preferred trajectory wins using a logistic function of the difference in predicted returns:

<div class="equation"><math display="block" aria-label="probability winner preferred to loser equals sigmoid of predicted winner return minus predicted loser return"><mrow><mi>P</mi><mo>(</mo><mi>τw</mi><mo>≻</mo><mi>τl</mi><mo>)</mo><mo>=</mo><mi>σ</mi><mo>(</mo><mi>R</mi><mo>(</mo><mi>τw</mi><mo>)</mo><mo>−</mo><mi>R</mi><mo>(</mo><mi>τl</mi><mo>)</mo><mo>)</mo></mrow></math></div>

For a trajectory, R can be the sum of learned per-step rewards. Training maximizes the likelihood of observed comparisons. Policy optimization then uses the learned reward, creating another opportunity for distribution shift and reward exploitation.

### Feedback is part of the system

Preferences can be inconsistent, context-dependent, or insensitive to an important hidden outcome. AI-generated feedback inherits the strengths and blind spots of its judge. Evaluation should therefore include evidence beyond the reward model's own score, especially after optimizing strongly against it.

Further reading: Christiano et al., [Deep Reinforcement Learning from Human Preferences](https://arxiv.org/abs/1706.03741).
