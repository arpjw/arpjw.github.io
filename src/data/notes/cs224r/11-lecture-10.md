---
id: "lecture-10"
order: 11
title: "10. RL for reasoning"
date: "May 2, 2025"
lecturer: "Aviral Kumar"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/10_cs224r-rl_for_reasoning_lecture.pdf"
pages: "7–29, 30–41"
---

We can think of a reasoning model as a policy that acts on a problem and its partial solution. Each action adds to the solution, and a verifier provides feedback on the result. The hard part is figuring out which steps helped when reliable feedback only arrives at the end.

### A correct ending can hide a bad step

Keeping only successful sampled solutions is appealing when final answers are easy to check. But a correct answer can follow irrelevant steps, lucky guesses, or misleading reasoning. Filtering for success alone doesn't tell us which steps mattered, and it can reinforce patterns specific to the training prompts.

Outcome supervision tells us whether the attempt worked. Process supervision gives feedback on the steps along the way. That feedback is useful when it measures progress toward a solution, rather than just rewarding familiar-looking explanations.

### Progress depends on a continuation policy

The lecture estimates process advantages using rollouts from a particular prover or continuation policy. We compare the chance of eventual success before and after a step. A useful step improves what the continuation policy can do from there, even if it doesn't resemble a reference explanation.

This makes the evaluator's ability important. A weak continuation policy may be unable to use a sound intermediate result. It may also judge an unusual but useful step poorly because it can't finish the solution. Rollout estimates have sampling noise, and collecting enough of them can be expensive.

### Learning how to spend computation

Longer reasoning gives the model room to check, revise, and backtrack. Those extra actions are useful when they improve outcomes enough to justify their cost. Evaluation should separate the quality of one sampled solution from improvements due to generating many candidates and choosing among them.

The practical test is whether the training signal improves performance on new problems at a comparable inference budget. More tokens or a higher process score alone doesn't answer that question.

Further reading: [Scaling Automated Process Verifiers for LLM Reasoning](https://arxiv.org/abs/2410.08146), the work discussed in the lecture under “Rewarding Progress.”
