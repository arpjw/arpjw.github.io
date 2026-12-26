"""Responsive browser checks for the How I Code release. No remote writes."""
import asyncio, json, re, os
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'review/how-i-code';OUT.mkdir(exist_ok=True,parents=True)
BROWSER=Path.home()/'Library/Caches/ms-playwright/chromium-1259/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'
BASE=os.environ.get('HOW_I_CODE_QA_URL','http://127.0.0.1:4323')

async def main():
    reports=[]; errors=[]
    async with async_playwright() as p:
        browser=await p.chromium.launch(executable_path=str(BROWSER))
        for width,theme in [(1440,'light'),(928,'light'),(768,'light'),(375,'light'),(320,'light'),(1440,'dark'),(320,'dark')]:
            page=await browser.new_page(viewport={'width':width,'height':1000},color_scheme=theme,reduced_motion='reduce')
            page.on('pageerror',lambda error:errors.append(str(error)))
            page.on('console',lambda message:errors.append(message.text) if message.type=='error' else None)
            page.on('response',lambda response:errors.append(f'{response.status}: {response.url}') if response.status>=400 else None)
            response=await page.goto(BASE+'/writing/how-i-code',wait_until='networkidle')
            assert response.status==200
            await page.evaluate('document.fonts.ready')
            assert await page.locator('h1').inner_text()=='How I Code'
            assert await page.locator('meta[name=robots][content*=noindex]').count()==0
            assert await page.locator('link[rel=canonical]').get_attribute('href')=='https://aryasomu.com/writing/how-i-code'
            assert await page.locator('meta[property="article:published_time"]').count()==1
            assert not re.search(r'\b(Draft|Unpublished)\b',await page.locator('article').inner_text())
            geometry=await page.evaluate("""()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,figures:[...document.querySelectorAll('.hc-editorial')].map(f=>({id:f.id,x:f.getBoundingClientRect().x,width:f.getBoundingClientRect().width,images:[...f.querySelectorAll('img')].filter(i=>i.getBoundingClientRect().width).map(i=>({src:i.src,alt:i.alt,loaded:i.complete&&i.naturalWidth>0,width:i.getBoundingClientRect().width,container:f.querySelector('.hc-diagram').clientWidth}))}))})""")
            assert geometry['scroll']<=width,geometry
            assert len(geometry['figures'])==4
            assert await page.locator('[data-playback], [data-task-select], [data-view]').count()==0
            assert await page.locator('.hc-editorial figcaption').evaluate_all("nodes=>nodes.every(n=>getComputedStyle(n,'::before').content==='none')")
            for fig in geometry['figures']:
                assert fig['x']>=0 and fig['x']+fig['width']<=width+1,fig
                assert len(fig['images'])==1,fig
                image=fig['images'][0]
                assert image['loaded'] and len(image['alt'])>40,image
                variant='narrow' if image['container']<=535 or width<=550 else 'wide'
                assert '-'+variant+'.' in image['src'],image
                # Inspect the actual SVG document, not inaccessible image children.
                svg=await browser.new_page(viewport={'width':720,'height':600})
                await svg.goto(image['src'])
                text=await svg.evaluate("""()=>{const s=document.querySelector('svg'),v=s.viewBox.baseVal;return [...s.querySelectorAll('text')].map(t=>{const b=t.getBBox();return {text:t.textContent,x:b.x,y:b.y,right:b.x+b.width,bottom:b.y+b.height,w:v.width,h:v.height,font:parseFloat(getComputedStyle(t).fontSize)}})}""")
                assert await svg.locator('title').count()>0 and await svg.locator('desc').count()==1
                for t in text:
                    assert t['x']>=-1 and t['y']>=-1 and t['right']<=t['w']+1 and t['bottom']<=t['h']+1,t
                image['minimum_effective_font']=min(t['font']*image['width']/t['w'] for t in text)
                await svg.close()
            await page.screenshot(path=str(OUT/f'header-{width}-{theme}.png'))
            await page.screenshot(path=str(OUT/f'article-{width}-{theme}.png'),full_page=True)
            for number in range(1,5):
                await page.locator(f'#figure-{number}').screenshot(path=str(OUT/f'figure-{number}-{width}-{theme}.png'),style='.tech-progress,.tech-toc-fab,.tech-back-top{visibility:hidden!important}')
            await page.locator('#figure-2 summary').click()
            assert await page.locator('#figure-2 details').get_attribute('open') is not None
            assert await page.locator('#figure-2 tbody td').count()==36
            data=json.loads((ROOT/'companion/how-i-code/figure-data.json').read_text())
            cells=await page.locator('#figure-2 tbody td').all_text_contents()
            assert cells==[f"{next(o['seconds'] for o in g['observations'] if o['task']==task):.3f}" for task in data['tasks'] for g in data['groups']]
            if width<1248:
                button=await page.locator('.tech-toc-fab').bounding_box()
                assert button and abs(button['x']-16)<1,button
                await page.locator('.tech-toc-fab').click()
                popover=await page.locator('.tech-toc-popover').bounding_box()
                assert popover and abs(popover['x']-16)<1,popover
                assert await page.locator('.tech-toc-popover').is_visible()
                await page.locator('.tech-toc-popover a[href="#flight"]').click()
                assert await page.locator('.tech-toc-fab').get_attribute('aria-expanded')=='false'
                await page.locator('.tech-back-top').click()
                await page.wait_for_timeout(150)
                assert await page.evaluate('scrollY')<5
            if width==1440 and theme=='light':
                links=await page.locator('article a[href]').evaluate_all('(nodes)=>nodes.map(n=>n.getAttribute("href"))')
                for href in set(links):
                    if href.startswith('#'):
                        assert await page.locator(href).count()>0,href
                    elif href.startswith('/'):
                        r=await page.request.get(urljoin(BASE,href));assert r.status==200,href
                for name in ['results.csv','figure-data.json','companion.zip']:
                    response=await page.request.get(BASE+'/writing/how-i-code-data/'+name)
                    source=ROOT/'companion'/('how-i-code.zip' if name.endswith('.zip') else 'how-i-code/'+name)
                    assert await response.body()==source.read_bytes(),name
                # Export a readable standalone article from rendered prose.
                blocks=await page.locator('.writing-post__body > p, .writing-post__body > h2').evaluate_all('(nodes)=>nodes.map(n=>({tag:n.tagName,text:[...n.childNodes].filter(c=>c.nodeName!=="A" || !c.classList.contains("heading-anchor")).map(c=>c.nodeName==="A" ? "["+c.textContent+"]("+c.getAttribute("href")+")" : c.textContent).join("").trim()}))')
                text='# How I Code\n\nTB06. Experiment: December 25, 2026 Pacific.\n\nThis standalone prose export accompanies four figures and the complete methods in the rendered Astro page.\n\n'+'\n\n'.join(('## ' if b['tag']=='H2' else '')+b['text'] for b in blocks)
                (OUT/'article.md').write_text(text+'\n')
                geometry['prose_words']=sum(len(re.findall(r"\b[\w’'-]+\b",b['text'])) for b in blocks if b['tag']=='P')
            reports.append(dict(viewport=width,theme=theme,geometry=geometry))
            await page.close()
        # No-JavaScript reading/navigation and data disclosures remain usable.
        page=await browser.new_page(viewport={'width':320,'height':900},java_script_enabled=False)
        await page.goto(BASE+'/writing/how-i-code');assert await page.locator('.writing-toc-mobile').is_visible()
        assert await page.locator('.hc-editorial img:visible').count()==4
        assert await page.locator('[data-playback]').count()==0
        assert await page.locator('.hc-editorial img:visible').evaluate_all('(nodes)=>nodes.every(i=>i.complete&&i.naturalWidth>0)')
        await page.locator('#figure-2 summary').click();assert await page.locator('#figure-2 table').is_visible()
        await page.screenshot(path=str(OUT/'no-js-320.png'),full_page=True)
        # Existing navigation and technical article still render.
        for route in ['/','/writing/','/writing/building-persistent-memory-for-coding-agents']:
            response=await page.goto(BASE+route);assert response.status==200
            if route in ['/','/writing/']:
                assert await page.locator('a[href$="how-i-code"]').count()==1
        await browser.close()
    assert not errors,errors
    (OUT/'browser-qa.json').write_text(json.dumps(dict(cases=reports,errors=errors,no_javascript='passed',downloads='byte-identical',regressions='home, writing, Brain routes passed'),indent=2))
    print('Browser checks passed:',[(r['viewport'],r['theme']) for r in reports]);print('Prose words:',reports[0]['geometry'].get('prose_words'))

asyncio.run(main())
