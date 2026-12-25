---
id: "lecture-09"
order: 10
title: "9. Preference optimization for LLMs"
date: "April 30, 2025"
lecturer: "Archit Sharma"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/09_cs224r-2025-rlhf.pdf"
pages: "23–40, 48–57"
---

Instruction tuning teaches a language model to respond to requests. Preference optimization adds feedback about which responses people favor. That can make answers more useful, but neither objective alone guarantees that they are factually correct.

### Reward models and a reference policy

A standard RLHF pipeline collects response comparisons, trains a reward model, and optimizes a policy using that reward. A KL penalty discourages the policy from moving too far from a reference policy. This helps balance reward improvement with retaining the reference behavior, and limits some ways of exploiting reward-model errors.

For an idealized KL-regularized objective, the optimal policy takes the form π*(y | x) ∝ πref(y | x) exp(r(x, y) / β). The normalization depends on the prompt. Rearranging gives a useful result: reward can be written as a policy-to-reference log ratio plus a constant for that prompt.

### Direct preference optimization

Compare two responses to the same prompt, and the constant cancels. DPO uses this relationship to learn directly from preference pairs. For the standard objective, we no longer need to fit a separate explicit reward model.

Let Δ be the chosen response's log ratio log(πθ / πref) minus the rejected response's log ratio. The pairwise loss is:

<div class="equation"><math display="block" aria-label="DPO loss equals negative log sigmoid beta delta"><mrow><msub><mi>ℒ</mi><mtext>DPO</mtext></msub><mo>=</mo><mo>−</mo><mi>log</mi><mi>σ</mi><mo>(</mo><mi>β</mi><mi>Δ</mi><mo>)</mo></mrow></math></div>

Standard offline DPO uses fixed preference pairs, so it doesn't need fresh rollouts at every policy update. This simplifies training, but the quality and coverage of the pairs still matter. β controls how preference fitting relates to the reference policy; it doesn't directly guarantee the KL we'll measure after training.

### What does a preference benchmark reward?

People may favor an answer because it's longer, better presented, more agreeable, or more confident. A preference score can improve without a matching gain in the capability we care about. Evaluation needs to separate a convincing answer from a correct one.

Further reading: Rafailov et al., [Direct Preference Optimization](https://arxiv.org/abs/2305.18290).
