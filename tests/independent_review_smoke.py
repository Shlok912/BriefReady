from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import json,os
BASE=os.environ.get("BRIEFREADY_TEST_URL","http://127.0.0.1:3187/")
results=[]
custom="Can we launch before 15 May? Please confirm the date."
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get("BRIEFREADY_CHROMIUM"),headless=True)
 for w,h,name in [(1440,900,"desktop"),(390,844,"mobile")]:
  c=b.new_context(viewport={"width":w,"height":h},permissions=["clipboard-read","clipboard-write"]);pg=c.new_page()
  errors=[];pg.on("pageerror",lambda e:errors.append(str(e)))
  pg.goto(BASE,wait_until="networkidle")
  pg.locator("#request").fill("Build a website. Need it ASAP.")
  pg.get_by_role("button",name="Analyze request").click()
  item=pg.locator('.item[data-item-id="m-timeline"]');item.get_by_role("button",name="Edit question").click()
  item.locator("textarea").fill(custom);item.get_by_role("button",name="Save review").click()
  pg.get_by_role("button",name="Generate draft").click()
  assert pg.locator("#questions").inner_text().count(custom)==1
  assert "What is the agreed delivery date" not in pg.locator("#questions").inner_text()
  draft=pg.locator("#draft").input_value();assert custom in draft
  assert draft.split("CLIENT QUESTIONS")[1].split("SOURCE EVIDENCE")[0].count(custom)==1
  pg.get_by_role("button",name="Copy questions").click();expect(pg.locator("#output-status")).to_contain_text("Questions copied")
  clip=pg.evaluate("navigator.clipboard.readText()");assert clip.count(custom)==1 and "What is the agreed delivery date" not in clip
  pg.once("dialog",lambda d:d.accept());pg.get_by_role("button",name="New brief").click()
  pg.locator("#request").fill("Build a website. Password: fake-credential-123.")
  pg.get_by_role("button",name="Analyze request").click()
  pg.get_by_role("button",name="Generate draft").click()
  assert "WARNING: Potential sensitive" in pg.locator("#draft").input_value()
  assert "fake-credential-123" not in pg.locator("#questions").inner_text()
  pg.get_by_role("button",name="Copy questions").click()
  assert "fake-credential-123" not in pg.evaluate("navigator.clipboard.readText()")
  if name=="desktop":
   pg.once("dialog",lambda d:d.accept());pg.get_by_role("button",name="New brief").click()
   pg.locator("#request").fill(" ".join(f"Add page {i}." for i in range(100)))
   pg.get_by_role("button",name="Analyze request").click()
   pg.get_by_role("button",name="Generate draft").click()
   assert "WARNING: Partial review" in pg.locator("#draft").input_value()
  assert not errors,errors
  results.append({"viewport":name,"custom_question_consistent":True,"redacted_question_export":True,"partial_review_export":name=="desktop","page_errors":errors})
  c.close()
 # Test the optional AI UI in a synthetic mocked browser route; no provider is contacted.
 c=b.new_context();pg=c.new_page();calls=[]
 pg.route("**/api/config",lambda route:route.fulfill(json={"aiAvailable":True,"model":"synthetic-mock"}))
 def respond(route):
  calls.append(route.request.post_data_json);route.fulfill(status=503,body="mock unavailable")
 pg.route("**/api/analyze",respond)
 pg.goto(BASE,wait_until="networkidle");pg.locator('input[value="ai"]').check()
 pg.locator("#request").fill("Build a website.");pg.locator("#consent").check()
 pg.get_by_role("button",name="Analyze request").click();pg.locator(".item").first.wait_for()
 assert len(calls)==1 and calls[0]["consent"] is True
 assert not pg.locator("#consent").is_checked()
 pg.locator("#request").fill("Build a dashboard.")
 pg.get_by_role("button",name="Analyze request").click()
 assert "Consent is required" in pg.locator("#input-status").inner_text() and len(calls)==1
 pg.locator("#consent").check()
 pg.once("dialog",lambda d:d.accept());pg.get_by_role("button",name="Analyze request").click()
 expect(pg.locator("#analyze")).to_be_enabled()
 assert len(calls)==2 and not pg.locator("#consent").is_checked()
 pg.once("dialog",lambda d:d.accept());pg.get_by_role("button",name="New brief").click()
 assert not pg.locator("#consent").is_checked()
 results.append({"mock_consent_each_request":True,"provider_calls":0,"intercepted_mock_calls":2})
 c.close();b.close()
print(json.dumps(results,indent=2))
(Path(__file__).resolve().parents[1]/"docs"/"independent-review-browser-results.json").write_text(json.dumps(results,indent=2))
