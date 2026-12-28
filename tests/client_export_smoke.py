from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import json,os
BASE=os.environ.get("BRIEFREADY_TEST_URL","http://127.0.0.1:3187/")
OUT=Path(__file__).resolve().parents[1]/"docs"
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get("BRIEFREADY_CHROMIUM"),headless=True)
 for w,h,name in [(1440,900,"desktop"),(390,844,"mobile")]:
  c=b.new_context(viewport={"width":w,"height":h},permissions=["clipboard-read","clipboard-write"]);pg=c.new_page()
  errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
  pg.goto(BASE,wait_until="networkidle")
  source="Build a website. The client will send brand assets. No payments. Maybe retain the private-observation marker. Password: fake-secret-4242."
  pg.locator("#request").fill(source);pg.get_by_role("button",name="Analyze request").click()
  pg.locator(".item").filter(has_text="Build a website.").get_by_role("button",name="Approve quote").click()
  pg.locator(".item").filter(has_text="The client will send brand assets.").get_by_role("button",name="Approve quote").click()
  exclusion=pg.locator(".item").filter(has_text="No payments.");exclusion.get_by_role("button",name="Review / edit").click()
  exclusion.locator("select").select_option("confirmed");exclusion.get_by_role("button",name="Save review").click()
  pg.get_by_role("button",name="Generate draft").click()
  internal=pg.locator("#draft").input_value();assert source in internal and "SOURCE EVIDENCE" in internal
  pg.locator("#client-export summary").click()
  preview=pg.locator("#client-draft");assert preview.is_visible();client=preview.input_value()
  assert "Build a website." in client and "No payments. [constraint / exclusion]" in client
  assert "The client will send brand assets." in client and "OPEN DECISIONS" in client
  for private in ["fake-secret-4242","private-observation","ORIGINAL REQUEST","SOURCE EVIDENCE"]:assert private not in client,private
  pg.locator("#checklist input").first.check();assert "[x] Build a website." in preview.input_value()
  pg.locator("#draft").fill(pg.locator("#draft").input_value()+"\nInternal-only edit PRIVATE_NOTE_456")
  assert "PRIVATE_NOTE_456" not in preview.input_value()
  pg.get_by_role("button",name="Copy client brief").click();expect(pg.locator("#output-status")).to_contain_text("Client brief copied")
  assert pg.evaluate("navigator.clipboard.readText()")==preview.input_value()
  with pg.expect_download() as dl:pg.get_by_role("button",name="Download client .txt").click()
  assert dl.value.suggested_filename=="BriefReady-client-brief.txt"
  assert Path(dl.value.path()).read_text()==preview.input_value()
  if name=="desktop":
   pg.locator("#client-export").scroll_into_view_if_needed()
   pg.screenshot(path=OUT/"screenshots"/"desktop-client-brief.png")
  else:
   pg.locator("#client-export").scroll_into_view_if_needed()
   pg.screenshot(path=OUT/"screenshots"/"mobile-client-brief.png")
  pg.locator("#request").fill("Build a different website.");assert pg.locator("#copy-client").is_disabled() and pg.locator("#download-client").is_disabled()
  pg.get_by_role("button",name="Restore reviewed source").click();assert pg.locator("#copy-client").is_enabled()
  pg.locator(".item").filter(has_text="Build a website.").get_by_role("button",name="Undo review").click();assert pg.locator("#copy-client").is_disabled()
  pg.once("dialog",lambda d:d.accept());pg.get_by_role("button",name="Generate draft").click();assert pg.locator("#copy-client").is_enabled()
  assert "Build a website." not in preview.input_value()
  pg.locator("#theme-toggle").click();assert pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")
  assert not errs,errs;results.append({"viewport":name,"client_projection":True,"no_raw_or_sensitive_appendix":True,"internal_unchanged":True,"checklist_synced":True,"clipboard_and_download_exact":True,"stale_review_and_source_locked":True,"no_overflow":True,"page_errors":errs})
  c.close()
 b.close()
print(json.dumps(results,indent=2));(OUT/"client-export-browser-results.json").write_text(json.dumps(results,indent=2))
