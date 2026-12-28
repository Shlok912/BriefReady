import {test} from "node:test";
import assert from "node:assert/strict";
import {analyzeLocal,makeBrief,questionsFor,evidenceMatches} from "../public/engine.mjs";
const approveStated=t=>{const a=analyzeLocal(t);assert(a.items.every(i=>i.review==="pending"));assert(a.items.every(i=>evidenceMatches(t,i)));return {a,items:a.items.map(i=>i.status==="confirmed"?{...i,review:"approved"}:i)};};
test("edited missing question wins across same-category source and generic questions",()=>{
 const text="Build a website. Need it ASAP.";
 const {a,items}=approveStated(text);const t=items.find(i=>i.id==="m-timeline");t.value="Can we launch before 15 May? Please confirm the date.";t.edited=true;
 const q=questionsFor(items).filter(i=>i.key==="timeline");
 assert.equal(q.length,1);assert.equal(q[0].question,t.value);
 assert(makeBrief(items,text).questions.some(x=>x.question===t.value));assert(makeBrief(items,text).text.includes("1. ")&&makeBrief(items,text).text.includes(t.value));
});
for(const text of ["Build a website. Budget is unknown.","Build a website. The budget is to be discussed.","Build a website. Budget is undecided."]){
 test("explicit unknown budget stays open: "+text,()=>{const {a,items}=approveStated(text);assert(a.items.some(i=>i.id==="m-budget"));assert(questionsFor(items).some(q=>q.key==="budget"));assert(a.items.find(i=>i.evidence?.quote.includes("budget",0)||i.evidence?.quote.includes("Budget",0)).status==="unclear");});
}
test("a decision on login is not a committed feature",()=>{
 const {items}=approveStated("We still need a decision on login.");assert.equal(makeBrief(items).deliverables.length,0);assert(questionsFor(items).some(q=>q.key==="deliverables"));
});
for(const [text,expected,forbidden] of [
 ["A website already exists. Need a mobile app.",["Need a mobile app"],["already exists"]],
 ["Our app is for students.",[],["Our app"]],
 ["The client sends brand assets. Build a site.",["Build a site"],["brand assets"]],
 ["The designer will handle the logo. Make a dashboard.",["Make a dashboard"],["handle the logo"]],
 ["We need a website, but the client will provide all content.",["We need a website"],["provide all content"]],
 ["No payment gateway, but include a contact form.",["include a contact form"],["No payment"]],
 ["Do not build a website, create a mobile app instead.",["create a mobile app"],["Do not build"]],
]){
 test("novel source scope: "+text,()=>{const {items}=approveStated(text);const d=makeBrief(items).deliverables.map(i=>i.value);for(const q of expected)assert(d.some(v=>v.includes(q)),d.join("|"));for(const q of forbidden)assert(!d.some(v=>v.includes(q)),d.join("|"));});
}
test("client questions do not echo credentials or instruction-like content",()=>{
 const text="Password: fake-credential-123. Build a website.";const {items}=approveStated(text);
 assert(!questionsFor(items).map(q=>q.question).join("\n").includes("fake-credential-123"));assert(makeBrief(items,text).text.includes("WARNING: Potential sensitive"));
});
test("truncation is explicitly included in exported report",()=>{
 const text=Array.from({length:100},(_,n)=>"Add page "+(n+1)+".").join(" ");const {a,items}=approveStated(text);assert(a.truncated);assert(makeBrief(items,text,{truncated:a.truncated}).text.includes("WARNING: Partial review"));
});
