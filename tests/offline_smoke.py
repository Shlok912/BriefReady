from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json
p=Path(__file__).resolve().parents[1]/"exports"/"BriefReady-Round2-Offline-Preview.html"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("BRIEFREADY_CHROMIUM","/usr/bin/chromium"),headless=True)
    page=browser.new_page(viewport={"width":390,"height":844})
    errors=[]; remote=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("request",lambda r:remote.append(r.url) if r.url.startswith("http") else None)
    page.goto(p.as_uri());page.get_by_role("button",name="Try a sample").click()
    page.get_by_role("button",name="Analyze request").click()
    page.locator(".item").filter(has_text="website for my bakery").get_by_role("button",name="Approve quote").click()
    page.get_by_role("button",name="Generate draft").click()
    assert "website for my bakery" in page.locator("#draft").input_value()
    assert not remote,remote
    assert not errors,errors
    assert page.locator('input[value="ai"]').is_disabled()
    browser.close()
result={"offlineFile":"PASS","remoteRequests":remote,"pageErrors":errors,"note":"Genuine local Chromium file:// test, not hosted or physical phone execution."}
print(json.dumps(result,indent=2))
(p.parent.parent/"docs"/"offline-results.json").write_text(json.dumps(result,indent=2))
