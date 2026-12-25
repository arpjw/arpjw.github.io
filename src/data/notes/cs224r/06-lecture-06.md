---
id: "lecture-06"
order: 6
title: "6. Q-learning"
date: "April 18, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/06_cs224r_qlearning_2025.pdf"
pages: "7–25"
---

Q-learning folds policy improvement into the value target. Instead of evaluating the action a particular policy would choose next, it bootstraps from the largest predicted next-state value. A greedy policy can then be extracted from Q.

### The Bellman target

For a nonterminal transition, the basic target is r + γ maxₐ′ Q(s′, a′). In a discrete action space, a network can emit one value per action, making this maximum inexpensive. In continuous spaces, finding the maximizing action becomes an optimization problem of its own.

Deep Q-learning combines this target with replay and a slowly updated target network. Replay reduces the serial dependence of training samples and reuses experience. The target network slows the movement of regression targets while the online network changes.

<!-- visual:bellman -->

### Exploration is still necessary

Greedy behavior can miss good actions whose values are initially underestimated. ε-greedy exploration chooses a random action some of the time. A Boltzmann policy instead samples from a softmax of Q-values, with a temperature controlling concentration. Sampling is not proportional to raw Q-values, which can be negative and do not define probabilities.

### Why two networks help twice

A maximum over noisy value estimates tends to select overestimated actions. Double DQN separates action selection from evaluation: the online network picks the next action, and the target network evaluates it.

<div class="equation"><math display="block" aria-label="Double DQN target equals reward plus gamma times one minus terminal flag times target Q at next state and online argmax action"><mrow><mi>y</mi><mo>=</mo><mi>r</mi><mo>+</mo><mi>γ</mi><mo>(</mo><mn>1</mn><mo>−</mo><mi>d</mi><mo>)</mo><msub><mi>Q</mi><mtext>target</mtext></msub><mo>(</mo><mi>s′</mi><mo>,</mo><munder><mtext>arg max</mtext><mi>a′</mi></munder><msub><mi>Q</mi><mtext>online</mtext></msub><mo>(</mo><mi>s′</mi><mo>,</mo><mi>a′</mi><mo>)</mo><mo>)</mo></mrow></math></div>

Tabular convergence results require assumptions such as sufficient coverage and appropriate learning rates. They do not automatically extend to nonlinear function approximation. Multi-step targets also need care: intermediate actions may have been taken by a behavior policy different from the greedy policy being evaluated.
