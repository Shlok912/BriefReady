"""Actual UI checks for evidence/approval distinctions and session clearance."""
from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import json, os
OUT=Path(__file__).resolve().parents[1]/"docs"
BASE=os.environ.get("BRIEFREADY_TEST_URL","http://127.0.0.1:3187/")
results=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get("BRIEFREADY_CHROMIUM"),headless=True)
    for name,w,h in [("desktop",1440,900),("mobile",390,844)]:
        c=b.new_context(viewport={"width":w,"height":h},permissions=["clipboard-read","clipboard-write"])
        pg=c.new_page()
        errors=[]
        pg.on("pageerror",lambda e:errors.append(str(e)))
        pg.goto(BASE)
        marker="SessionMarkerAlphaZeta"
        pg.locator("#request").fill("Build a website for "+marker+". Need it ASAP.")
        pg.locator("#analyze").click()
        card=pg.locator(".item").filter(has_text="Build a website for "+marker)
        expect(card.locator(".evidence-label")).to_have_text("Source quote · not approval")
        missing=pg.locator(".item[data-item-id='m-budget']")
        expect(missing.locator(".evidence-label")).to_have_text("No source quote · ask client")
        card.get_by_role("button",name="Approve quote").click()
        expect(card.locator(".evidence-label")).to_have_text("Source quote · human reviewed")
        card.get_by_role("button",name="Edit",exact=True).click()
        card.locator("textarea").fill("Create a responsive site for "+marker)
        card.get_by_role("button",name="Save review").click()
        expect(card.locator(".evidence-label")).to_have_text("Edited interpretation · original quote")
        card.get_by_role("button",name="Show exact source").click()
        expect(pg.locator("#source-highlight mark")).to_contain_text(marker)
        pg.locator("#generate").click()
        assert marker in pg.locator("#draft").input_value()
        pg.locator("#client-export summary").click()
        assert marker in pg.locator("#client-draft").input_value()
        pg.locator("#privacy-btn").click()
        expect(pg.locator("#privacy-info")).to_contain_text("does not erase downloaded files")
        # Cancel must preserve the working document.
        pg.once("dialog",lambda d:d.dismiss())
        pg.locator("#reset").click()
        assert marker in pg.locator("#draft").input_value()
        # Confirm removes hidden content as well as visible source/draft.
        pg.once("dialog",lambda d:d.accept())
        pg.locator("#reset").click()
        for id in ["request","draft","client-draft"]:
            expect(pg.locator("#"+id)).to_have_value("")
        for id in ["items","source-highlight","evidence-offset","brief-summary","questions","checklist","review-notice"]:
            assert not pg.locator("#"+id).text_content().strip(),id
        assert marker not in pg.locator("body").text_content()
        expect(pg.locator("#review-meter")).to_have_attribute("value","0")
        expect(pg.locator("#deliverable-count")).to_have_text("0/0")
        expect(pg.locator("#mode-label")).to_have_text("Local analysis")
        expect(pg.locator("input[value=local]")).to_be_checked()
        expect(pg.locator("#copy-client")).to_be_disabled()
        expect(pg.locator("#request")).to_be_focused()
        assert not pg.evaluate("localStorage.length || sessionStorage.length")
        assert not errors,errors
        # New sample and its review carry no leftover source.
        pg.locator("#sample").click();pg.locator("#analyze").click()
        assert marker not in pg.locator("body").text_content()
        assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        pg.locator("#review-panel").scroll_into_view_if_needed()
        pg.screenshot(path=OUT/"screenshots"/f"{name}-evidence-labels.png")
        results.append({"viewport":name,"quote_vs_approval":True,"missing_quote_label":True,"manual_interpretation_label":True,"cancel_preserves":True,"reset_removes_hidden_dom":True,"no_local_or_session_storage":True,"new_sample_clean":True,"page_errors":errors})
        c.close()
    # Mock only: a fresh session returns to local mode even if optional AI was selected.
    c=b.new_context();pg=c.new_page()
    pg.route("**/api/config",lambda r:r.fulfill(json={"aiAvailable":True,"model":"synthetic-mock"}))
    pg.goto(BASE)
    pg.locator("input[value=ai]").check()
    pg.locator("#consent").check()
    pg.locator("#reset").click()
    expect(pg.locator("input[value=local]")).to_be_checked()
    expect(pg.locator("#consent")).not_to_be_checked()
    expect(pg.locator("#consent-row")).to_be_hidden()
    results.append({"mock_optional_ai_reset":True,"provider_calls":0})
    c.close();b.close()
(OUT/"session-evidence-results.json").write_text(json.dumps(results,indent=2))
print(json.dumps(results,indent=2))
