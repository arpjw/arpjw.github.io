---
id: "lecture-05"
order: 5
title: "5. Off-policy actor-critic"
date: "April 16, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/05_cs224r_offpolicy_actor_critic_2025.pdf"
pages: "7–23"
---

There are two distinct ways to reuse experience: take several controlled updates on a recent on-policy batch, or learn from a replay buffer collected by many earlier policies. PPO mainly follows the first approach; methods such as SAC support the second.

### PPO and advantage estimation

PPO compares the probability of a sampled action under the new and old policies. Its clipped surrogate takes the smaller of the ordinary ratio-weighted advantage and a clipped version. The sign of the advantage matters: clipping removes some incentive to move too far in a favorable direction. It is not a hard constraint guaranteeing that the new policy stays within a fixed KL distance.

Generalized advantage estimation combines TD residuals across time:

<div class="equation"><math display="block" aria-label="estimated advantage t equals sum over l of gamma lambda to l times delta t plus l"><mrow><msub><mover><mi>A</mi><mo>^</mo></mover><mi>t</mi></msub><mo>=</mo><munder><mo>∑</mo><mrow><mi>l</mi><mo>≥</mo><mn>0</mn></mrow></munder><msup><mrow><mo>(</mo><mi>γ</mi><mi>λ</mi><mo>)</mo></mrow><mi>l</mi></msup><msub><mi>δ</mi><mrow><mi>t</mi><mo>+</mo><mi>l</mi></mrow></msub></mrow></math><div class="equation-label">The sum stops at the rollout boundary, with terminal masking and any valid final bootstrap.</div></div>

λ controls how much distant residuals contribute. Smaller values rely more heavily on the critic; larger values use more of the sampled future. This is a bias-variance choice, not a universal constant to maximize.

### Replay with a state-action critic

A replayed transition supplies (s, a, r, s′). To evaluate the current policy, draw the next action from that policy at s′ and bootstrap its Q-value. The actor then improves its actions according to the critic. The transition action belongs to the data; the continuation action belongs to the policy being evaluated.

SAC additionally rewards policy entropy, encouraging a distribution over valuable actions rather than only a point estimate. Its soft value targets include the corresponding log-policy term. This can improve exploration and stability, but it does not eliminate coverage problems or critic error.

Further reading: [PPO](https://arxiv.org/abs/1707.06347), Schulman et al.; [SAC](https://arxiv.org/abs/1801.01290), Haarnoja et al.
