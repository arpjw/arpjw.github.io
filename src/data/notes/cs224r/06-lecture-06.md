---
id: "lecture-06"
order: 6
title: "6. Q-learning"
date: "April 18, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/06_cs224r_qlearning_2025.pdf"
pages: "7–25"
---

Q-learning builds policy improvement into the value target. It looks at the largest predicted value in the next state and bootstraps from that. Once we have Q, choosing the action with the highest value gives us a greedy policy.

### The Bellman target

For a nonterminal transition, the basic target is r + γ maxₐ′ Q(s′, a′). With discrete actions, a network can output one value per action, so finding the maximum is cheap. With continuous actions, finding that maximum becomes an optimization problem of its own.

Deep Q-learning adds replay and a slowly updated target network. Replay lets us reuse experience and makes training samples less dependent on neighboring timesteps. The target network keeps the regression target from moving as quickly as the network we're training.

<!-- visual:bellman -->

### Exploration is still necessary

A greedy policy can overlook good actions if their initial values are too low. ε-greedy exploration handles this by choosing a random action some of the time. A Boltzmann policy samples from a softmax of Q-values, with temperature controlling how concentrated the distribution is. We use the softmax because raw Q-values can be negative and aren't probabilities.

### Why two networks help twice

Taking the maximum of noisy estimates tends to favor actions whose values were overestimated. Double DQN separates the two decisions: the online network selects the next action, and the target network evaluates it.

<div class="equation"><math display="block" aria-label="Double DQN target equals reward plus gamma times one minus terminal flag times target Q at next state and online argmax action"><mrow><mi>y</mi><mo>=</mo><mi>r</mi><mo>+</mo><mi>γ</mi><mo>(</mo><mn>1</mn><mo>−</mo><mi>d</mi><mo>)</mo><msub><mi>Q</mi><mtext>target</mtext></msub><mo>(</mo><mi>s′</mi><mo>,</mo><munder><mtext>arg max</mtext><mi>a′</mi></munder><msub><mi>Q</mi><mtext>online</mtext></msub><mo>(</mo><mi>s′</mi><mo>,</mo><mi>a′</mi><mo>)</mo><mo>)</mo></mrow></math></div>

Tabular convergence results depend on conditions such as enough coverage and suitable learning rates. Those guarantees don't automatically carry over to nonlinear function approximation. Multi-step targets need care too, because the intermediate actions may come from a behavior policy that differs from the greedy policy we're evaluating.
