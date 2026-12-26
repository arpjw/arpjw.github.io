"""Export the rendered article with reviewed figure PNGs into the local companion."""
import asyncio, shutil
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1]
BROWSER=Path.home()/'Library/Caches/ms-playwright/chromium-1259/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'
async def main():
    async with async_playwright() as p:
        browser=await p.chromium.launch(executable_path=str(BROWSER))
        page=await browser.new_page()
        await page.goto('http://127.0.0.1:4323/writing/how-i-code')
        draft=await page.evaluate('''()=>{
          const names={'figure-1':'architecture','figure-2':'latency','figure-3':'cost','figure-4':'delegation'};
          function inline(e){return [...e.childNodes].map(n=>{
            if(n.nodeType===3)return n.textContent;
            if(n.classList.contains('heading-anchor'))return '';
            if(n.tagName==='A')return '['+n.textContent+']('+n.getAttribute('href')+')';
            if(n.tagName==='CODE')return '`'+n.textContent+'`';
            return inline(n);
          }).join('').trim();}
          function table(t){const rows=[...t.querySelectorAll('tr')].map(r=>'| '+[...r.children].map(c=>c.textContent.trim()).join(' | ')+' |');rows.splice(1,0,'|'+[...t.querySelector('tr').children].map(()=>'---').join('|')+'|');return rows.join('\\n');}
          function block(e){
            if(e.tagName==='HEADER')return block(e.querySelector('figure'));
            if(e.tagName==='P')return inline(e);
            if(e.tagName==='H2')return '## '+inline(e);
            if(e.tagName==='FIGURE')return '!['+e.querySelector('img').alt+'](../figures/'+names[e.id]+'.png)\\n\\n'+e.querySelector('figcaption').textContent.trim()+(e.querySelector('table')?'\\n\\n'+table(e.querySelector('table')):'');
            if(e.querySelector('table'))return table(e.querySelector('table'));
            if(e.matches('details.hc-data'))return '### '+e.querySelector('summary').textContent+'\\n\\n'+[...e.querySelectorAll('dt')].map(n=>'**'+n.textContent+'**: '+n.nextElementSibling.textContent.trim()).join('\\n\\n');
            return '';
          }
          return '# How I Code\\n\\nTB06\\n\\nThe tools and models I use for coding, and what I measured.\\n\\n'+[...document.querySelector('.writing-post__body').children].map(block).filter(Boolean).join('\\n\\n')+'\\n';
        }''')
        assert 'undefined' not in draft and draft.count('](../figures/')==4
        (ROOT/'companion/how-i-code/article/article.md').write_text(draft)
        for n,name in enumerate(['architecture','latency','cost','delegation'],1):
            shutil.copyfile(ROOT/f'review/how-i-code/figure-{n}-1440-light.png',ROOT/f'companion/how-i-code/figures/{name}.png')
        await browser.close()
        print('Exported complete Markdown article, methods, tables and four reviewed figures.')
asyncio.run(main())
