# How I Code: reproducibility companion

Snapshot: December 26, 2026. Experiment: December 25, 2026 Pacific time
(December 26 UTC). Primary scope is exactly
36 cloud/subscription workflow observations: six tasks × six configurations ×
one observation per pair. There are 30 OpenCode trials and six Codex trials.
All passed both pristine public and independent hidden tests. These are original,
sanitized project-inspired fixtures, not production bugs or SWE-bench.

## Recompute without an account

Python 3.11+ and Node 20+ are prerequisites for fixture checks. Analysis uses only
Python's standard library. From this folder:

```sh
python3 recompute.py
python3 bench.py selftest
python3 -m unittest discover -s tests -v
```

Expected: 36 validated rows; all six baselines fail and references pass; the
runner tests pass; estimated OpenCode total is $0.23324175. `recompute.py` writes
`figure-data.json`, the single input for the article's charts, table and numerical
comparisons. `results.csv` is the sanitized primary derivative. Blank costs and
child counts are unavailable, never zero. Costs are complete session-tree
estimates including descendants, not reconciled Gateway invoices. Decimal costs
were normalized to 12 decimal places to remove JSON floating-point noise.

Original suite SHA-256:
`32791c528d128d6e84818f2952f60ce652e9f15cf293b5ca6766dcb7c4bf8031`.

`source-hashes.json` pins exact harness, runner, test and fixture bytes. Fixture
contents have not changed. The fingerprint includes each relative filename, a
NUL byte, then its contents, sorted by path, excluding Python caches. Reference
graders ship for replication; never expose this directory to an evaluated agent.
Only the runner-created candidate directory belongs in the agent workspace.

## What was measured

The five OpenCode configurations are Savant solo, DeepSeek solo, Inkling solo,
Savant default with delegation allowed, and explicitly sequential delegation
from Savant to DeepSeek implementation, then Inkling review. Solo workflows deny
subagents. Default produced zero children; explicit delegation produced two per
task, all twelve successful. Model pins and intended roles are in
`roles.example.json`; this is an excerpt, not a complete working configuration.
Private global instructions and role prompts are intentionally not exported.
Their absence limits exact reconstruction of prompt conditions.

Codex used the ChatGPT subscription CLI, gpt-6-astra, medium effort, ephemeral,
workspace-write, no web, no subagents, no read memories, ignoring user config.
Its marginal monetary cost is unknown. Harness affordances differ between
Codex and OpenCode. There is no fair model-only causal comparison here.

Time begins immediately before CLI launch and ends after controller grading:
startup, tools, model calls, edits and any agent-run tests are included.
Candidate preparation and later tree reconciliation are excluded. Seeded serial
OpenCode scheduling uses Random(20261225); the two-task pilot supplies the first
two observations and the full command filled four remaining tasks. Codex ran in
separate batches. There are no stochastic repetitions or confidence intervals.

Trial metadata records arm64 macOS 27.0, Python 3.13.9 and Node v22.23.1.
Historical agent binaries were not pinned. Codex 0.180.0 was observed later in the
handoff, not established at trial time. RAM is omitted. Current service/model
availability, exact licenses and historical backend versions are not established
by model identifiers. No model-weight licensing claim is made.

## Live workflow replication (documented, not run for this article)

Requires macOS sandbox-exec, compatible OpenCode and Codex CLIs, an existing
native Vercel connection in OpenCode, matching roles, and authorization for both
metered spend and subscription use. Do not put credentials into this package or
shell history. The native OpenCode path does not require manual key export when
already connected. Commands below are instructions, not evidence of new runs.

```sh
python3 opencode_bench.py --suite pilot --dry-run
# Only after approving inference spend and checking the current CLI/config:
caffeinate -i python3 -u opencode_bench.py --suite pilot --paid
caffeinate -i python3 -u opencode_bench.py --suite full --paid --include-codex
python3 opencode_bench.py --report
```

The full command fills missing completed pairs; it is not a fresh repetition
command. Retain failed and timed-out records, label subsequent attempts, and
report every attempted run rather than selecting successes. The runner stops
its OpenCode batch on infrastructure failure. Advisory ceilings do not guarantee
a hard provider spend cap. Public tests/config edits, external directories and
web access are denied; external MCP servers are disabled. The grader restores
canonical tests and copies permitted source. macOS isolation is best effort,
not a hardened adversarial VM. Do not weaken permissions for portability.

The report command reconciles only locally available historical session
metadata. This snapshot intentionally contains no session database or raw logs;
use `recompute.py` to inspect the shipped historical data on another machine.
The original harness also contains separate direct-API and local adapters.
Those protocols are not the default replication path and are not part of these
36 rows. Direct-API completion limits, edit protocol and tool access differed;
o higher-budget ablation was completed. Exploratory offline failures/timeouts
remain in the private originals and are excluded from this cloud matrix, not
represented as a comparable offline evaluation.

## Figures, provenance and limitations

`figures/` contains the supplied Astro figure components, scoped CSS, eight
responsive SVGs in `figures/editorial/`, and four reviewed desktop PNG exports.
`article/` contains the Markdown article and article source. These source snapshots
retain the parent site's import paths and are not a standalone site. Place figure
components under `src/components/how-i-code/` and the page in `src/pages/writing/how-i-code.astro`.
The figures are static, with separate desktop and mobile compositions. The full
paired timing table remains available without JavaScript. No playback controls
or chart selection UI are used. `illustration-hashes.json` pins the current figure
sources, exports and utilities; `source-hashes.json` continues to pin the unchanged
original benchmark suite.

Regenerate and verify from this companion directory without inference:

```sh
python3 generate-how-i-code-illustrations.py figure-data.json --out figures/editorial
python3 verify-how-i-code-illustrations.py figure-data.json --assets figures/editorial
```

The verifier checks all 36 timing coordinates and five cost coordinates in both
variants. In the parent site, `npm run build` includes the article and downloads;
`npm run build:preview` also includes unrelated local previews. `evidence-manifest.json` maps measurements to
records and distinguishes the conceptual architecture from measured behavior.

Six small tasks and universal passes create a correctness ceiling. Results do
not establish general coding quality, review superiority, repeatability,
performance on large repositories, or tools as the cause of improvement. No
inference throughput was measured. Cost estimates may differ from billing.

The original task/harness package provides no license file. No new redistribution
license is invented here: author review of licensing is required before public
release. OpenCode is described as an open-source harness based on its official
documentation, not as a license statement about the hosted models or Gateway.
No raw agent logs, session IDs, authentication state, personal prompts, private
source, or user home paths are included. Originals are retained unchanged.
