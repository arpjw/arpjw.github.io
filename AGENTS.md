# Website working agreements

Read README.md before editing. This repository now builds with Astro. Keep the
existing design and URLs; a build or local preview is not publication approval.
Do not commit, push, dispatch the Pages workflow, or change Pages settings unless
Arya explicitly requests it.

## Source and output

- Edit published pages in `src/pages/`, not generated output.
- `src/layouts/SiteDocument.astro` is the shared document boundary. Page-specific
  markup, classes, metadata, CSS and scripts preserve the existing designs.
- Static assets live in `public/` with the same public URL paths as before.
- The Brain article uses the reusable components and technical layout developed
  in the pilot. It is published as TB05.
- Preview references and unpublished entries live outside `src/pages/` and are
  injected only when INCLUDE_DRAFTS=1. Do not put drafts in public/.
- `npm run build` writes the published site to dist/ and excludes drafts.
  `npm run build:preview` writes the local review site to .preview-dist/.
- `scripts/build.mjs` restores directory-index output for legacy section URLs.
  Keep `docs/migration-manifest.json` current when adding a new section route.
- Preserve inline legacy scripts with `is:inline` and inline styles with
  `is:inline`; removing this can change script ordering or CSS scoping.

## Editorial conventions

The homepage is the entry point for sections and social profiles. Other pages
use a single `← Home` link, with useful in-page navigation and sources.
Use Roman-numeral volumes for essays and TB01, TB02, ... for technical blogs.
Keep numbering consistent across the header, homepage, and Writing index. Keep
actual publication timestamps in RSS. Use extensionless article links.

Before creating an article, inspect `src/drafts/ArticlePreview.astro`,
`public/writing/post-template.txt` (historical markup reference), and a matching
published article in src/pages/writing/. Essays and technical blogs deliberately
use different shared layouts and typography. Keep them distinct.

Only approved publications belong in the homepage, Writing index, feed, and
sitemap. Keep all four publication surfaces synchronized for new articles.

## Validation

Run npm run check and the appropriate build. For migrations, also use
scripts/verify-migration.py and scripts/check_site.py against the original
baseline. Compare existing appearance and behavior, and distinguish pre-existing
issues from regressions. Review README.md for browser setup and baseline details.
