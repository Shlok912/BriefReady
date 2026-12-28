"""Responsive visual sanity tests, both themes. No accessibility certification."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import os,json
out=Path(__file__).resolve().parents[1]/"docs"
results=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("BRIEFREADY_CHROMIUM"),headless=True)
    for w,h in [(320,640),(390,844),(768,1024),(1024,768),(1440,900),(1920,1080)]:
        page=browser.new_page(viewport={"width":w,"height":h},reduced_motion="reduce")
        page.goto(os.environ.get("BRIEFREADY_TEST_URL","http://127.0.0.1:3187/"))
        page.get_by_role("button",name="Try a sample").click()
        page.get_by_role("button",name="Analyze request").click()
        page.locator(".item").first.wait_for()
        for dark in [False,True]:
            if dark:
                page.locator("#theme-toggle").focus()
                page.keyboard.press("Enter")
                expect(page.locator("html")).to_have_attribute("data-theme","dark")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),(w,dark)
            assert page.locator("#review-meter").evaluate("el=>el.max")==12
            assert page.locator("#review-meter").evaluate("el=>el.value")==0
            assert page.evaluate("getComputedStyle(document.querySelector('.primary')).transitionDuration==='0s'")
            assert page.locator("#request").input_value().startswith("Build a modern")
            page.locator("#theme-toggle").scroll_into_view_if_needed()
            assert page.locator("#theme-toggle").is_visible()
            results.append({"width":w,"height":h,"theme":"dark" if dark else "light","overflow":False,"reducedMotion":True,"stateRetained":True})
        page.close()
    browser.close()
(out/"design-results.json").write_text(json.dumps(results,indent=2))
print(f"{len(results)} responsive/theme combinations passed; browser reduced-motion preference respected.")
