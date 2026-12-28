import {analyzeLocal,validateInput,makeBrief,makeClientBrief,questionsFor,canConfirmExclusion,reviewSafety,MAX_INPUT} from "./engine.mjs";
const $=id=>document.getElementById(id);
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
const themeButton=$("theme-toggle");
themeButton.addEventListener("click",()=>{
  const dark=document.documentElement.dataset.theme!=="dark";
  document.documentElement.dataset.theme=dark?"dark":"light";
  themeButton.setAttribute("aria-pressed",String(dark));
  themeButton.setAttribute("aria-label",dark?"Light appearance":"Dark appearance");
  themeButton.querySelector("span").textContent=dark?"Light":"Dark";
});
const focusDraft=$("focus-draft");
function setDraftFocus(enabled){
  document.querySelector(".workspace").classList.toggle("draft-focused",enabled);
  focusDraft.setAttribute("aria-pressed",String(enabled));
  focusDraft.querySelector("span").textContent=enabled?"Exit focus":"Expand";
  focusDraft.title=enabled?"Return to review workspace":"Expand document workspace";
  if(enabled){$("brief-panel").scrollIntoView({block:"start",behavior:"instant"});}queueNav();
}
focusDraft.addEventListener("click",()=>setDraftFocus(focusDraft.getAttribute("aria-pressed")!=="true"));
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&focusDraft.getAttribute("aria-pressed")==="true"){setDraftFocus(false);focusDraft.focus();}});
document.querySelectorAll(".steps a,.mobile-navigation a").forEach(a=>a.addEventListener("click",()=>{if(a.getAttribute("href")!=="#brief-panel")setDraftFocus(false);}));

const mobileLinks=[...document.querySelectorAll("[data-mobile-step]")];
let navFrame=0,mobileSection=0;
function syncMobileNavigation(){
  navFrame=0;
  const panels=["request-panel","review-panel","brief-panel"];
  let section=0;
  for(let i=0;i<panels.length;i++)if($(panels[i]).getBoundingClientRect().top<=window.innerHeight*.32)section=i;
  if(window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-4)section=2;
  mobileSection=section;syncMobileDraftAction();
  mobileLinks.forEach((a,i)=>{const active=i===section;a.classList.toggle("active",active);if(active)a.setAttribute("aria-current","location");else a.removeAttribute("aria-current");});
}
function queueNav(){if(!navFrame)navFrame=requestAnimationFrame(syncMobileNavigation);}
window.addEventListener("scroll",queueNav,{passive:true});window.addEventListener("resize",queueNav);
// Older browser builds may scroll keyboard focus beneath fixed mobile controls.
document.addEventListener("focusin",e=>{
  const target=e.target;
  if(window.innerWidth>680||!target.closest?.(".panel")||!target.matches(":focus-visible"))return;
  requestAnimationFrame(()=>{
    if(document.activeElement!==target)return;
    const nav=document.querySelector(".mobile-navigation");
    const action=document.documentElement.classList.contains("mobile-draft-action-visible")?document.querySelector(".mobile-workflow-action"):null;
    const top=Math.min(window.innerHeight,nav?.getBoundingClientRect().top??innerHeight,action?.getBoundingClientRect().top??innerHeight)-8;
    const rect=target.getBoundingClientRect();
    if(rect.bottom>top&&rect.height<top)window.scrollBy({top:rect.bottom-top,behavior:"instant"});
    else if(rect.top>=top)window.scrollBy({top:rect.top-12,behavior:"instant"});
  });
});
queueNav();
const samples={
 bakery:"Build a modern website for my bakery with an online menu. I will send the photos. Need it ASAP. No online payments.",
 studio:"Create a booking app for our photography studio. We already have a logo. Add a calendar. Budget ₹25,000. Maybe include online payments later. We need it by next week.",
 dashboard:"Our existing dashboard is outdated. Add CSV export and a search feature. The client will supply sample data. We need three screens. Budget is flexible. Who will approve the final reports?"
};
let tracedId=null,source="",items=[],filter="all",busy=false,dirty=false,truncated=false,draftGenerated=false,reviewRevision=0,generatedRevision=-1,checks=new Set(),config={aiAvailable:false};
function announce(id,message,error=false){const n=$(id);n.textContent=message;n.classList.toggle("error",error);}
function charCount(){$("char-count").textContent=$("request").value.length.toLocaleString()+" / "+MAX_INPUT.toLocaleString();}
function step(n){for(let i=1;i<=3;i++){$("step"+i).classList.toggle("active",i===n);$("step"+i).classList.toggle("done",i<n);if(i===n)$("step"+i).setAttribute("aria-current","step");else $("step"+i).removeAttribute("aria-current");}}
function resetReview(){
  $("consent").checked=false;tracedId=null;source="";items=[];filter="all";dirty=false;truncated=false;draftGenerated=false;reviewRevision=0;generatedRevision=-1;checks.clear();
  // Clear content, not merely hide it: prior client details must not survive in hidden DOM.
  for(const id of ["items","source-highlight","evidence-offset","brief-summary","questions","checklist","review-notice"])$(id).replaceChildren();
  $("review-empty").hidden=false;$("review-toolbar").hidden=true;$("review-notice").hidden=true;$("brief-empty").hidden=false;$("brief-content").hidden=true;$("output-area").hidden=true;$("evidence-preview").hidden=true;$("dirty-notice").hidden=true;
  $("review-progress").textContent="0 reviewed";$("progress-fraction").textContent="0 / 0";$("review-meter").max=1;$("review-meter").value=0;$("deliverable-count").textContent="0/0";
  $("request").removeAttribute("aria-invalid");$("draft").value="";$("client-draft").value="";$("client-export").open=false;step(1);updateCounts();syncDraftControls();announce("output-status","");announce("review-feedback","");
}
function startLocalSession(){
  document.querySelector('input[value="local"]').checked=true;
  $("consent-row").hidden=true;$("consent").checked=false;$("mode-label").textContent="Local analysis";
}
function confirmChange(){return !items.length||window.confirm("Replace the current reviewed brief? Unsaved edits will be lost.");}
function confirmDiscard(){return !items.length&&!$("request").value.trim()||window.confirm("Clear this request, evidence, review and drafts from this workspace? Unsaved edits will be lost. Copied or downloaded files are not affected.");}
function lockReviewControls(){for(const control of $("items").querySelectorAll("button,input,textarea,select"))control.disabled=dirty||busy;}
function syncMobileDraftAction(){
  const action=$("mobile-draft-action");
  const needsDraft=items.length>0&&(!draftGenerated||generatedRevision!==reviewRevision);
  const visible=window.innerWidth<=680&&mobileSection===1&&needsDraft&&!dirty&&!busy&&focusDraft.getAttribute("aria-pressed")!=="true";
  action.hidden=!visible;action.disabled=!visible;
  action.textContent=draftGenerated?"Update draft":"Create draft";
  document.documentElement.classList.toggle("mobile-draft-action-visible",visible);
}
$("mobile-draft-action").addEventListener("click",()=>{if(!$("mobile-draft-action").disabled&&!$("generate").disabled)$("generate").click();});
function syncDraftControls(){
  $("generate").disabled=busy||dirty||!items.length;
  const canExport=draftGenerated&&!dirty&&!busy&&generatedRevision===reviewRevision;
  for(const id of ["copy-brief","download","copy-questions","copy-client","download-client"])$(id).disabled=!canExport;
  $("checklist").querySelectorAll("input").forEach(input=>input.disabled=!canExport);
  syncMobileDraftAction();
}
function updateClientPreview(){if(draftGenerated)$("client-draft").value=makeClientBrief(items,{truncated,checkedIds:checks}).text;}
function syncSourceState(){
  const before=dirty;dirty=Boolean(items.length&&$("request").value!==source);
  $("dirty-notice").hidden=!dirty;
  if(dirty){
    $("evidence-preview").hidden=true;
    announce("input-status","Request changed. Analyze again or restore the reviewed source.");
    if(!before)announce("review-feedback","Review and exports paused because the source changed.");
  }else if(before){
    announce("input-status","Reviewed source restored. Your review is still available.");
    announce("review-feedback","Reviewed source restored.");
    if(draftGenerated&&generatedRevision===reviewRevision)announce("output-status","Original source restored. Draft exports are available again.");
  }
  lockReviewControls();syncDraftControls();
}
$("request").addEventListener("input",()=>{$("consent").checked=false;charCount();$("request").removeAttribute("aria-invalid");syncSourceState();});
$("restore-source").addEventListener("click",()=>{$("request").value=source;$("consent").checked=false;charCount();syncSourceState();$("request").focus();});
$("sample").addEventListener("click",()=>{if(busy||!confirmDiscard())return;setDraftFocus(false);resetReview();startLocalSession();$("request").value=samples[$("sample-kind").value]||samples.bakery;charCount();announce("input-status","Example loaded. Analyze it, or edit it first.");$("request").focus();});
$("reset").addEventListener("click",()=>{if(busy||!confirmDiscard())return;setDraftFocus(false);resetReview();startLocalSession();$("request").value="";charCount();announce("input-status","Previous workspace cleared. New local brief ready.");$("request").focus();});
$("privacy-btn").addEventListener("click",()=>{const p=$("privacy-info");p.hidden=!p.hidden;$("privacy-btn").setAttribute("aria-expanded",String(!p.hidden));});
document.querySelectorAll('input[name="mode"]').forEach(r=>r.addEventListener("change",()=>{$("consent").checked=false;$("consent-row").hidden=r.value!=="ai"||!r.checked;}));
async function loadConfig(){try{const r=await fetch("api/config",{cache:"no-store"});if(r.ok)config=await r.json();}catch{}const ai=document.querySelector('input[value="ai"]');ai.disabled=!config.aiAvailable;$("ai-status").textContent=config.aiAvailable?"Optional Gemini · consent required":"Not configured; local review works";if(!config.aiAvailable){document.querySelector('input[value="local"]').checked=true;$("consent-row").hidden=true;}}
loadConfig();
function updateCounts(){for(const s of ["all","confirmed","unclear","missing"])$("count-"+s).textContent=items.filter(i=>s==="all"||i.status===s).length;document.querySelectorAll("[data-filter]").forEach(b=>{const selected=b.dataset.filter===filter;b.classList.toggle("filter-active",selected);b.setAttribute("aria-pressed",String(selected));});}
function evidence(i){if(dirty){announce("input-status","Reanalyze the edited request before reviewing evidence.",true);return;}if(!i.evidence)return;const p=$("source-highlight"),e=i.evidence;p.replaceChildren(document.createTextNode(source.slice(0,e.start)),el("mark",null,e.quote),document.createTextNode(source.slice(e.end)));$("evidence-offset").textContent=e.start+"–"+e.end;$("evidence-preview").hidden=false;tracedId=i.id;document.querySelectorAll(".item").forEach(c=>c.classList.toggle("traced",c.dataset.itemId===i.id));$("request").focus();$("request").setSelectionRange(e.start,e.end);$("evidence-preview").scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});}
$("return-evidence").addEventListener("click",()=>{
 if(dirty||busy||!tracedId)return;
 let card=[...$("items").querySelectorAll(".item")].find(c=>c.dataset.itemId===tracedId);
 if(!card){filter="all";updateCounts();render();card=[...$("items").querySelectorAll(".item")].find(c=>c.dataset.itemId===tracedId);}
 if(card){const target=card.querySelector(".quote")||card.querySelector("button");target?.focus({preventScroll:true});card.scrollIntoView({block:"nearest",behavior:"auto"});}
});
function button(label,cls,handler){const b=el("button",cls,label);b.type="button";b.addEventListener("click",handler);return b;}
function editForm(i,card){
  const existing=card.querySelector(".edit-form");if(existing){existing.remove();return;}
  const f=el("div","edit-form");const lab=el("label",null,"Review interpretation");const t=el("textarea");t.rows=3;t.maxLength=800;t.value=i.value;t.id="edit-"+i.id;lab.htmlFor=t.id;f.append(lab,t);
  const sl=el("label",null,"Status after review"),sel=el("select");sel.id="status-"+i.id;sl.htmlFor=sel.id;
  const choices=i.evidence?["confirmed","unclear"]:["missing"];for(const v of choices){const o=el("option",null,v==="confirmed"?"Confirmed by you":v==="unclear"?"Unclear / open":"Missing decision");o.value=v;sel.append(o);}sel.value=i.status;f.append(sl,sel);
  const ex=el("input");ex.type="checkbox";ex.id="scope-exclusion-"+i.id;ex.checked=i.excluded===true;
  const exLabel=el("label","exclusion-choice");exLabel.htmlFor=ex.id;exLabel.append(ex,document.createTextNode("Exclusion (not a deliverable)"));
  if(i.evidence&&i.origin==="local")f.append(exLabel);
  const hint=el("p",null,i.evidence&&i.origin==="local"?"Compare the original source. To correct a mistaken exclusion, rewrite the positive requirement, then uncheck Exclusion. Genuine exclusions stay out of the checklist. Private or instruction-like source is still protected.":"Changing the wording is your interpretation. Compare the original source; source safeguards remain in effect.");f.append(hint);
  const acts=el("div","item-actions");acts.append(button("Save review","approve",()=>{if(dirty)return;const v=t.value.trim();if(!v){t.focus();return;}i.value=v;i.status=sel.value;i.review=sel.value==="confirmed"?"approved":"pending";i.edited=v!==i.evidence?.quote; // Manual user interpretation retains the original quote.
    const protection=reviewSafety(v,i.evidence?.quote||"",i.evidence&&i.origin==="local"?{exclusionChoice:ex.checked}:{});
    if(i.origin==="ai"&&i.sensitive)protection.sensitive=true;
    if(i.origin==="ai"&&i.excluded)protection.excluded=true;
    const keptExclusion=i.evidence&&i.origin==="local"&&!ex.checked&&protection.excluded;
    if(i.excluded&&!protection.excluded)i.reason="Human-corrected scope interpretation; original wording retained as evidence.";
    else if(!i.excluded&&protection.excluded)i.reason="Human-reviewed scope boundary; kept outside deliverables.";
    Object.assign(i,protection);refresh(keptExclusion?"Review saved. Exclusion retained because negative or protected wording remains.":"Review saved.");}),button("Cancel","reject",()=>{f.remove();card.querySelector(".edit-item")?.focus();}));f.append(acts);card.append(f);
  f.addEventListener("keydown",e=>{if(e.key==="Escape"){e.stopPropagation();f.remove();card.querySelector(".edit-item")?.focus();}});t.focus();
}
function render(){
 const active=document.activeElement,oldCard=active?.closest(".item"),oldId=oldCard?.dataset.itemId;
 const actionClass=["approve","reject","edit-item","undo","quote"].find(c=>active?.classList?.contains(c));
 const list=$("items"),oldScroll=list.scrollTop;
 list.replaceChildren();let visible=items.filter(i=>filter==="all"||i.status===filter);
 if(!visible.length&&items.length)$("items").append(el("p","mini-empty","No items in this category."));
 for(const i of visible){
    const card=el("article","item"+(i.review==="rejected"?" rejected":""));card.dataset.status=i.status;card.dataset.itemId=i.id;card.classList.toggle("traced",i.id===tracedId);
    const top=el("div","item-top");const name=i.status==="confirmed"?(i.review==="approved"?"Confirmed":"Stated · review"):i.status==="unclear"?"Unclear":"Missing";
    top.append(el("span","badge "+i.status,name),el("span",i.review==="approved"?"reviewed-badge":"unreviewed-badge",i.review==="approved"?"✓ Approved":i.review==="rejected"?"Rejected":i.origin==="ai"?"AI suggestion":"Needs review"));card.append(top,el("div","item-cat",i.category),el("h3",null,i.value));
    const evidenceLabel=!i.evidence?"No source quote · ask client":i.edited?"Edited interpretation · original quote":i.review==="approved"?"Source quote · human reviewed":i.review==="rejected"?"Source quote · rejected":"Source quote · not approval";
    card.append(el("div","evidence-label"+(!i.evidence?" missing-evidence":""),evidenceLabel));
    if(i.evidence){const q=button("","quote",()=>evidence(i));q.append(el("strong",null,"Show exact source"),document.createTextNode("“"+i.evidence.quote+"”"));card.append(q);}
    card.append(el("p",null,i.reason)); if(i.contextOnly)card.append(el("p",null,"Context only — excluded from deliverables.")); if(i.sensitive)card.append(el("p",null,"Potential private details — kept out of the client brief and checklist. Redact manually before sharing."));
    const acts=el("div","item-actions");
    if(i.review==="rejected"||i.review==="approved"){acts.append(button("Undo review","undo",()=>{if(dirty)return; i.review="pending";if(i.excluded&&!i.edited)i.status="unclear";refresh("Review undone.");}));if(i.review==="approved")acts.append(button("Edit","edit-item",()=>editForm(i,card)));}
    else {
      if(i.status==="confirmed"&&!i.excluded)acts.append(button("Approve quote","approve",()=>{if(dirty)return; i.review="approved";refresh("Requirement approved.");}));
      if(canConfirmExclusion(i,source))acts.append(button("Confirm exclusion","approve",()=>{if(dirty||busy||!canConfirmExclusion(i,source))return;i.status="confirmed";i.review="approved";refresh("Exclusion confirmed. It stays outside the deliverables.");}));
      acts.append(button(i.status==="missing"?"Edit question":"Review / edit","edit-item",()=>editForm(i,card)),button("Reject","reject",()=>{if(dirty)return; i.review="rejected";refresh("Requirement rejected.");}));
    }
    card.append(acts);$("items").append(card);
 }
 lockReviewControls();list.scrollTop=oldScroll;
 if(oldId&&!dirty){
   const next=[...list.querySelectorAll(".item")].find(c=>c.dataset.itemId===oldId);
   const target=next&&(actionClass?next.querySelector("button."+actionClass):null)||next?.querySelector(".item-actions button");
   if(target){target.focus({preventScroll:true});target.scrollIntoView({block:"nearest",behavior:"auto"});}
   else document.querySelector(".stat.filter-active")?.focus({preventScroll:true});
 }
}
function refresh(message=""){reviewRevision++;if(dirty){announce("input-status","Request was edited; reanalyze before continuing.",true);return;}updateCounts();render();const a=makeBrief(items);const reviewed=items.filter(i=>i.review!=="pending").length;$("review-progress").textContent=reviewed+" reviewed · "+a.confirmed+" approved";$("progress-fraction").textContent=reviewed+" / "+items.length;$("review-meter").max=Math.max(1,items.length);$("review-meter").value=reviewed;$("brief-summary").replaceChildren(el("strong",null,String(a.confirmed)),document.createTextNode(" approved items · "+a.unresolved+" unresolved. "+(a.confirmed===0?"Approve at least one item or create a question-only draft.":"Generate an editable draft when ready.")));if(draftGenerated&&generatedRevision!==reviewRevision){$("copy-brief").disabled=true;$("download").disabled=true;$("copy-questions").disabled=true;announce("output-status","Review changed. Existing draft is preserved, but exports are disabled until you regenerate.");}syncDraftControls();if(message)announce("review-feedback",message);updateCounts();}
document.querySelectorAll("[data-filter]").forEach(b=>b.addEventListener("click",()=>{filter=b.dataset.filter;updateCounts();render();}));
$("analyze").addEventListener("click",async()=>{
 if(busy)return;const text=$("request").value,check=validateInput(text);if(!check.ok){$("request").setAttribute("aria-invalid","true");announce("input-status",check.error,true);$("request").focus();return;}
 const useAI=document.querySelector('input[name="mode"]:checked')?.value==="ai";
 if(useAI&&!$("consent").checked){announce("input-status","Consent is required before sending text to a model.",true);return;}
 if(items.length&&!confirmChange())return;
 if(useAI)$("consent").checked=false;
 busy=true;lockReviewControls();syncDraftControls();for(const id of ["analyze","sample","sample-kind","reset"])$(id).disabled=true;$("request").readOnly=true;announce("input-status",useAI?"Analyzing with optional AI…":"Reviewing source…");
 try {
   let result;
   if(useAI){try{const r=await fetch("api/analyze",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text,ai:true,consent:true}),signal:AbortSignal.timeout(17000)});if(!r.ok)throw new Error("Unavailable");result=await r.json();if(!Array.isArray(result.items))throw new Error("Invalid reply");}catch{result=analyzeLocal(text);result.notice="AI unavailable; local review shown.";}}
   else result=analyzeLocal(text);
   resetReview();source=text;items=result.items;dirty=false;truncated=Boolean(result.truncated);$("review-empty").hidden=true;$("review-toolbar").hidden=false;$("review-notice").hidden=false;$("review-notice").textContent=result.notice+(result.truncated?" Long request: only the first source segments were reviewed.":"");$("brief-empty").hidden=true;$("brief-content").hidden=false;$("generate").disabled=false;$("copy-brief").disabled=false;$("download").disabled=false;$("copy-questions").disabled=false;step(2);refresh();announce("input-status",items.length+" review items ready. Click a source quote to trace it.");$("review-title").focus({preventScroll:true});if(window.innerWidth<=680)$("review-panel").scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});$("mode-label").textContent=result.mode==="ai-assisted"?"AI + evidence review":"Local analysis";
 }catch{announce("input-status","Could not analyze this request. Please try again.",true);}finally{busy=false;for(const id of ["analyze","sample","sample-kind","reset"])$(id).disabled=false;$("request").readOnly=false;lockReviewControls();syncDraftControls();}
});
$("generate").addEventListener("click",()=>{if(busy||dirty||!items.length)return;if(draftGenerated&&!window.confirm("Regenerate and replace your edited draft?"))return;const output=makeBrief(items,source,{truncated});$("draft").value=output.text;$("output-area").hidden=false;draftGenerated=true;generatedRevision=reviewRevision;$("copy-brief").disabled=false;$("download").disabled=false;$("copy-questions").disabled=false;step(3);const list=$("checklist");list.replaceChildren();checks.clear();for(const i of output.deliverables){const label=el("label","check-label");const input=el("input");input.type="checkbox";input.addEventListener("change",()=>{if(generatedRevision!==reviewRevision||dirty){input.checked=checks.has(i.id);announce("output-status","Regenerate the brief before changing its checklist.",true);return;}
      input.checked?checks.add(i.id):checks.delete(i.id);
      $("deliverable-count").textContent=checks.size+"/"+output.deliverables.length;
      const old=(input.checked?"[ ] ":"[x] ")+i.value;
      const next=(input.checked?"[x] ":"[ ] ")+i.value;
      const lines=$("draft").value.split("\n"),positions=lines.map((v,n)=>v===old?n:-1).filter(n=>n>=0);
      if(positions.length===1){lines[positions[0]]=next;$("draft").value=lines.join("\n");}
      else { input.checked=!input.checked; if(input.checked)checks.add(i.id);else checks.delete(i.id);$("deliverable-count").textContent=checks.size+"/"+output.deliverables.length;announce("output-status","This checklist line was edited or duplicated in the draft. Adjust it manually or regenerate.",true); }updateClientPreview();});label.append(input,document.createTextNode(i.value));list.append(label);}if(!output.deliverables.length)list.append(el("p","mini-empty","No human-approved deliverables yet."));$("deliverable-count").textContent="0/"+output.deliverables.length;const qs=$("questions");qs.replaceChildren();for(const q of output.questions){const li=el("li",null,q.question);li.append(el("small",null,q.why));qs.append(li);}if(!output.questions.length)qs.append(el("li","mini-empty","No unresolved decision categories."));updateClientPreview();syncDraftControls();announce("output-status",truncated?"Partial draft generated. Split the request and review the remaining source before sharing.":"Draft generated. Edit or copy it. Unapproved items remain open.",truncated);$("draft").focus();$("draft").setSelectionRange(0,0);$("draft").scrollTop=0;});
async function copyText(text,label){if(dirty||busy||!draftGenerated||generatedRevision!==reviewRevision){announce("output-status","Regenerate the draft before exporting.",true);return;}try{await navigator.clipboard.writeText(text);announce("output-status",label+" copied.");}catch{ const ta=el("textarea");ta.value=text;document.body.append(ta);ta.select();let ok=false;try{ok=document.execCommand("copy");}catch{}ta.remove();if(ok)announce("output-status",label+" copied.");else announce("output-status","Copy blocked by browser. Select the draft text manually.",true);}}
$("copy-brief").addEventListener("click",()=>copyText($("draft").value,"Brief"));$("copy-questions").addEventListener("click",()=>copyText(questionsFor(items).map((q,n)=>(n+1)+". "+q.question).join("\n"),"Questions"));function downloadText(text,filename,label){if(dirty||busy||!draftGenerated||generatedRevision!==reviewRevision)return;const url=URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));const a=el("a");a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);announce("output-status",label+" file prepared.");}
$("download").addEventListener("click",()=>downloadText($("draft").value,"BriefReady-draft.txt","Draft"));
$("copy-client").addEventListener("click",()=>copyText($("client-draft").value,"Client brief"));
$("download-client").addEventListener("click",()=>downloadText($("client-draft").value,"BriefReady-client-brief.txt","Client brief"));
charCount();updateCounts();step(1);
