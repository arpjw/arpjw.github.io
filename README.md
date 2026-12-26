# aryasomu.com · Astro

The website is now authored in Astro and built as static HTML. Existing URLs,
page designs, prose, interactive demos, papers, CSS, fonts, and redirects are
preserved. The published site is built by GitHub Actions.

## Local development

```sh
npm ci
npm run check
npm run build:preview
npm run preview
```

Open **http://127.0.0.1:4323/**. This serves the complete Astro build, with no
fallback to the old checkout. It includes Brain (TB05) at
`/writing/building-persistent-memory-for-coding-agents` and its underscore alias.
The canonical article is indexed; the old underscore URL redirects to it.

For hot reload, run `npm run dev` (port 4324). To include drafts in hot reload:
`INCLUDE_DRAFTS=1 npm run dev`. No-JavaScript fallbacks and the existing per-page
scripts continue to work; this migration does not add a client-side router.

**How I Code (TB06)** is at
`http://127.0.0.1:4323/writing/how-i-code` after `npm run build:preview`.
Its article and companion downloads are included in standard and preview builds.
See `docs/how-i-code-handoff.md` for evidence, regeneration and QA details.

For the published set only:

```sh
npm run build
npm run preview -- --release
```

Astro 7.5.3 and the dependency tree are pinned. npm scripts use the locally pinned
Node 22.23.4 without replacing the computer's global Node. An older host Node may
print an engine warning while bootstrapping npm ci; the installed project runtime
satisfies Astro's requirement.

## Where to edit

- `src/pages/index.astro`: homepage.
- `src/pages/{work,projects,research,math}/index.astro`: section pages.
- `src/pages/writing/`: published essays, technical blogs, index, and companions.
- Other directories in `src/pages/`: existing interactive research pages, project
  pages, the Genevieve entry point, and ConvictionBench redirects.
- `src/layouts/SiteDocument.astro`: shared document shell. Each migrated page
  retains its own head, body classes, CSS and scripts, preserving its visual style.
- `src/components/BrainArticle.astro`, `src/components/figures/`,
  `src/layouts/TechnicalArticle.astro`: component-based Brain article and animation.
- `public/`: existing asset paths, PDFs, data, CSS, fonts, scripts, feed, sitemap,
  robots.txt, and CNAME. There are no published HTML page copies here.
- `src/drafts/`: local-only routes, injected by the Astro config for preview builds.

`public/llms.txt` is a curated guide to published content for AI agents, served at
`/llms.txt` and linked from the shared document head. Keep its descriptions and
links current when the selected publications change; include only published content.

The CS224R Spring 2025 notebook is published at `/notes/cs224r`, with a Notes
entry below Technical Blogs on the homepage and Writing index, plus RSS and
sitemap entries. Its 18 lecture entries and Q-learning supplement live in
`src/data/notes/cs224r/` as Markdown with typed metadata (order, heading ID,
title, date, lecturer, source PDF, and key PDF pages). The page at
`src/pages/notes/cs224r.astro` assembles the notebook and contents rail using
`src/layouts/CourseNotes.astro` and `src/styles/course-notes.css`.

Nine original SVG teaching figures live in `src/components/notes/`;
`<!-- visual:kind -->` markers place them within the Markdown. Discounting,
Bellman backups, planning, and hindsight examples have keyboard-accessible
controls. Figures render without JavaScript, motion respects reduced-motion
preferences, and the examples use no experimental data. Equations use native
MathML with no math runtime. Notes were synthesized from the course slides;
source PDFs and further reading remain linked within each lecture.

Published pages are editable Astro markup, not HTML fetched from another server.
Legacy scripts and embedded styles use `is:inline` to retain their existing
execution order and global scope. Literal braces in article text are HTML
entities so Astro does not interpret equations or code as template expressions.

The previously compiled Genevieve application remains an unchanged static JS
bundle, loaded by an Astro page at its existing URL. Its separate application
source is not reconstructed here. Other pre-existing interactive scripts retain
their existing implementations.

## URL contract

Articles remain `/writing/article-slug`, backed by `writing/article-slug.html`.
Section and demo URLs such as `/research/`, `/writing/traffic/`, and
`/papers/parity-playground/` remain backed by `index.html` in their directories.
Explicit `.html` URLs still work. `scripts/build.mjs` restores this mixed file
layout after Astro builds; the Astro server integration mirrors aliases during development.

`docs/migration-manifest.json` records the 28 published pages and 137 original
assets. Update its page entries when adding a section with a directory index.
The existing canonical URLs, social metadata, RSS dates, sitemap, redirects,
custom 404, domain file, and download paths are preserved.

## Publishing articles

Follow AGENTS.md. Keep essay volumes and technical-blog numbering separate. Use
a matching existing Astro article as the template. Only after publication is
approved, update the homepage and Writing index sources, public/writing/feed.xml,
and public/sitemap.xml. Keep article links extensionless.

Drafts are excluded from standard builds at route registration time, including
their JS bundles and data download. A preview build is a separate output directory;
it must never be uploaded as the published site. The workflow builds only dist/.

For the Alignment article's existing generated figures, run
`python3 scripts/build-alignment-figures.py`. The adapter targets the Astro source;
the historical downloadable builder remains unchanged. The other existing model
scripts still sit beside their CSV inputs and outputs under public/.

## Validation

- `npm run check`: Astro/TypeScript source checks; static vendor bundles are excluded.
- `npm run build`: published routes, faithful copying of current public assets, and draft exclusion checks.
- `npm run build:preview`: published set plus local preview routes.
- `python3 scripts/verify-migration.py`: semantic comparison against the pre-migration
  git revision (original asset hashes, elements, attributes, text, inline scripts/styles). Whitespace and
  equivalent SVG self-closing syntax are normalized. This is a migration audit,
  not a restriction against future intentional content edits.
- `scripts/check_site.py`: Chromium comparison with the old server on port 8765
  and the built migration on port 4323. Uses the existing Playwright environment
  at `/opt/miniconda3/bin/python` on this Mac; adjust its browser path elsewhere.

Browser reports and screenshots go into ignored review/. The completed comparison covered 52 desktop/mobile page loads with no measured differences or new runtime errors; the static audit found all 111 same-site targets resolvable. Additional checks covered 320, 430, 768 and 1280px, directory redirects, explicit HTML URLs, the 404, disclosures, and Brain controls. The old checkout at
`/Users/aryasomu/Developer/arpjw.github.io` and the standalone Brain pilot are
untouched, so both remain available for comparison.

## Deployment

`.github/workflows/pages.yml` is **manual-only**, with no push or pull-request
trigger. It checks and builds the published set, then deploys dist/ through
GitHub Pages. After explicit publication approval, commit/push the reviewed changes to main
and manually run the workflow. GitHub Pages uses GitHub Actions as its source. Never upload .preview-dist/.

The workflow follows the [Astro GitHub Pages guide](https://docs.astro.build/en/guides/deploy/github/),
with automatic publishing deliberately disabled. `public/CNAME` retains the
existing custom domain; no base-path change is needed.

`docs/pre-astro-readme.md` preserves the former authoring documentation for reference.
