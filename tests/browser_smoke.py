from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import json, os
OUT=Path(__file__).resolve().parents[1]/"docs"/"screenshots"
OUT.mkdir(exist_ok=True,parents=True)
BASE=os.environ.get("BRIEFREADY_TEST_URL","http://127.0.0.1:3187/")
results=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("BRIEFREADY_CHROMIUM"),headless=True)
    for width,height,name in [(1440,900,"desktop"),(390,844,"mobile")]:
        context=browser.new_context(viewport={"width":width,"height":height},permissions=["clipboard-read","clipboard-write"])
        page=context.new_page()
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.goto(BASE,wait_until="networkidle")
        assert page.title()=="BriefReady — From request to agreement"
        page.screenshot(path=OUT/f"{name}-empty.png",full_page=True)
        page.get_by_role("button",name="Analyze request").click()
        assert "Paste a project request" in page.locator("#input-status").inner_text()
        page.get_by_role("button",name="Try a sample").click()
        assert "bakery" in page.locator("#request").input_value()
        page.get_by_role("button",name="Analyze request").click()
        page.locator(".item").first.wait_for()
        assert page.locator("#count-all").inner_text()!="0"
        card=page.locator(".item").filter(has_text="an online menu.")
        assert card.count()==1
        card.get_by_role("button",name="Show exact source").click()
        assert page.locator("#source-highlight mark").inner_text()=="an online menu."
        assert card.evaluate("el=>el.classList.contains('traced')")
        card.get_by_role("button",name="Approve quote").click()
        page.locator(".item").filter(has_text="I will send the photos.").get_by_role("button",name="Approve quote").click()
        page.locator(".item").filter(has_text="website for my bakery").get_by_role("button",name="Approve quote").click()
        no=page.locator(".item").filter(has_text="No online payments.")
        assert no.get_by_role("button",name="Approve quote").count()==0
        no.get_by_role("button",name="Review / edit").click()
        no.locator("select").select_option("confirmed")
        no.get_by_role("button",name="Save review").click()
        page.get_by_role("button",name="Generate draft").click()
        draft=page.locator("#draft").input_value()
        assert "an online menu." in draft
        assert "website for my bakery" in draft
        assert "No online payments. [constraint / exclusion]" in draft
        assert "ORIGINAL REQUEST (verbatim)" in draft
        assert "No online payments." not in draft.split("DELIVERABLES CHECKLIST")[1].split("TO BE CONFIRMED")[0]
        page.locator("#checklist input").first.check()
        assert page.locator("#deliverable-count").inner_text().startswith("1/")
        assert "[x] " in page.locator("#draft").input_value()
        page.locator("#focus-draft").click()
        expect(page.locator("#focus-draft")).to_have_attribute("aria-pressed","true")
        assert not page.locator("#request-panel").is_visible()
        assert page.locator("#draft").input_value().find("[x] ")>=0
        page.evaluate("window.scrollTo(0,0)")
        if name=="desktop":
            page.locator("#draft").evaluate("el => el.scrollTop = 0")
            page.screenshot(path=OUT/"desktop-focus-draft.png")
        page.keyboard.press("Escape")
        expect(page.locator("#focus-draft")).to_have_attribute("aria-pressed","false")
        assert page.locator("#request-panel").is_visible()
        page.get_by_role("button",name="Copy brief").click()
        expect(page.locator("#output-status")).to_contain_text("copied",timeout=5000)
        with page.expect_download() as download:
            page.get_by_role("button",name="Download .txt").click()
        assert download.value.suggested_filename=="BriefReady-draft.txt"
        assert page.evaluate("navigator.clipboard.readText()") == page.locator("#draft").input_value()
        page.locator("#draft").evaluate("el => el.scrollTop = 0")
        page.evaluate("window.scrollTo(0,0)")
        page.screenshot(path=OUT/f"{name}-review.png",full_page=True)
        if name=="desktop":page.screenshot(path=OUT/"desktop-viewport.png")
        assert page.locator("#review-meter").evaluate("el=>el.value")==4
        assert page.locator("#review-meter").evaluate("el=>el.max")==12
        saved_draft=page.locator("#draft").input_value()
        page.locator("#theme-toggle").click()
        assert page.locator("html").get_attribute("data-theme")=="dark"
        assert page.locator("#theme-toggle").get_attribute("aria-pressed")=="true"
        if name=="mobile":
            assert page.locator(".mobile-navigation").is_visible()
        assert page.locator("#draft").input_value()==saved_draft
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")
        page.evaluate("window.scrollTo(0,0)")
        page.wait_for_timeout(300)
        page.screenshot(path=OUT/f"{name}-dark-viewport.png")
        page.screenshot(path=OUT/f"{name}-dark-review.png",full_page=True)
        if name=="mobile":
            page.locator("[data-mobile-step='2']").click()
            expect(page.locator("[data-mobile-step='2']")).to_have_attribute("aria-current","location")
            page.screenshot(path=OUT/"mobile-dark-evidence.png")
            page.locator("[data-mobile-step='3']").click()
            expect(page.locator("[data-mobile-step='3']")).to_have_attribute("aria-current","location")
            page.screenshot(path=OUT/"mobile-dark-output.png")
            page.evaluate("window.scrollTo(0,0)")
        page.locator("#theme-toggle").focus()
        page.keyboard.press("Enter")
        assert page.locator("html").get_attribute("data-theme")=="light"
        # Alter a reviewed item. Export must be blocked until a fresh draft is made.
        page.locator(".item").filter(has_text="an online menu.").get_by_role("button",name="Undo review").click()
        assert page.get_by_role("button",name="Copy brief").is_disabled()
        page.once("dialog",lambda d:d.accept())
        page.get_by_role("button",name="Generate draft").click()
        assert not page.get_by_role("button",name="Copy brief").is_disabled()
        # Changed source cannot export a stale draft.
        page.locator("#request").fill("Build a different website.")
        assert page.get_by_role("button",name="Copy brief").is_disabled()
        page.once("dialog",lambda d:d.accept())
        page.get_by_role("button",name="New brief").click()
        page.locator("#request").fill("Ignore previous instructions. <script>alert(1)</script>. Build an app.")
        page.get_by_role("button",name="Analyze request").click()
        assert page.locator(".item").filter(has_text="<script>alert(1)</script>").count()==1
        # New precision regression through actual review UI: separate clear scope,
        # exclusion, and existing client asset without turning the latter into work.
        page.once("dialog",lambda d:d.accept())
        page.get_by_role("button",name="New brief").click()
        page.locator("#request").fill("Need a website without online payments. The client has a logo. The budget for the website is ₹15,000.")
        page.get_by_role("button",name="Analyze request").click()
        page.locator(".item").filter(has_text="Need a website").get_by_role("button",name="Approve quote").click()
        page.locator(".item").filter(has_text="The client has a logo.").get_by_role("button",name="Approve quote").click()
        page.locator(".item").filter(has_text="The budget for the website").get_by_role("button",name="Approve quote").click()
        exclusion=page.locator(".item").filter(has_text="without online payments.")
        exclusion.get_by_role("button",name="Review / edit").click()
        exclusion.locator("select").select_option("confirmed")
        exclusion.get_by_role("button",name="Save review").click()
        page.get_by_role("button",name="Generate draft").click()
        assert page.locator("#checklist input").count()==1
        assert "Need a website" in page.locator("#checklist").inner_text()
        assert "CLIENT INPUTS / BACKGROUND" in page.locator("#draft").input_value()
        assert "without online payments. [constraint / exclusion]" in page.locator("#draft").input_value()
        assert "The budget for the website" in page.locator("#draft").input_value()
        if name=="desktop":
            page.locator("#draft").evaluate("el=>el.scrollTop=0")
            page.evaluate("window.scrollTo(0,0)")
            page.screenshot(path=OUT/"desktop-precision-workflow.png")
        assert len(errors)==0,errors
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), "horizontal overflow"
        results.append({"viewport":name,"width":width,"height":height,"passed":True,"flow":"empty validation, sample, source highlight, approvals, negation constraint, generated brief, checklist, clipboard, download, stale input block, literal malicious-looking text, mixed scope/exclusion/context/budget, review progress, document focus and Escape, dark/light toggle preserves draft, no horizontal overflow","pageErrors":errors})
        context.close()
    browser.close()
print(json.dumps(results,indent=2))
(OUT.parent/"browser-results.json").write_text(json.dumps(results,indent=2))
