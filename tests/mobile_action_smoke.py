"""Desktop/mobile quick exclusion and persistent action tests, with real UI."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json
ROOT=Path(__file__).resolve().parents[1]
BASE=os.environ.get("BRIEFREADY_TEST_URL","http://127.0.0.1:3187/")
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get("BRIEFREADY_CHROMIUM"),headless=True)
 for name,w,h in [("desktop",1440,900),("small-mobile",320,640),("mobile",390,844)]:
  pg=b.new_page(viewport={"width":w,"height":h},is_mobile=(w<681),has_touch=(w<681),reduced_motion="reduce")
  errors=[];pg.on("pageerror",lambda error:errors.append(str(error)))
  pg.goto(BASE)
  source="Build a website. No online payments. No login unless needed. No API key."
  pg.locator("#request").fill(source);pg.locator("#analyze").click()
  explicit=pg.locator(".item").filter(has_text="No online payments.")
  expect(explicit.get_by_role("button",name="Confirm exclusion")).to_be_visible()
  for phrase in ["No login unless needed.","No API key."]:
   assert not pg.locator(".item").filter(has_text=phrase).get_by_role("button",name="Confirm exclusion").count()
  explicit.get_by_role("button",name="Confirm exclusion").click()
  expect(explicit.get_by_role("button",name="Undo review")).to_be_visible()
  expect(explicit.locator(".evidence-label")).to_have_text("Source quote · human reviewed")
  explicit.get_by_role("button",name="Undo review").click()
  expect(explicit.get_by_role("button",name="Confirm exclusion")).to_be_visible()
  explicit.get_by_role("button",name="Confirm exclusion").click()
  pg.locator(".item").filter(has_text="Build a website.").get_by_role("button",name="Approve quote").click()
  action=pg.locator("#mobile-draft-action")
  if w<681:
   pg.locator("[data-mobile-step='2']").click()
   expect(action).to_be_visible()
   expect(action).to_be_enabled()
   assert action.bounding_box()["height"]>=44
   r=action.bounding_box();nav=pg.locator(".mobile-navigation").bounding_box()
   assert r["y"]+r["height"]<=nav["y"]+1,(r,nav)
   if name=="mobile":pg.screenshot(path=ROOT/"docs/screenshots/mobile-draft-shortcut.png")
   action.tap()
   expect(action).to_be_hidden()
  else:
   expect(action).to_be_hidden();pg.locator("#generate").click()
  draft=pg.locator("#draft").input_value()
  assert "No online payments. [constraint / exclusion]" in draft
  assert pg.locator("#checklist input").count()==1
  assert "No online payments" not in pg.locator("#checklist").inner_text()
  assert "No online payments. [constraint / exclusion]" in pg.locator("#client-draft").input_value()
  assert "No online payments" not in pg.locator("#client-draft").input_value().split("DELIVERABLES CHECKLIST")[1].split("OPEN DECISIONS")[0]
  explicit.get_by_role("button",name="Undo review").click()
  expect(pg.locator("#copy-brief")).to_be_disabled()
  if w<681:
   pg.locator("[data-mobile-step='2']").click()
   expect(action).to_have_text("Update draft")
   expect(action).to_be_visible()
   pg.once("dialog",lambda d:d.dismiss());action.tap()
   expect(action).to_be_visible();assert pg.locator("#draft").input_value()==draft
   pg.locator("#request").fill(source+" Add a screen.")
   expect(action).to_be_hidden();expect(pg.locator("#generate")).to_be_disabled()
   pg.locator("#restore-source").click();pg.locator("[data-mobile-step='2']").click()
   expect(action).to_be_visible()
   pg.once("dialog",lambda d:d.accept());action.tap()
   assert "No online payments. [constraint / exclusion]" not in pg.locator("#draft").input_value()
  assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
  assert not errors,errors
  results.append({"viewport":name,"quick_confirmation":True,"uncertain_sensitive_no_shortcut":True,"constraint_not_deliverable":True,"mobile_shortcut":w<681,"stale_block":True,"page_errors":errors})
  pg.close()
 b.close()
(ROOT/"docs/mobile-action-results.json").write_text(json.dumps(results,indent=2))
print(json.dumps(results,indent=2))
