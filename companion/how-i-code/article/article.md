# How I Code

TB06

The tools and models I use for coding, and what I measured.

![Three separate inference paths. Developer workspace to Codex subscription and GPT-6 Astra; OpenCode Build agent routes roles through Vercel AI Gateway to Savant, DeepSeek and Inkling; experimental T3 Flight Mode uses Ollama and local Qwen on the Mac. Brain is a separate persistent memory layer.](../figures/architecture.png)

Figure 1. Conceptual architecture. OpenCode controls delegation; Gateway supplies model access. T3 Flight Mode uses a separate local inference backend. Brain is shown alongside the workflows, not as a verified input to every request.

The difficult part of working across software, infrastructure, and forecasting research is keeping the work coherent as it moves between tools. A coding environment has to carry more than a prompt. It has to preserve the constraints, make changes inspectable, and leave enough evidence to continue.

That is the problem behind my current setup. I want fast feedback, room to work autonomously, and a way to keep moving when a particular service is unavailable. Those goals pull in different directions. A convenient subscription agent can be worth keeping even when another workflow is faster on a small task. A cheap model can become expensive if the surrounding process asks it to do unnecessary work.

Codex remains an important part of this environment. Alongside it, I have added OpenCode, several hosted models, persistent engineering memory, and an experimental local path. The aim is a small set of complementary tools. Autonomy here means being able to change the model behind a workflow and retain useful engineering context. It does not mean owning the commercial models, eliminating subscriptions, or making every part of the system local.

I wanted some evidence for those choices. So I compared six workflows on six small coding tasks. The results are useful, but narrower than a model leaderboard: every workflow solved every task, while their elapsed time and estimated cost differed substantially. The interesting question became how much machinery each solve needed.

## My setup

[OpenCode](https://opencode.ai/docs/) is the open-source agent harness in this setup. It provides the workspace-facing process around the model: reading files, proposing edits, using tools, and handing work to another agent when permitted. My hosted configuration uses its native Vercel provider. [Vercel AI Gateway](https://vercel.com/docs/ai-gateway) supplies access to the configured models; it is a metered cloud service, not the component that decides whether my Build agent should request a review.

The distinction matters because these are different layers of control. Changing a model pin is one decision. Changing the agent's instructions or permissions is another. Adding a second agent changes the work itself: what context must be sent, who owns the edit, and who checks the result. A single model name cannot describe all of that.

T3 Code provides another interface in the setup described here, including the experimental Flight Mode path. That local profile points at Ollama on the Mac. I keep it visually separate from the hosted OpenCode path because a shared workspace does not establish a shared backend. The architecture figure is a conceptual map, not evidence that every interface invokes every other component.

Brain belongs beside these paths as persistent engineering memory. In [the Brain article](/writing/building-persistent-memory-for-coding-agents), I described a local runtime for preserving decisions, rejected approaches, constraints, and unfinished work across sessions. Its documented interfaces make context reusable, but registering an integration and actually using memory are separate facts. I have not established Brain use in these benchmark trials, and the diagram does not imply that every model request receives it.

This is a hybrid environment. The harness can be open source while inference remains hosted and paid. A local endpoint can be available without the whole workflow being verified offline. Keeping those boundaries explicit makes the setup easier to reason about and the measurements easier to interpret.

## Model roles

The configured Build agent uses Savant 1.5 as the generalist. A `fast-engineer` role uses DeepSeek v4.1 Flash 1214 Ultrafast, and a `deep-reviewer` role uses Inkling 2 Small. These names describe intended responsibilities. They are not evidence that the reviewer catches more bugs or that the three models form an optimal routing policy.

There is a practical appeal to separating implementation and review: the second pass can examine a completed change against a contract. But a role label supplies neither independence nor judgment by itself. A reviewer still needs the relevant constraints, a useful artifact to inspect, and a clear stopping condition. I would want harder tasks and independent review outcomes before claiming that this division improves quality.

For now, Savant 1.5 is a cost-conscious default on the measured suite, DeepSeek v4.1 Flash 1214 Ultrafast is the fast implementation option, and Inkling 2 Small's review role remains a design choice to evaluate. The useful flexibility is having those options inside a stable workflow. It does not require invoking all three on every request.

## The workflow benchmark

A direct chat API test leaves out much of what a coding agent does. An earlier exploratory track used a constrained JSON full-file-edit protocol with a 3,072-token completion ceiling and public-test feedback. It produced failures under that budget. The native workflows below also differ in tool access, edit protocol, and budgets, so the change in outcomes cannot be attributed to tools alone.

The primary experiment ran on December 25, 2026 Pacific time; its records use December 26 UTC. It contains six original, sanitized, project-inspired tasks, not private repository bugs or SWE-bench problems. They cover weighted forecasting scores, scoped memory retrieval, deterministic dataset shards, Unicode heading IDs, TTL/LRU caching, and idempotent usage events. Each is deliberately small enough to grade against an explicit contract.

Small does not mean the public happy path is sufficient. The scoring task checks invalid and nonfinite inputs, zero weights, and generators. Memory retrieval checks tombstones and deterministic ties without mutating records. Heading IDs must avoid collisions with literal suffixes. Caching has to expire entries before eviction and preserve falsey values. Usage reconciliation makes the first occurrence of an event authoritative, including failed events.

Each candidate started from a fresh broken implementation, a task statement, and public tests. A controller copied only permitted source into a grading directory, restored pristine public tests, and ran independent hidden edge cases. A solve required both suites to pass. All six broken baselines failed and all six reference implementations passed validation. This was best-effort macOS isolation, not a hardened adversarial VM.

The matrix is six tasks × six configurations × one observation per pair: 30 native OpenCode runs and six Codex subscription runs. The two-task pilot supplied the first two observations for each configuration; the full runner filled the remaining four. There were no repeated attempts selected for success within this matrix, although agents could repair their code and test again during a run. OpenCode jobs ran serially in seeded order; Codex pilots and later runs were separate batches, not fully interleaved randomization.

![Each dot is one of six task timings and each vertical mark is the mean. All workflows passed six out of six tasks. DeepSeek: 5.13 seconds mean; Inkling: 15.77 seconds mean; OpenCode default: 27.64 seconds mean; Savant: 34.55 seconds mean; Codex: 34.66 seconds mean; Explicit delegation: 73.69 seconds mean.](../figures/latency.png)

Figure 2. All 36 individual wall-clock measurements; a vertical mark denotes the mean. All runs passed public and hidden tests. Time includes startup, model/tool work and grading. Horizontal positions are exact; vertical offsets separate nearby observations.

| Task | DeepSeek v4.1 Flash 1214 Ultrafast | Inkling 2 Small | Savant 1.5 (default) | Savant 1.5 (solo) | GPT-6 Astra (Codex) | Forced delegation |
|---|---|---|---|---|---|---|
| 01-brier | 5.478 | 17.471 | 33.496 | 30.104 | 44.457 | 75.484 |
| 02-memory | 5.651 | 9.207 | 19.851 | 62.041 | 30.392 | 69.419 |
| 03-shards | 4.713 | 17.640 | 18.020 | 17.502 | 37.710 | 65.488 |
| 04-toc | 3.997 | 19.761 | 18.211 | 34.392 | 29.159 | 101.811 |
| 05-cache | 4.224 | 10.163 | 16.621 | 26.609 | 37.133 | 56.823 |
| 06-events | 6.711 | 20.351 | 59.641 | 36.630 | 29.101 | 73.116 |

All 36 runs passed both suites, with no infrastructure errors in this primary matrix. That is six workflows solving the same six tasks, not 36 distinct coding problems. It creates a correctness ceiling: these results cannot rank deep reasoning, establish equivalent ability, or predict success on a large, unfamiliar repository.

Elapsed time starts immediately before CLI launch and ends after controller grading. It includes startup, model and tool work, edits, and any public tests the agent chose to run. It excludes workspace preparation and later session-tree reconciliation. These are end-to-end benchmark timings, not time to first token or generation throughput.

DeepSeek v4.1 Flash 1214 Ultrafast was faster on every paired task, with a mean of 5.13 seconds, compared with 34.66 seconds for GPT-6 Astra in Codex. The ratio of those means is 6.76. Inkling 2 Small averaged 15.77 seconds, and the OpenCode default averaged 27.64 seconds. Those are descriptive observations on this fixed suite, not statistically established rankings. Six chosen tasks with one observation each do not justify confidence intervals over coding work in general.

| Workflow | Pass | Mean s | Median s | Min–max s | Est. total USD | Est. USD/task |
|---|---|---|---|---|---|---|
| DeepSeek v4.1 Flash 1214 Ultrafast | 6/6 | 5.13 | 5.10 | 4.00–6.71 | $0.047082 | $0.007847 |
| Inkling 2 Small | 6/6 | 15.77 | 17.56 | 9.21–20.35 | $0.047617 | $0.007936 |
| Savant 1.5 (default) | 6/6 | 27.64 | 19.03 | 16.62–59.64 | $0.011488 | $0.001915 |
| Savant 1.5 (solo) | 6/6 | 34.55 | 32.25 | 17.50–62.04 | $0.013226 | $0.002204 |
| GPT-6 Astra (Codex) | 6/6 | 34.66 | 33.76 | 29.10–44.46 | N/A | N/A |
| Forced delegation | 6/6 | 73.69 | 71.27 | 56.82–101.81 | $0.113829 | $0.018972 |

USD estimates include children. N/A means unavailable, not free. Scroll the table horizontally on small screens.

The tool boundaries also differ. OpenCode had read/write/edit tools, restricted shell commands for public tests and git inspection, disabled external MCP servers, and denied web and outside-directory access. Codex used `gpt-6-astra` at medium effort in an ephemeral workspace-write session, with web, subagents, memory reads, and user configuration disabled. This is a constrained subscription baseline, not my unconstrained daily Codex environment.

## Cost estimates

The OpenCode default had the lowest observed mean cost estimate: $0.001915 per task, or 0.191 cents. DeepSeek v4.1 Flash 1214 Ultrafast's estimate was 4.10 times that amount. The default took 5.39 times as long on average. That is a useful local trade-off between waiting and metered inference, even when both amounts are small.

![Five OpenCode cost-latency observations. DeepSeek: 5.13 seconds, 0.785 cents per task; Inkling: 15.77 seconds, 0.794 cents per task; OpenCode default: 27.64 seconds, 0.191 cents per task; Savant: 34.55 seconds, 0.220 cents per task; Explicit delegation: 73.69 seconds, 1.897 cents per task. All passed six tasks. Codex cost unavailable.](../figures/cost.png)

Figure 3. Mean latency and estimated cost per task. Lower-left is preferable. Session-tree estimates include parent and child sessions, not reconciled Gateway invoices. Each configuration passed six tasks; Codex is omitted because its marginal cost is unknown.

These costs need a precise name. They are OpenCode-reported session-tree estimates, not verified Gateway invoices. The accounting includes each parent and all its descendant sessions. All 30 OpenCode trees were complete by that internal accounting, for a total of $0.23324175. Codex's marginal subscription cost is unavailable; it is neither zero nor directly comparable to a per-request estimate.

This accounting choice changes the interpretation of delegation. A parent session's visible step totals can miss work performed by children. Looking only at that stream makes a multi-agent workflow appear cheaper than the complete tree reports. The relevant cost boundary is the work requested to finish the task, including delegated implementation and review.

Savant 1.5 solo and the default use the same primary model, yet their timings and estimates differ. The default never delegated in this suite, so routing cannot explain that difference. With one observation per pair, ordinary run variation or other configuration differences remain plausible. I would not build a clever router around that gap.

## Delegation

The default was allowed to delegate and chose not to. To test a different path, I explicitly required Savant 1.5 to hand implementation to the DeepSeek v4.1 Flash 1214 Ultrafast `fast-engineer`, then obtain an Inkling 2 Small `deep-reviewer` review, integrate valid findings, and run the tests. This changed the task prompt. It was a forced-delegation intervention, not an observation of spontaneous orchestration.

![Default Savant completed the task alone. Explicit delegation used DeepSeek implementation and Inkling review before parent integration and grading. Both passed six out of six. Mean times 27.64 and 73.69 seconds. Estimated costs 0.191 and 1.897 cents per task.](../figures/delegation.png)

Figure 4. The forced path creates two successful child sessions per task (12 in total), while the default creates none. The paths are schematic, not timing traces; bars encode the measured means. Cost includes all descendants. Both configurations passed 6/6.

Every forced run produced two successful child sessions: six parents and twelve children overall. Its mean time was 73.69 seconds and its mean estimate was $0.018972 per task. Relative to default, that is 2.67 times the elapsed time and 9.91 times the estimated cost, without an observed solve-rate gain. Both paths passed six of six.

There is nothing mysterious about paying for a handoff. The parent must formulate work, the child must reconstruct enough context, and the parent must incorporate the result. Sequential review also sits on the critical path. These steps can be valuable, but a bounded function repair may not have enough independent work or unresolved risk to repay them.

I read this as a reason to make delegation deliberate. A broad repository audit, separate implementation surfaces, or an independently testable review question could justify another agent. This suite does not test those cases. It shows that requiring a team on small tasks adds measurable overhead; it does not show that teams cannot help difficult work.

## Flight Mode

I also keep an experimental Flight Mode for work without connectivity. The separate local profile points at Ollama and Qwen3 4B Instruct 2507 (Q4_K_M). [Ollama's API compatibility](https://ollama.com/blog/openai-compatibility) supplies one interface boundary, but endpoint compatibility is only one requirement for a useful coding workflow.

Early coding checks revealed limitations with the small local models on my current laptop, including failures and timeouts. I have not completed a comparable six-task workflow evaluation of the offline path, so I exclude it from this cloud comparison. This is an experimental fallback, not a claim of dependable autonomous coding or verified air-gapped operation. Gateway inference still needs the hosted service.

## What I would change next

The next experiment should make the task distribution harder before making the routing more elaborate. I would use held-out repository changes with independently written regression tests, preserve failed and timed-out attempts, and repeat each workflow enough times to see how stable the observed latency and cost differences are. Longer tasks also need an accounting boundary that follows every model call and descendant session.

Adaptive routing is a proposal, not an implemented result here. One useful policy might begin with a single agent and escalate when a concrete check fails or the work separates into independent parts. To evaluate it, I would compare the whole policy against a simple baseline, including escalation cost and failures. Choosing an agent after seeing which one succeeded would answer a different question.

I also want a better local inference path, evaluated on its own terms on the actual machine. Its appeal is resilience, but that appeal does not remove the need to test tool use and recovery. The goal is a reliable engineering environment that remains usable as tools change. The model is one component; the workflow is the unit I can inspect, measure, and improve.

## Methods and reproducibility

The [local companion package](/writing/how-i-code-data/companion.zip) contains all 36 sanitized primary rows, original fixtures, controller and runner, tests, role-model excerpts, source hashes, and a credential-free statistics generator. It also includes the article and figure sources. The original logs remain private and unchanged. Direct API and exploratory offline tracks are excluded from these charts; they are not silently converted into successes.

### Exact model pins and replication boundaries

**DeepSeek v4.1 Flash 1214 Ultrafast**: vercel/deepseek/deepseek-v4.1-flash-1214-ultrafast

**Inkling 2 Small**: vercel/thinkingmachines/inkling-2-small

**Savant 1.5 (solo)**: vercel/subquadratic/subq-savant-1.5

**GPT-6 Astra (Codex)**: gpt-6-astra

**Default and explicit delegation**: Savant 1.5 Build. Delegation adds the pinned DeepSeek v4.1 Flash 1214 Ultrafast implementation and Inkling 2 Small review roles sequentially; model identifiers are observed configuration labels, not independently verified weight versions or licensing claims.

**Recorded runtime**: arm64 macOS 27.0 · Python 3.13.9 · Node v22.23.1. Historical agent binaries were not pinned. Exact RAM is omitted. Later version observations cannot establish the versions used during the trials.

**Suite fingerprint**: 32791c528d128d6e84818f2952f60ce652e9f15cf293b5ca6766dcb7c4bf8031

**Replication limit**: Private global instructions and personal role prompts are not distributed. The original runner remains intact, but the sanitized excerpts cannot recreate every prompt condition. Model availability and nondeterministic execution may change results.

[Primary CSV](/writing/how-i-code-data/results.csv) · [Figure data](/writing/how-i-code-data/figure-data.json) · [Companion ZIP](/writing/how-i-code-data/companion.zip)
