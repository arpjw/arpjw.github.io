---
id: "lecture-01"
order: 1
title: "1. Introduction"
date: "April 2, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/01_cs224r_intro_2025.pdf"
pages: "32–44"
---

An RL agent learns by acting and seeing what happens. Its actions also shape the situations it encounters next, so the data keeps changing as it learns. An action that earns little right now may still set up a much better outcome later.

### States, observations, and policies

A Markov state contains enough information to predict the next state, given an action. An observation is the information the agent actually receives. Those aren't always the same thing: a single camera image might leave out velocity or a hidden object. The policy may need memory to fill in those gaps. Writing π(a | s) assumes a suitable state representation; partial observability still needs to be handled.

The starting state, policy, and environment dynamics together produce a trajectory. Change the policy, and the trajectories change too. We care about expected performance across those possible trajectories, so one lucky rollout isn't enough to judge a policy.

### Reward and return

Throughout these notes, rₜ is the reward following action aₜ. The discounted return adds up the rewards that follow:

<div class="equation"><math display="block" aria-label="G t equals sum over k of gamma to k times r t plus k"><mrow><msub><mi>G</mi><mi>t</mi></msub><mo>=</mo><munderover><mo>∑</mo><mrow><mi>k</mi><mo>=</mo><mn>0</mn></mrow><mrow><mi>T</mi><mo>−</mo><mi>t</mi><mo>−</mo><mn>1</mn></mrow></munderover><msup><mi>γ</mi><mi>k</mi></msup><msub><mi>r</mi><mrow><mi>t</mi><mo>+</mo><mi>k</mi></mrow></msub></mrow></math></div>

Setting γ = 1 gives the finite-horizon, undiscounted objective from the introductory derivation. Vπ(s) is the expected future return from state s. Qπ(s, a) fixes the first action, then follows the policy from there. In both cases, the value depends on the policy used for future actions.

<!-- visual:discount -->

<details class="derivation"><summary>A small return calculation</summary><p>Rewards 1, 0, and 2 with γ = 0.9 give a return of 1 + 0.9 × 0 + 0.9² × 2 = 2.62. An action with a smaller immediate reward can still be preferable if it opens up a better continuation.</p></details>

The course develops three main tools: improve the policy directly, use value estimates to guide decisions, or learn a model and plan with it. Each uses data and computation differently, and each introduces its own approximation errors.
