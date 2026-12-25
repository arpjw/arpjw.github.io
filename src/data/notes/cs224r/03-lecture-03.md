---
id: "lecture-03"
order: 3
title: "3. Policy gradients"
date: "April 9, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/03_cs224r_policy_gradients_2025.pdf"
pages: "7–26"
---

Policy gradients make actions linked to better outcomes more likely. We can do this even when we can't differentiate through the environment, which makes the approach useful for many kinds of control problems.

### Differentiating an expectation

Start with the finite-horizon, undiscounted objective J(θ). The log-derivative identity lets us write its gradient as an expectation of return times a trajectory's log-probability gradient. When we expand that probability, only the policy terms contribute a θ derivative, provided the initial distribution and dynamics do not depend on the policy parameters.

<div class="equation"><math display="block" aria-label="gradient J equals expectation of sum over t of gradient log policy times return"><mrow><msub><mo>∇</mo><mi>θ</mi></msub><mi>J</mi><mo>=</mo><mi>𝔼</mi><mo>[</mo><munder><mo>∑</mo><mi>t</mi></munder><msub><mo>∇</mo><mi>θ</mi></msub><mi>log</mi><msub><mi>π</mi><mi>θ</mi></msub><mo>(</mo><msub><mi>a</mi><mi>t</mi></msub><mo>|</mo><msub><mi>s</mi><mi>t</mi></msub><mo>)</mo><msub><mi>G</mi><mi>t</mi></msub><mo>]</mo></mrow></math><div class="equation-label">Here γ = 1. For J = E[Σ γᵗrₜ], using discounted Gₜ also requires the outer γᵗ weighting in this finite-horizon expression.</div></div>

An action can't change rewards that arrived before it. Using reward-to-go drops those earlier rewards from its learning signal without changing the expected gradient. We can also subtract an action-independent baseline. That keeps the expected score-function gradient unchanged and can substantially reduce variance.

### The estimator is the difficult part

The challenge is getting a useful estimate from sampled experience. With sparse rewards, successful trajectories may be rare. With long horizons, it can be hard to tell which actions helped. A state-dependent value baseline gives us a reference point: how much return did we expect from this state before seeing the action's outcome?

In a typical surrogate loss, the sampled return or advantage is a fixed weight on log probability. Keep that weight fixed during backpropagation. Differentiating through it would give a different estimator from the one derived here.

### Reusing experience

Importance sampling lets us account for data collected by an older policy. The difficulty is that multiplying action-probability ratios across a trajectory can produce very high variance. Per-step ratios are easier to work with, but they don't correct every change in the state distribution. Limiting how far the policy moves helps when reusing a batch, motivating trust-region methods and PPO.
