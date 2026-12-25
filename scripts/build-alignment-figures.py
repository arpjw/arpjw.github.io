"""Run the original figure builder against its new editable Astro source."""
from pathlib import Path
import runpy
ROOT=Path(__file__).resolve().parents[1]
builder=runpy.run_path(str(ROOT/'public/writing/alignment-at-laplace-research-assets/build_figures.py'))
# The published historical script remains unchanged at its existing URL.
builder['main'].__globals__['ARTICLE']=ROOT/'src/pages/writing/alignment-at-laplace-research.astro'
builder['main']()
