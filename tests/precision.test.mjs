import test from "node:test";
import assert from "node:assert/strict";
import {fixtures} from "./precision-fixtures.mjs";
import {analyzeLocal,evidenceMatches,makeBrief,mergeModelProposals} from "../public/engine.mjs";
for(const [name,input,expected,forbidden] of fixtures)test("scope regression: "+name,()=>{
 const result=analyzeLocal(input);
 assert(result.items.every(i=>evidenceMatches(input,i)));
 assert(result.items.every(i=>i.review==="pending"));
 assert.equal(makeBrief(result.items).deliverables.length,0);
 result.items.filter(i=>i.status==="confirmed").forEach(i=>i.review="approved");
 const d=makeBrief(result.items).deliverables.map(i=>i.value.toLowerCase());
 for(const target of expected)assert(d.some(x=>x.includes(target.toLowerCase())), "Missing: "+target);
 for(const target of forbidden)assert(!d.some(x=>x.includes(target.toLowerCase())), "Leaked: "+target);
});
test("background and budget product references do not silently satisfy scope",()=>{
 const x=analyzeLocal("Our existing dashboard is broken. The budget for the dashboard is ₹10,000.");
 for(const key of ["goal","deliverables","scope"])assert(x.items.some(i=>i.status==="missing"&&i.keys.includes(key)),key);
 const approved=x.items.filter(i=>i.status==="confirmed"); approved.forEach(i=>i.review="approved");
 const draft=makeBrief(x.items);
 assert(draft.text.includes("CLIENT INPUTS / BACKGROUND"));
 assert(draft.text.includes("Our existing dashboard is broken."));
 assert(!draft.deliverables.length);
});
test("partial model evidence cannot evade containing context or negation",()=>{
 const source="Our existing dashboard is broken. No online payments. The budget for website is ₹5000.";
 const propose=quote=>({status:"confirmed",value:"Build "+quote,evidence:{quote,start:source.indexOf(quote),end:source.indexOf(quote)+quote.length}});
 const r=mergeModelProposals(source,["dashboard","online payments","website"].map(propose));
 const model=r.items.filter(i=>i.origin==="ai");
 assert.equal(model.length,3);
 for(const i of model){assert.equal(i.status,"unclear");assert.equal(i.review,"pending");i.status="confirmed";i.review="approved";i.edited=true;}
 assert.equal(makeBrief(r.items).deliverables.length,0);
});
test("plain-language visual preference question is specific",()=>{
 const b=makeBrief(analyzeLocal("Build a modern website.").items);
 assert(b.questions.some(q=>q.question.includes("visual style")));
});
test("explicit scheduling deliverable is a checklist item",()=>{
 const a=analyzeLocal("Add a calendar.");
 a.items.find(i=>i.evidence).review="approved";
 assert.equal(makeBrief(a.items).deliverables[0]?.value,"Add a calendar.");
});
