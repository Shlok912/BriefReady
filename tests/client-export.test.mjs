import {test} from "node:test";
import assert from "node:assert/strict";
import {analyzeLocal,makeBrief,makeClientBrief} from "../public/engine.mjs";
test("client projection omits evidence appendix, raw unresolved text and private strings; full report stays intact",()=>{
 const text="Build a website. Client will send brand assets. No payments. Maybe include internal-observation-only. Password: fake-secret-4242.";
 const a=analyzeLocal(text);
 for(const i of a.items){if(i.status==="confirmed")i.review="approved";if(i.evidence?.quote==="No payments."){i.status="confirmed";i.review="approved";}}
 const client=makeClientBrief(a.items),full=makeBrief(a.items,text);
 assert(client.text.includes("Build a website."));assert(client.text.includes("Client will send brand assets."));
 assert(client.text.includes("No payments. [constraint / exclusion]"));
 assert(!client.text.includes("fake-secret-4242"));assert(!client.text.includes("internal-observation-only"));
 assert(!client.text.includes("SOURCE EVIDENCE"));assert(!client.text.includes("ORIGINAL REQUEST"));assert(full.text.includes(text)&&full.text.includes("SOURCE EVIDENCE"));
 assert.equal(client.deliverables.length,1);
});
test("reviewed sensitive text is withheld from client projection, without suppressing safe reviewed facts",()=>{
 const text="Build an app. Password: fake-secret-1234.";
 const {items}=analyzeLocal(text);for(const i of items.filter(i=>i.evidence)){i.status="confirmed";i.review="approved";}
 const client=makeClientBrief(items);
 assert(client.text.includes("Build an app"));assert.equal(client.withheld,1);assert(!client.text.includes("fake-secret-1234"));assert(client.text.includes("need private review"));
});
test("client checklist reflects reviewed checks and partial warning; edited questions preserved",()=>{
 const {items}=analyzeLocal("Build a website. Need it ASAP.");
 const goal=items.find(i=>i.status==="confirmed");goal.review="approved";
 const t=items.find(i=>i.id==="m-timeline");t.edited=true;t.value="What is the preferred launch date?";
 const c=makeClientBrief(items,{truncated:true,checkedIds:new Set([goal.id])});
 assert(c.text.includes("[x] Build a website."));assert(c.text.includes("PARTIAL REVIEW"));
 assert.equal(c.questions.filter(q=>q.key==="timeline").length,1);assert(c.text.includes(t.value));
});
test("client brief never forwards unspecified raw 'other' phrasing",()=>{
 const {items}=analyzeLocal("Maybe retain the private-observation marker.");
 const out=makeClientBrief(items);assert(!out.text.includes("private-observation"));assert(out.text.includes("remaining requirement needs clarification"));
});
