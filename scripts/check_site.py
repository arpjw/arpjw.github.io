"""Compare the built migration to the original site in Chromium; no submissions."""
import asyncio,json,re
from pathlib import Path
from urllib.parse import urlsplit,urljoin,unquote
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'review';OUT.mkdir(exist_ok=True)
NEW='http://127.0.0.1:4323';OLD='http://127.0.0.1:8765'
BROWSER='/Users/aryasomu/Library/Caches/ms-playwright/chromium-1259/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'
MANIFEST=json.loads((ROOT/'docs/migration-manifest.json').read_text())
MEASURE='''()=>({title:document.title,bodyClass:document.body.className,width:document.documentElement.scrollWidth,viewport:innerWidth,h1:[...document.querySelectorAll('h1')].map(n=>n.textContent.trim()),canonical:document.querySelector('link[rel=canonical]')?.getAttribute('href'),font:getComputedStyle(document.body).fontFamily,background:getComputedStyle(document.body).backgroundColor,headings:[...document.querySelectorAll('h1,h2,h3')].slice(0,12).map(n=>({text:n.textContent.trim(),x:Math.round(n.getBoundingClientRect().x),y:Math.round(n.getBoundingClientRect().y),w:Math.round(n.getBoundingClientRect().width)}))})'''
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(executable_path=BROWSER)
  old=await browser.new_page(reduced_motion='reduce');new=await browser.new_page(reduced_motion='reduce')
  await old.add_init_script("localStorage.setItem('404-design','ridgeline')");await new.add_init_script("localStorage.setItem('404-design','ridgeline')")
  errs={'old':[],'new':[]};requests={'old':[],'new':[]};rows=[];issues=[]
  for label,page in [('old',old),('new',new)]:
   page.on('pageerror',lambda e,l=label:errs[l].append(str(e)))
   page.on('response',lambda r,l=label:requests[l].append((urlsplit(r.url).path,r.status)) if r.status>=400 and r.url.startswith((OLD,NEW)) else None)
  for width in [1440,390]:
   await old.set_viewport_size({'width':width,'height':1000 if width==1440 else 844});await new.set_viewport_size({'width':width,'height':1000 if width==1440 else 844})
   for item in MANIFEST['pages']:
    route=item['url']
    if route.startswith('/conviction'):continue # Exact redirect markup is checked without following it.
    errs['old'].clear();errs['new'].clear();requests['old'].clear();requests['new'].clear()
    for page,origin in [(old,OLD),(new,NEW)]:
     response=await page.goto(origin+route,wait_until='load');assert response.status==200,(route,response.status)
     await page.evaluate('document.fonts.ready');await page.wait_for_timeout(100)
    a,b=await old.evaluate(MEASURE),await new.evaluate(MEASURE)
    differing={k:[a[k],b[k]] for k in a if a[k]!=b[k]}
    new_errors=[e for e in errs['new'] if e not in errs['old']]
    new_bad=[r for r in requests['new'] if r not in requests['old']]
    row={'route':route,'viewport':width,'differences':differing,'new_errors':new_errors,'new_failed_requests':new_bad,'baseline_overflow':a['width']>width,'migrated_overflow':b['width']>width}
    rows.append(row)
    if differing or new_errors or new_bad:issues.append(row)
    if route in ['/', '/work/','/projects/','/research/','/writing/','/writing/manufacturing-predictability','/writing/alignment-at-laplace-research','/genevieve/','/semantic-collapse/','/papers/parity-playground/']:
     name=route.strip('/').replace('/','-') or 'home'
     await new.screenshot(path=str(OUT/f'{name}-{width}.png'))
    print(f'Checked {width}px {route}',flush=True)
  (OUT/'browser-comparison.json').write_text(json.dumps({'comparisons':rows,'differences':issues},indent=2))
  # Existing local URLs, explicit HTML aliases, directory redirects, downloads, and custom 404.
  for item in MANIFEST['pages']:
   for path in [item['url'],'/'+item['file']]:
    response=await new.request.get(NEW+path);assert response.ok,(path,response.status)
   if item['url'].endswith('/') and item['url']!='/':
    response=await new.request.get(NEW+item['url'].rstrip('/'),max_redirects=0);assert response.status in [301,308],item
  missing=await new.request.get(NEW+'/definitely-not-a-page');assert missing.status==404 and 'Page not found' in await missing.text()
  # Header and prose styling at narrow and intermediate widths.
  for width in [320,430,768,1280]:
   await new.set_viewport_size({'width':width,'height':900})
   for route in ['/','/projects/','/writing/manufacturing-predictability','/writing/building-persistent-memory-for-coding-agents']:
    await new.goto(NEW+route);assert await new.evaluate('document.documentElement.scrollWidth<=innerWidth'),(route,width)
  # Native disclosures and the migrated pilot controls.
  await new.goto(NEW+'/');await new.locator('.home-email summary').click();assert await new.locator('.home-email').get_attribute('open') is not None
  await new.goto(NEW+'/research/');details=new.locator('details').first;was=await details.get_attribute('open');await details.locator('summary').click();assert (await details.get_attribute('open'))!=was
  await new.goto(NEW+'/writing/building-persistent-memory-for-coding-agents');await new.wait_for_function("customElements.get('brain-handoff') && !document.querySelector('.handoff-controls').hidden");await new.locator('[data-step-button="0"]').click();await new.locator('[data-next]').click();assert await new.locator('brain-handoff').get_attribute('data-step')=='1'
  await new.locator('#scope-query').select_option('repo');assert '3 of 6' in await new.locator('.scope-result').inner_text()
  await new.locator('[data-percentile="p99"]').click();await new.locator('#working-set').select_option('2');assert '6.87' in await new.locator('[data-search-value]').inner_text()
  (OUT/'browser-comparison.json').write_text(json.dumps({'comparisons':rows,'differences':issues,'url_checks':'passed','additional_viewports':[320,430,768,1280],'interactions':'passed'},indent=2))
  print(f'Browser comparison finished: {len(rows)} comparisons, {len(issues)} differences to inspect.');await browser.close()
asyncio.run(main())
