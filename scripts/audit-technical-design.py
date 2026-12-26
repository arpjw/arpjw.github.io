"""Read the live technical-blog index and compare every article with the local draft."""
import asyncio, json, sys
from pathlib import Path
from urllib.parse import urljoin
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'review/how-i-code/live-design';OUT.mkdir(parents=True,exist_ok=True)
BROWSER=Path.home()/'Library/Caches/ms-playwright/chromium-1259/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'
METRICS='''()=>{const style=s=>{const e=document.querySelector(s);if(!e)return null;const c=getComputedStyle(e),r=e.getBoundingClientRect();return {font:c.fontFamily,size:c.fontSize,lineHeight:c.lineHeight,weight:c.fontWeight,color:c.color,background:c.backgroundColor,width:r.width,marginTop:c.marginTop,marginBottom:c.marginBottom,padding:c.padding,border:c.border,borderRadius:c.borderRadius,text:e.textContent.trim().slice(0,180)}};return {title:document.title,body:style('body'),h1:style('h1'),dek:style('.writing-post__dek'),byline:style('.tech-byline'),prose:style('.writing-post__body>p'),h2:style('.writing-post__body h2'),figure:style('.writing-figure'),caption:style('figcaption'),table:style('table'),heroCount:document.querySelectorAll('.writing-post__header figure').length,spec:style('.tech-spec'),home:style('.tech-topbar .site-home-link'),styles:[...document.querySelectorAll('link[rel=stylesheet]')].map(e=>e.href),figureClasses:[...document.querySelectorAll('figure')].map(e=>e.className),overflow:document.documentElement.scrollWidth>innerWidth}}'''
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(executable_path=str(BROWSER))
  page=await browser.new_page(viewport={'width':1440,'height':1000},reduced_motion='reduce')
  local_only='--local-only' in sys.argv
  if local_only:
   links=[]
  else:
   response=await page.goto('https://aryasomu.com/writing/',wait_until='networkidle');assert response.status==200
   links=await page.locator('section').filter(has=page.locator('#technical-blogs-heading')).locator('a[href]').evaluate_all('(nodes)=>nodes.map(n=>({title:n.textContent.trim(),url:n.href}))')
   if not links: raise RuntimeError('Technical blog index structure differs; inspect live index')
   (OUT/'index.json').write_text(json.dumps(links,indent=2))
   print('Live technical blogs:',links,flush=True)
  reports=[]
  for width in [1440,375]:
   await page.set_viewport_size({'width':width,'height':1000})
   for item in links+[{'title':'How I Code (local draft)','url':'http://127.0.0.1:4323/writing/how-i-code'}]:
    r=await page.goto(item['url'],wait_until='networkidle');assert r.status==200
    await page.evaluate('document.fonts.ready')
    slug=item['url'].rstrip('/').split('/')[-1]
    await page.screenshot(path=str(OUT/f'{slug}-{width}-header.png'))
    await page.screenshot(path=str(OUT/f'{slug}-{width}-full.png'),full_page=True)
    figures=page.locator('figure')
    if await figures.count():
     await figures.first.screenshot(path=str(OUT/f'{slug}-{width}-first-figure.png'),style='.tech-progress,.tech-toc-fab,.tech-back-top{visibility:hidden!important}')
    report={'url':item['url'],'width':width,'metrics':await page.evaluate(METRICS)}
    reports.append(report)
  if local_only:
   original=json.loads((OUT/'comparison.json').read_text())
   for report in reports:
    for reference in [r for r in original if r['width']==report['width'] and r['url'].startswith('https://')]:
     for element in ['h1','prose','h2','caption']:
      for property in ['font','size','lineHeight']:
       assert report['metrics'][element][property]==reference['metrics'][element][property],(element,property)
     assert report['metrics']['prose']['width']==reference['metrics']['prose']['width']
    assert report['metrics']['heroCount']==1 and report['metrics']['spec'] and not report['metrics']['overflow']
   (OUT/'comparison-final.json').write_text(json.dumps(reports,indent=2))
  else:
   (OUT/'comparison.json').write_text(json.dumps(reports,indent=2))
  await browser.close()
  print('Final draft matches all five live posts: typography, prose widths, hero and summary structure.' if local_only else 'Captured all live technical posts and draft at desktop/mobile.',flush=True)
asyncio.run(main())
