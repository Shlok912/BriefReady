"""Actual browser review of mixed explicit, conditional, background and unknown phrases."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import json,os
ROOT=Path(__file__).resolve().parents[1]
BASE=os.environ.get("BRIEFREADY_TEST_URL","http://127.0.0.1:3187/")
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get("BRIEFREADY_CHROMIUM"),headless=True)
 for name,w,h in [("desktop",1440,900),("mobile",390,844)]:
  pg=b.new_page(viewport={"width":w,"height":h},reduced_motion="reduce")
  errors=[];pg.on("pageerror",lambda e:errors.append(str(e)))
  pg.goto(BASE)
  source="We use a booking system. We would like to build a landing page. If the budget is approved, we will add login. Price is still being negotiated."
  pg.locator("#request").fill(source);pg.locator("#analyze").click()
  expect(pg.locator("#review-progress")).to_have_text("0 reviewed · 0 approved")
  conditional=pg.locator(".item").filter(has_text="If the budget is approved, we will add login.")
  expect(conditional.locator(".badge")).to_have_text("Unclear")
  assert not conditional.get_by_role("button",name="Approve quote").count()
  conditional.get_by_role("button",name="Show exact source").click()
  expect(pg.locator("#source-highlight mark")).to_have_text("If the budget is approved, we will add login.")
  bg=pg.locator(".item").filter(has_text="We use a booking system.")
  expect(bg).to_contain_text("Context only")
  bg.get_by_role("button",name="Approve quote").click()
  proposed=pg.locator(".item").filter(has_text="We would like to build a landing page.")
  proposed.get_by_role("button",name="Approve quote").click()
  budget=pg.locator(".item").filter(has_text="Price is still being negotiated.")
  expect(budget.locator(".badge")).to_have_text("Unclear")
  assert not budget.get_by_role("button",name="Approve quote").count()
  pg.locator("#generate").click()
  expect(pg.locator("#checklist")).to_contain_text("We would like to build a landing page.")
  assert pg.locator("#checklist input").count()==1
  assert "we will add login" not in pg.locator("#checklist").inner_text()
  assert "We use a booking system." not in pg.locator("#checklist").inner_text()
  expect(pg.locator("#questions")).to_contain_text("budget or estimate range")
  client=pg.locator("#client-draft").input_value()
  assert "We use a booking system." in client.split("CLIENT INPUTS / BACKGROUND")[1].split("DELIVERABLES CHECKLIST")[0]
  assert "we will add login" not in client
  assert not errors,errors
  assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
  if name=="mobile":
   pg.locator("#client-export summary").click()
   pg.locator("#client-export").scroll_into_view_if_needed()
   pg.screenshot(path=ROOT/"docs/screenshots/mobile-novel-request.png")
  results.append({"viewport":name,"whole_conditional_evidence":True,"tentative_price_open":True,"background_not_deliverable":True,"explicit_scope_deliverable":True,"client_export_safe":True,"page_errors":errors})
  pg.close()
 b.close()
(ROOT/"docs/novel-ui-results.json").write_text(json.dumps(results,indent=2))
print(json.dumps(results,indent=2))
