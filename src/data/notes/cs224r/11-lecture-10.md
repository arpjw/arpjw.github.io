---
id: "lecture-10"
order: 11
title: "10. RL for reasoning"
date: "May 2, 2025"
lecturer: "Aviral Kumar"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/10_cs224r-rl_for_reasoning_lecture.pdf"
pages: "7–29, 30–41"
---

A reasoning model can be viewed as a policy acting on its current problem and partial solution. An action extends that solution; a verifier supplies feedback about the result. The central difficulty is assigning credit to intermediate steps when reliable feedback arrives only at the end.

### A correct ending can hide a bad step

Training only on successful sampled solutions is attractive because final answers may be easy to check. But a successful trajectory can contain irrelevant, lucky, or misleading intermediate work. Positive-only filtering does not identify which steps caused success, and can reinforce patterns tied to the training prompts.

Outcome supervision answers whether the attempt succeeded. Process supervision tries to say something about the steps that produced it. The latter is useful only when its scores track progress rather than merely recognizing familiar-looking text.

### Progress depends on a continuation policy

The lecture develops process advantage estimates from rollouts: compare the chance of eventual success before and after a step, using a particular prover or continuation policy. A step is valuable when it improves the continuation's prospects, not simply because it resembles a reference explanation.

This makes the evaluator's capability central. A weak continuation policy may fail to benefit from a sound intermediate result; an unusual but useful step may look bad to an evaluator that cannot finish from it. Rollout-based estimates also have sampling noise and can be expensive.

### Learning how to spend computation

Longer reasoning permits checking, revision, and backtracking. Those actions must earn their computational cost through improved outcomes. A useful evaluation separates the quality of one sampled solution from gains due to generating many candidates and selecting among them.

The practical question is whether a training signal produces better problem solving on new problems at a comparable inference budget. More tokens or a higher process score alone do not settle that question.

Further reading: [Scaling Automated Process Verifiers for LLM Reasoning](https://arxiv.org/abs/2410.08146), the work discussed in the lecture under “Rewarding Progress.”
