---
id: "lecture-05"
order: 5
title: "5. Off-policy actor-critic"
date: "April 16, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/05_cs224r_offpolicy_actor_critic_2025.pdf"
pages: "7–23"
---

We can reuse experience in two main ways. One is to take several controlled updates on a recent on-policy batch. The other is to learn from a replay buffer containing experience from many earlier policies. PPO mainly uses the first approach; methods such as SAC support the second.

### PPO and advantage estimation

PPO compares how likely a sampled action is under the new policy and the old one. Its clipped surrogate uses the smaller of the ordinary ratio-weighted advantage and a clipped version. Depending on the advantage's sign, clipping removes some incentive to push the update too far. It helps control policy changes, but it doesn't guarantee a fixed KL bound.

Generalized advantage estimation combines TD residuals across time:

<div class="equation"><math display="block" aria-label="estimated advantage t equals sum over l of gamma lambda to l times delta t plus l"><mrow><msub><mover><mi>A</mi><mo>^</mo></mover><mi>t</mi></msub><mo>=</mo><munder><mo>∑</mo><mrow><mi>l</mi><mo>≥</mo><mn>0</mn></mrow></munder><msup><mrow><mo>(</mo><mi>γ</mi><mi>λ</mi><mo>)</mo></mrow><mi>l</mi></msup><msub><mi>δ</mi><mrow><mi>t</mi><mo>+</mo><mi>l</mi></mrow></msub></mrow></math><div class="equation-label">The sum stops at the rollout boundary, with terminal masking and any valid final bootstrap.</div></div>

λ controls how much weight goes to distant residuals. Smaller values rely more on the critic. Larger values use more of the sampled future. The choice balances bias and variance, so increasing λ isn't automatically an improvement.

### Replay with a state-action critic

A replayed transition gives us (s, a, r, s′). To evaluate the current policy, sample its next action at s′ and bootstrap from that action's Q-value. The actor then uses the critic to improve its choices. Keep the two actions distinct: the recorded action comes from the dataset, while the next action comes from the policy we're evaluating.

SAC also rewards policy entropy, encouraging a spread over valuable actions. Its soft value targets include the matching log-policy term. This can help with exploration and stability, though it still depends on data coverage and the quality of the critic.

Further reading: [PPO](https://arxiv.org/abs/1707.06347), Schulman et al.; [SAC](https://arxiv.org/abs/1801.01290), Haarnoja et al.
