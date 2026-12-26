"""Regression check: supplied editorial figures stay static with or without reduced motion."""
import asyncio,json
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1]
BROWSER=Path.home()/'Library/Caches/ms-playwright/chromium-1259/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'
async def main():
    reports=[]
    async with async_playwright() as p:
        browser=await p.chromium.launch(executable_path=str(BROWSER))
        for width,motion in [(1440,'no-preference'),(375,'no-preference'),(320,'reduce')]:
            page=await browser.new_page(viewport={'width':width,'height':900},reduced_motion=motion)
            await page.goto('http://127.0.0.1:4323/writing/how-i-code',wait_until='networkidle')
            assert await page.locator('.hc-editorial').count()==4
            assert await page.locator('[data-playback],figure-sequence,coding-latency,coding-cost').count()==0
            for fig in await page.locator('.hc-editorial').all():
                await fig.scroll_into_view_if_needed()
                assert await fig.evaluate('(e)=>e.getAnimations({subtree:true}).length')==0
                assert await fig.locator('img:visible').count()==1
            reports.append({'width':width,'motion':motion,'static_figures':4,'playback_controls':0})
            await page.close()
        await browser.close()
    (ROOT/'review/how-i-code/motion-qa.json').write_text(json.dumps(reports,indent=2))
    print('Static illustrations verified under standard and reduced-motion preferences.')
asyncio.run(main())
