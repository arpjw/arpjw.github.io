---
id: "lecture-07"
order: 8
title: "7. Offline reinforcement learning"
date: "April 23, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/07_cs224r_offline_rl_2025.pdf"
pages: "7–28"
---

Offline RL learns from a fixed dataset without collecting corrective experience. This makes distribution shift especially dangerous: the optimizer can prefer an action because the critic extrapolates optimistically, and no new rollout arrives to expose the mistake.

### Off-policy is not enough

An off-policy algorithm can reuse data from another policy, but its online version may still rely on fresh interaction to correct bad estimates. Freezing the dataset removes that correction mechanism. A useful baseline is therefore selective imitation: fit the better observed behavior before trusting unrestricted value maximization.

Advantage-weighted regression gives dataset actions larger weights when their estimated advantage is higher. It improves behavior through a weighted supervised objective, reducing the need to optimize the actor over arbitrary actions unsupported by the data.

<!-- visual:offline -->

### Implicit Q-learning

IQL fits a state value using an upper expectile of dataset-action Q-values. It then trains Q toward r + γV(s′), and extracts an actor through advantage-weighted imitation. The fitting procedure avoids explicitly maximizing Q over unseen actions; that does not imply the neural functions cannot extrapolate poorly.

An expectile minimizes asymmetrically weighted squared error. With residual u = Q − V, a parameter τ > 0.5 penalizes positive residuals more heavily and moves V upward. The slides use the opposite residual convention, V − Q, so the corresponding parameter is below 0.5. The two descriptions agree after reversing the residual and replacing the parameter by its complement.

### Conservative Q-learning

CQL instead discourages high values on candidate actions relative to values on dataset actions. A common discrete-action penalty uses log-sum-exp over Q minus the dataset-action Q average, alongside Bellman regression. The purpose is to make unsupported optimism costly, not to prove that every learned estimate is a valid lower bound under arbitrary approximation.

Further reading: [Implicit Q-Learning](https://arxiv.org/abs/2110.06169), Kostrikov, Nair, and Levine; [Conservative Q-Learning](https://arxiv.org/abs/2006.04779), Kumar et al.
