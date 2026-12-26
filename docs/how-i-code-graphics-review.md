# Graphics revision: How I Code

Revised in response to Arya's feedback that the initial graphics were difficult
to read, visually dull and insufficiently colorful. Reference inspected live:
https://www.jeremiahvuong.com/notes/cs-221m . The reference's useful principles
were consistent color encoding, direct numeric labels, compact comparisons and
small controls that answer a specific question. No reference artwork, data,
prose or implementation was copied.

## Changes

- **Architecture:** three connected horizontal lanes, separate hosted/local
  paths, colored role branches and a distinct Brain context layer. Mobile keeps
  each interface beside its backend instead of turning every node into a long
  standalone section. No invented Brain or T3-to-cloud integration.
- **Latency:** compact aligned rows, stable workflow colors, visible task marks,
  min/max spans and mean markers. Six paired-task selections highlight the same
  task in every row and show its exact rounded time. All-task view restores the
  means. No x-position, original timing or scale changes.
- **Cost:** consistent colors, larger markers, direct labels with both cost and
  latency, and a ranked estimate view. The alternative bars use one zero-based
  0–2 cent scale. Codex is omitted in both views because its cost is unknown.
- **Delegation:** connected, numbered role sequences replace two text lists.
  Measured outcomes sit separately from the sequence, so node spacing does not
  imply measured duration. Mobile uses connected vertical sequences.

Shared article typography, navigation and prose remain intact. The figures have
more space on desktop (736px), following the existing wider research figures,
and retain responsive native HTML/SVG. This supersedes the earlier choice to
match the existing articles' restrained figure surfaces literally. The writing
and validated figure-data JSON remain byte-identical to the pre-revision copies.

## Validation and deliverables

- Astro check and preview/release builds.
- Six viewport/theme cases: 1440, 768, 375, 320px, plus dark system preference at
  1440 and 320. The existing technical theme remains light.
- All six task selections checked against all six workflow records; switching
  back restores means. Both cost views checked, including bar proportions.
- Native controls have labels, visible focus, and pressed states. Without JS,
  the complete all-task chart and cost scatter still render, controls hide, and
  the accessible full data table remains usable.
- SVG text bounds, page overflow, plotted values, sequence-node alignment,
  local links, downloads and browser console checked.
- Workflow label colors meet 4.5:1 contrast against the chart background;
  identity also appears as text, never color alone.
- Before/after screenshots are in `review/how-i-code/`; reference screenshots
  are in its `reference/` subfolder and old graphics in `before-redesign/`.
- Updated Markdown draft, native components, palette, figure PNGs and ZIP remain
  local for review. No publication, commit or inference run.

## Header and naming refinement

At Arya’s request, removed the uppercase figure kickers and promotional
headlines. Figures now use small, plain labels: Coding setup, Task timings,
Cost and latency, and Delegation. Simplified the deck and section headings.
Visible model labels now use Savant 1.5, DeepSeek v4.1 Flash 1214 Ultrafast,
Inkling 2 Small and GPT-6 Astra (Codex). The underlying run identifiers and
benchmark data remain unchanged. On narrow screens, the scatter uses numbered
marks and a full-name key so labels remain legible. Colors and interactions
are preserved.


## Figure walkthroughs

Each figure starts one finite walkthrough when at least 35% enters the viewport.
Returning to a figure never starts another run automatically. Readers can replay,
pause, step forward or reset it. Playback pauses offscreen or when the tab is
hidden. Reduced-motion preferences keep playback manual and remove motion.
Without JavaScript, the complete static figures remain visible.

Delegation illustrates parent work, child creation, review and integration;
the coding setup highlights its stages, task timings reveal paired comparisons,
and cost highlights the relevant measured points. These are explanatory sequences,
not recorded timing traces. Benchmark values and chart coordinates remain fixed.
Desktop and mobile browser checks cover one-time autoplay, manual replay,
offscreen pause, child counts, reduced motion and unchanged metrics.

Playback speed was doubled at Arya’s request: setup stages use 1.25 s,
task timings 1.30 s, cost comparisons 1.35 s and delegation 1.20 s.
Node entrances, handoff travel and opacity transitions also take half as long.
One-time autoplay, manual replay and reduced-motion behavior are unchanged.


## Supplied editorial illustrations (current)

Integrated the author-provided replacement archive. Its README supersedes the
previous animation and color treatment: four static figures, eight responsive
SVGs, a single blue accent and no playback or chart-switching controls. SVGs are
byte-identical to the supplied files. Only a scoped caption pseudo-element rule
was added to resolve duplicate numbering from the existing technical-blog script.

Rendered and inspected each figure at 1440, 928, 768, 375 and 320 CSS px. The
container switches from wide to recomposed narrow assets; labels and bars stay
inside their viewBoxes, captions align and the page does not overflow. The paired
timing disclosure retains all 36 values. No-JS, reduced-motion and dark-preference
checks pass, as do navigation and byte-identical local downloads. The SVGs use
the supplied compact typography at 320px; no artwork was redesigned.

Screenshots: review/how-i-code/figure-{1..4}-{width}-light.png.
Reports: browser-qa.json and motion-qa.json in the same directory. This supersedes
all earlier figure-interface descriptions above. Article and benchmark inputs
remain unchanged. No publication or inference run.
