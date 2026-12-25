---
id: "lecture-07"
order: 8
title: "7. Offline reinforcement learning"
date: "April 23, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/07_cs224r_offline_rl_2025.pdf"
pages: "7–28"
---

Offline RL learns from a fixed dataset. The agent can't try an uncertain action and collect fresh evidence about what happens. That makes optimistic value errors especially troublesome: the optimizer may choose an unsupported action, and no new rollout arrives to correct the estimate.

### Off-policy is not enough

An off-policy algorithm can reuse another policy's data, but its online version may still depend on new interaction to fix bad estimates. Offline learning removes that option. A sensible baseline is selective imitation: first see how far we can get by fitting the better behavior already in the dataset.

Advantage-weighted regression puts more weight on dataset actions with higher estimated advantage. The policy improves through a weighted supervised objective. This reduces the need to search for actions that look valuable to the critic but have little support in the data.

<!-- visual:offline -->

### Implicit Q-learning

IQL fits a state value using an upper expectile of Q-values for dataset actions. It then trains Q toward r + γV(s′) and learns the actor through advantage-weighted imitation. This avoids explicitly maximizing Q over unseen actions during fitting. The neural functions can still make poor predictions outside the data.

An expectile uses squared error with different weights on either side of the estimate. With residual u = Q − V, a parameter τ > 0.5 penalizes positive residuals more heavily and moves V upward. The slides use V − Q instead, so the corresponding parameter is below 0.5. These are the same idea written with opposite residual signs and complementary parameters.

### Conservative Q-learning

CQL adds a cost for assigning high values to candidate actions relative to dataset actions. A common discrete-action penalty is log-sum-exp over Q minus the average Q for dataset actions, added alongside Bellman regression. This discourages unsupported optimism. It doesn't guarantee that every learned value is a valid lower bound under arbitrary approximation.

Further reading: [Implicit Q-Learning](https://arxiv.org/abs/2110.06169), Kostrikov, Nair, and Levine; [Conservative Q-Learning](https://arxiv.org/abs/2006.04779), Kumar et al.
