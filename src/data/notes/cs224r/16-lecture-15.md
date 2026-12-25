---
id: "lecture-15"
order: 16
title: "15. Hierarchical RL"
date: "May 21, 2025"
lecturer: "Chelsea Finn"
pdf: "https://cs224r.stanford.edu/spring_2025/slides/15_cs224r_hierarchy_2025.pdf"
pages: "5–21, 27–43"
---

A hierarchical policy makes decisions at two levels. The high-level policy chooses a goal or skill. The low-level policy turns that choice into a sequence of actions in the environment.

### Choosing an abstraction

We can express a high-level goal as a target state, an image, or a language instruction. Each offers a different mix of precision, flexibility, and ease of execution. A small set of skills makes planning simpler, but may leave out a behavior the task eventually needs.

Timing matters too. The low-level controller needs enough time to make progress on a goal. Changing goals too often interrupts that progress, while waiting forever on an unreachable goal can leave the agent stuck. Fixed switching periods and learned termination rules handle this tradeoff differently.

<!-- visual:hierarchy -->

### Training the levels together or separately

Training the controllers separately makes it easier to reuse existing skills and demonstrations. Training them jointly lets them adapt to one another. The difficulty is that, as one level changes, it also changes the learning problem for the other.

This creates a particular problem for replay. After the low-level policy changes, the same high-level command may lead to a different state. Old high-level experience is then outdated in more than just its action probabilities. Methods such as HIRO use high-level action relabeling or correction to address this mismatch.

### Goals as interfaces

Language gives us a familiar way to compose goals; image goals specify a desired visual outcome directly. The lecture connects both language feedback and generated visual subgoals to learned controllers. In either case, the goal needs to describe something the low-level system can actually achieve.

A useful hierarchy should help the agent complete longer tasks, reuse skills, and recover from failed subgoals. Evaluation needs to check those behaviors, including whether the controller can reliably carry out its intermediate plans.
