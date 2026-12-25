---
id: "lecture-08"
order: 9
title: "8. Learning rewards"
date: "April 25, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/08_cs224r_reward_learning_2025.pdf"
pages: "12–30"
---

Before optimizing a policy, we need to decide what counts as doing well. Handwritten rewards often capture an easy-to-measure proxy for the task. Reward learning uses examples, comparisons, or human feedback to build a more useful training signal.

### Success examples and distribution shift

A classifier trained on successful outcomes can provide a learned reward. The policy may then find states that the classifier confidently gets wrong. Updating it with policy-generated examples can help it keep up with the changing data. We still need to interpret its score carefully: distinguishing demonstrations from policy states doesn't automatically give a calibrated probability of success.

Adversarial imitation uses a similar loop. A discriminator learns to distinguish expert behavior from learner behavior, and the policy tries to reduce that difference. This supplies feedback without an explicit task reward, although both models keep changing during training.

### Preferences over trajectories

It's often easier to compare two attempts than to give each a numerical score. A pairwise reward model uses the difference in predicted returns to estimate which trajectory a person will prefer. A logistic function turns that difference into a probability:

<div class="equation"><math display="block" aria-label="probability winner preferred to loser equals sigmoid of predicted winner return minus predicted loser return"><mrow><mi>P</mi><mo>(</mo><mi>τw</mi><mo>≻</mo><mi>τl</mi><mo>)</mo><mo>=</mo><mi>σ</mi><mo>(</mo><mi>R</mi><mo>(</mo><mi>τw</mi><mo>)</mo><mo>−</mo><mi>R</mi><mo>(</mo><mi>τl</mi><mo>)</mo><mo>)</mo></mrow></math></div>

For a trajectory, R can be the sum of learned per-step rewards. We train the model to make the observed comparisons likely, then use its reward to optimize the policy. As the policy changes, it may visit new situations or find ways to exploit the learned reward.

### Feedback is part of the system

People's preferences can vary with context, conflict with one another, or miss an important hidden outcome. AI feedback also reflects the strengths and blind spots of its judge. After training, check behavior using evidence beyond the reward model's own score, especially if the policy has been optimized strongly against it.

Further reading: Christiano et al., [Deep Reinforcement Learning from Human Preferences](https://arxiv.org/abs/1706.03741).
