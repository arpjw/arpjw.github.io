---
id: "lecture-09"
order: 10
title: "9. Preference optimization for LLMs"
date: "April 30, 2025"
lecturer: "Archit Sharma"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/09_cs224r-2025-rlhf.pdf"
pages: "23–40, 48–57"
---

Instruction tuning teaches a language model to produce plausible responses to requests. Preference optimization adds a comparison signal about which responses people favor. Neither objective, on its own, is a guarantee of factual accuracy.

### Reward models and a reference policy

A standard RLHF pipeline collects response comparisons, fits a reward model, and optimizes a policy against that model. A KL penalty discourages excessive movement from a reference policy. This balances improvement according to the reward with preservation of the reference model's behavior, while limiting some opportunities to exploit reward-model errors.

For an idealized KL-regularized objective, the optimal conditional policy has the form π*(y | x) ∝ πref(y | x) exp(r(x, y) / β). The normalization depends on the prompt. Rearranging expresses reward in terms of a policy-to-reference log ratio plus a prompt-dependent constant.

### Direct preference optimization

When comparing two responses to the same prompt, that constant cancels. DPO uses this relationship to train the policy directly from preference pairs, without fitting a separate explicit reward model for the standard objective.

Let Δ be the chosen response's log ratio log(πθ / πref) minus the rejected response's log ratio. The pairwise loss is:

<div class="equation"><math display="block" aria-label="DPO loss equals negative log sigmoid beta delta"><mrow><msub><mi>ℒ</mi><mtext>DPO</mtext></msub><mo>=</mo><mo>−</mo><mi>log</mi><mi>σ</mi><mo>(</mo><mi>β</mi><mi>Δ</mi><mo>)</mo></mrow></math></div>

Standard offline DPO trains on fixed pairs rather than generating fresh rollouts during each policy update. This simplifies the pipeline, but preserves dependence on the coverage and quality of those pairs. β affects the relationship between preference fitting and the reference policy; it is not a simple guarantee about the eventual measured KL.

### What does a preference benchmark reward?

Length, presentation, agreement, and confident style can influence judgments. A model can improve its preference score while leaving important capabilities unchanged. Evaluate the behavior actually desired, using checks that can distinguish persuasive presentation from a correct answer.

Further reading: Rafailov et al., [Direct Preference Optimization](https://arxiv.org/abs/2305.18290).
