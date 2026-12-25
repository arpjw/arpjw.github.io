---
id: "lecture-03"
order: 3
title: "3. Policy gradients"
date: "April 9, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/03_cs224r_policy_gradients_2025.pdf"
pages: "7–26"
---

Policy gradients improve a stochastic policy by increasing the probability of actions associated with good outcomes. The useful surprise is that this does not require differentiating through the environment.

### Differentiating an expectation

For the finite-horizon, undiscounted objective J(θ), the log-derivative identity gives a trajectory score multiplied by return. Expanding the trajectory probability leaves policy terms: the initial distribution and dynamics contribute no θ derivative when they are independent of the policy parameters.

<div class="equation"><math display="block" aria-label="gradient J equals expectation of sum over t of gradient log policy times return"><mrow><msub><mo>∇</mo><mi>θ</mi></msub><mi>J</mi><mo>=</mo><mi>𝔼</mi><mo>[</mo><munder><mo>∑</mo><mi>t</mi></munder><msub><mo>∇</mo><mi>θ</mi></msub><mi>log</mi><msub><mi>π</mi><mi>θ</mi></msub><mo>(</mo><msub><mi>a</mi><mi>t</mi></msub><mo>|</mo><msub><mi>s</mi><mi>t</mi></msub><mo>)</mo><msub><mi>G</mi><mi>t</mi></msub><mo>]</mo></mrow></math><div class="equation-label">Here γ = 1. For J = E[Σ γᵗrₜ], using discounted Gₜ also requires the outer γᵗ weighting in this finite-horizon expression.</div></div>

Rewards received before an action cannot be caused by it. Replacing full-trajectory return with reward-to-go removes this irrelevant noise without changing the expectation. Subtracting an action-independent baseline also leaves the expected score-function gradient unchanged, while potentially reducing variance substantially.

### The estimator is the difficult part

Sparse rewards make useful trajectories rare. Long horizons make credit assignment noisy. A state-dependent value baseline estimates how much return was already expected, so the policy update can focus on whether the action did better or worse than that expectation.

In a typical surrogate loss, the sampled return or advantage is treated as a fixed weight on log probability. Backpropagating through that weight is not the score-function estimator being derived here.

### Reusing experience

Importance sampling can correct sampling from an older policy, but products of action-probability ratios can become extremely variable. Per-step ratios are more manageable but do not, by themselves, correct every change in the state distribution. This motivates limiting policy movement when reusing a batch, and leads into trust-region methods and PPO.
