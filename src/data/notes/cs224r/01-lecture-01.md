---
id: "lecture-01"
order: 1
title: "1. Introduction"
date: "April 2, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/01_cs224r_intro_2025.pdf"
pages: "32–44"
---

An RL agent learns through the consequences of its actions. Unlike a supervised predictor evaluated on a fixed dataset, it helps determine the data it will see next. A good action may have little immediate benefit but make a valuable future state reachable.

### States, observations, and policies

A Markov state contains the information needed to predict the next state given the action. An observation is what the agent actually receives. A camera image need not reveal velocity or an object hidden behind the camera, so an observation-based policy may need memory. Writing π(a | s) assumes access to a suitable state representation; it does not make partial observability disappear.

A trajectory is generated jointly by the initial-state distribution, the policy, and the environment dynamics. Learning changes the policy, which changes the distribution of entire trajectories. The objective is an expectation over this distribution, rather than the reward of one fortunate rollout.

### Reward and return

Throughout these notes, rₜ is the reward following action aₜ. The discounted return is:

<div class="equation"><math display="block" aria-label="G t equals sum over k of gamma to k times r t plus k"><mrow><msub><mi>G</mi><mi>t</mi></msub><mo>=</mo><munderover><mo>∑</mo><mrow><mi>k</mi><mo>=</mo><mn>0</mn></mrow><mrow><mi>T</mi><mo>−</mo><mi>t</mi><mo>−</mo><mn>1</mn></mrow></munderover><msup><mi>γ</mi><mi>k</mi></msup><msub><mi>r</mi><mrow><mi>t</mi><mo>+</mo><mi>k</mi></mrow></msub></mrow></math></div>

Setting γ = 1 recovers the finite-horizon, undiscounted objective used in the introductory derivation. Vπ(s) averages future return when the policy starts in s; Qπ(s, a) fixes the first action before following that policy. Both depend on which policy supplies the future actions.

<!-- visual:discount -->

<details class="derivation"><summary>A small return calculation</summary><p>Rewards 1, 0, and 2 with γ = 0.9 give a return of 1 + 0.9 × 0 + 0.9² × 2 = 2.62. An action with a smaller immediate reward can still be preferable if it opens up a better continuation.</p></details>

The course develops three complementary tools: directly improve a policy, estimate values to guide decisions, or learn a model and plan with it. Their differences are largely about where they spend data and computation, and which approximation errors they introduce.
