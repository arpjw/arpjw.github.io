---
id: "lecture-04"
order: 4
title: "4. Actor-critic methods"
date: "April 11, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/04_cs224r_actor_critic_2025.pdf"
pages: "6–35"
---

The actor chooses an action, and the critic estimates how things are likely to turn out. That estimate gives the actor more guidance than an episode's raw return alone. The tradeoff is that the actor now relies on a critic that can be wrong.

<!-- visual:actor -->

### Advantage measures a comparison

The advantage Aπ(s, a) = Qπ(s, a) − Vπ(s) compares an action with the policy's usual behavior in that state. Even a high-return action can have a negative advantage if the policy would normally do better there. The comparison matters, not just the size of the return.

A one-step temporal-difference residual gives us a practical estimate:

<div class="equation"><math display="block" aria-label="delta t equals r t plus gamma times one minus d t times V of next state minus V of current state"><mrow><msub><mi>δ</mi><mi>t</mi></msub><mo>=</mo><msub><mi>r</mi><mi>t</mi></msub><mo>+</mo><mi>γ</mi><mo>(</mo><mn>1</mn><mo>−</mo><msub><mi>d</mi><mi>t</mi></msub><mo>)</mo><mi>V</mi><mo>(</mo><msub><mi>s</mi><mrow><mi>t</mi><mo>+</mo><mn>1</mn></mrow></msub><mo>)</mo><mo>−</mo><mi>V</mi><mo>(</mo><msub><mi>s</mi><mi>t</mi></msub><mo>)</mo></mrow></math><div class="equation-label">dₜ indicates a true terminal transition. A time-limit truncation need not have the same bootstrap semantics.</div></div>

### Monte Carlo, TD, and intermediate choices

Monte Carlo regression waits for the sampled return through the end of the episode. It avoids bootstrapping, but the target can vary a lot between rollouts. TD uses the next reward and a value prediction instead. This relies less on a long sampled future, but it also carries forward the critic's errors. An n-step target sits between the two: collect several real rewards, then bootstrap.

Hold the value target fixed during each regression update. Otherwise, the optimizer can change both sides of the Bellman regression. That would no longer be the intended semi-gradient method.

### Why replay changes the problem

A stored transition still tells us how the environment responded to an action. But the actions later in that rollout came from an older policy, so its return doesn't automatically evaluate the current actor. Off-policy actor-critic methods handle this with a state-action critic and continuation targets based on the current policy. This is what makes replay-based learning different from simply repeating an on-policy update.
