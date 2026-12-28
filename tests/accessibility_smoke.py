"""Targeted computed contrast and real keyboard sweep. Not a full WCAG audit."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json,sys
ROOT=Path(__file__).resolve().parents[1]
BASE=os.environ.get("BRIEFREADY_TEST_URL","http://127.0.0.1:3187/")
baseline="--baseline" in sys.argv
# This fixture uses flat-color surfaces, no gradients. Distinguish opacity from colors.
AUDIT=r"""()=>{
 const parse=c=>{const n=c.match(/[\d.]+/g)?.map(Number)||[];return n.length===3?[...n,1]:n.length===4?n:[0,0,0,0]};
 const over=(a,b)=>[...a.slice(0,3).map((v,i)=>v*a[3]+b[i]*(1-a[3])),1];
 const bg=e=>{let layers=[];for(let n=e;n;n=n.parentElement)layers.push(parse(getComputedStyle(n).backgroundColor));return layers.reverse().reduce((b,a)=>over(a,b),[255,255,255,1]);};
 const lum=c=>c.slice(0,3).map(v=>{v=v/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);
 const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
 const visible=e=>e.getClientRects().length&&getComputedStyle(e).visibility==="visible"&&!e.closest("[hidden]");
 const textSelectors=[".section-kicker",".review-hint",".review-notice",".badge",".reviewed-badge",".unreviewed-badge",".item-cat",".item h3",".item p",".quote strong",".evidence-label",".soft-tip p",".privacy-info","#brief-summary",".document-meta small",".output-block li small",".stat small",".stat strong","#char-count",".sample-picker label",".mobile-navigation a",".item-actions button:not(:disabled)"];
 const text=[];
 for(const selector of textSelectors)for(const e of document.querySelectorAll(selector)){
  if(!visible(e)) continue;
  const s=getComputedStyle(e),back=bg(e);let opacity=1;
  for(let n=e;n;n=n.parentElement)opacity*=Number(getComputedStyle(n).opacity);
  const fore=parse(s.color);fore[3]*=opacity;
  text.push({selector,txt:e.textContent.trim().slice(0,40),rejected:!!e.closest(".rejected"),ratio:ratio(over(fore,back),back)});
 }
 const borders=[];
 for(const selector of ["#request","#draft","#client-draft","#sample-kind",".edit-form select"]){
  const e=document.querySelector(selector);if(!e||!visible(e))continue;
  const s=getComputedStyle(e),border=parse(s.borderTopColor),inner=bg(e),outer=bg(e.parentElement);
  borders.push({selector,ratio:Math.min(ratio(over(border,inner),inner),ratio(over(border,outer),outer))});
 }
 return {text,borders};
}"""
FOCUS=r"""()=>{
 const e=document.activeElement;
 if(!e||e===document.body||e===document.documentElement)return {body:true};
 const r=e.getBoundingClientRect(),xs=[r.left+Math.min(3,r.width/2),(r.left+r.right)/2,r.right-Math.min(3,r.width/2)],ys=[r.top+Math.min(3,r.height/2),(r.top+r.bottom)/2,r.bottom-Math.min(3,r.height/2)];
 const hits=xs.some(x=>ys.some(y=>{if(x<0||y<0||x>=innerWidth||y>=innerHeight)return false;const hit=document.elementFromPoint(x,y);return hit===e||e.contains(hit);}));
 const label=e.id||e.textContent?.trim().slice(0,35)||e.getAttribute("aria-label")||e.tagName;
 return {label,visible:hits,focusVisible:e.matches(":focus-visible")};
}"""
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get("BRIEFREADY_CHROMIUM"),headless=True)
 for w,h,name in [(1440,900,"desktop"),(320,640,"small-mobile"),(390,844,"mobile")]:
  pg=b.new_page(viewport={"width":w,"height":h},reduced_motion="reduce")
  problems=[];pg.on("pageerror",lambda e:problems.append(str(e)))
  pg.goto(BASE)
  pg.keyboard.press("Tab")
  assert pg.locator(".skip").evaluate("e=>document.activeElement===e")
  pg.keyboard.press("Enter")
  skip_targets_main=pg.locator("#main").evaluate("e=>document.activeElement===e")
  pg.locator("#sample").click();pg.locator("#analyze").click()
  pg.locator(".item").filter(has_text="modern").get_by_role("button",name="Reject").click()
  approved=pg.locator(".item").filter(has_text="website for my bakery")
  approved.get_by_role("button",name="Approve quote").click()
  approved.get_by_role("button",name="Show exact source").click()
  mobile_shortcut_focus=True
  if w<=680:
   pg.locator("[data-mobile-step='2']").click()
   expect(pg.locator("#mobile-draft-action")).to_be_visible()
   pg.locator("#mobile-draft-action").focus()
   expect(pg.locator("#mobile-draft-action")).to_be_focused()
   mobile_shortcut_focus=pg.evaluate(FOCUS).get("visible",False)
  pg.locator("#generate").click();pg.locator("#client-export summary").click()
  pg.locator("#privacy-btn").click()
  theme_records=[]
  for theme in ["light","dark"]:
   if theme=="dark":pg.locator("#theme-toggle").click()
   audit=pg.evaluate(AUDIT)
   failures=[x for x in audit["text"] if x["ratio"]<4.5]
   border_fails=[x for x in audit["borders"] if x["ratio"]<3]
   theme_records.append({"theme":theme,"sampled_text_count":len(audit["text"]),"minimum_text_ratio":min(x["ratio"] for x in audit["text"]),"text_failures":failures,"sampled_field_count":len(audit["borders"]),"minimum_field_border_ratio":min(x["ratio"] for x in audit["borders"]),"field_failures":border_fails})
  if name=="mobile" and not baseline:
   pg.locator("[data-mobile-step='2']").click()
   pg.locator(".item.rejected").scroll_into_view_if_needed()
   pg.screenshot(path=ROOT/"docs/screenshots/mobile-accessibility-review.png")
  # Sweep sequential keyboard focus through real populated workspace.
  pg.locator("#theme-toggle").focus()
  seen=[];obscured=[];body_breaks=0
  for _ in range(180):
   pg.keyboard.press("Tab")
   f=pg.evaluate(FOCUS)
   if f.get("body"):
    body_breaks+=1
    continue
   if f.get("label")=="theme-toggle":break
   seen.append(f)
   if not f["visible"]:obscured.append(f)
  assert seen, "No focusable controls traversed"
  results.append({"viewport":name,"skip_targets_main":skip_targets_main,"mobile_shortcut_focus":mobile_shortcut_focus,"theme_checks":theme_records,"keyboard_controls_sampled":len(seen),"obscured_focus":obscured,"body_breaks":body_breaks,"page_errors":problems})
  pg.close()
 b.close()
path=ROOT/"docs"/("accessibility-baseline.json" if baseline else "accessibility-results.json")
path.write_text(json.dumps(results,indent=2))
for r in results:
 print(r["viewport"],"skip",r["skip_targets_main"],"focus coverage",r["keyboard_controls_sampled"],"obscured",r["obscured_focus"])
 for t in r["theme_checks"]:
  print(t["theme"],"text failures",len(t["text_failures"]),"minimum",t["minimum_text_ratio"],"field failures",len(t["field_failures"]),"min",t["minimum_field_border_ratio"])
if not baseline:
 assert all(r["skip_targets_main"] and r["mobile_shortcut_focus"] and not r["obscured_focus"] and not r["page_errors"] and all(not t["text_failures"] and not t["field_failures"] for t in r["theme_checks"]) for r in results), "Targeted accessibility gate failed"
