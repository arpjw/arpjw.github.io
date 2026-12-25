---
id: "lecture-04"
order: 4
title: "4. Actor-critic methods"
date: "April 11, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/04_cs224r_actor_critic_2025.pdf"
pages: "6–35"
---

An actor chooses actions; a critic estimates their future consequences. The critic gives the actor a more informative learning signal than raw episode return, at the cost of introducing estimation error.

<!-- visual:actor -->

### Advantage measures a comparison

The advantage Aπ(s, a) = Qπ(s, a) − Vπ(s) asks how much better an action is than the policy's usual behavior in that state. A high return need not imply a positive advantage: in an easy state, an apparently successful action may still underperform the baseline.

A one-step temporal-difference residual supplies a practical estimate:

<div class="equation"><math display="block" aria-label="delta t equals r t plus gamma times one minus d t times V of next state minus V of current state"><mrow><msub><mi>δ</mi><mi>t</mi></msub><mo>=</mo><msub><mi>r</mi><mi>t</mi></msub><mo>+</mo><mi>γ</mi><mo>(</mo><mn>1</mn><mo>−</mo><msub><mi>d</mi><mi>t</mi></msub><mo>)</mo><mi>V</mi><mo>(</mo><msub><mi>s</mi><mrow><mi>t</mi><mo>+</mo><mn>1</mn></mrow></msub><mo>)</mo><mo>−</mo><mi>V</mi><mo>(</mo><msub><mi>s</mi><mi>t</mi></msub><mo>)</mo></mrow></math><div class="equation-label">dₜ indicates a true terminal transition. A time-limit truncation need not have the same bootstrap semantics.</div></div>

### Monte Carlo, TD, and intermediate choices

Monte Carlo regression uses a sampled return all the way to the end. It avoids a bootstrapped target but can have high variance. TD uses the next reward and a value prediction, reducing reliance on a long sampled future while inheriting error from the critic. An n-step target collects several real rewards before bootstrapping, providing an intermediate choice.

The value target is held fixed during each regression update. Otherwise the optimizer can change both sides of the Bellman regression in a way that differs from the intended semi-gradient method.

### Why replay changes the problem

An old transition remains a valid sample of environment dynamics, but its later actions came from an old policy. An on-policy return therefore cannot automatically evaluate the current actor. Off-policy actor-critic methods use a state-action critic and construct continuation targets using the current policy. This distinction is the bridge between simple actor-critic training and replay-based algorithms.
