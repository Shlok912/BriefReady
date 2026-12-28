import {test} from "node:test";
import assert from "node:assert/strict";
import {novelFixtures} from "./novel-fixtures.mjs";
import {analyzeLocal,evidenceMatches,makeBrief,makeClientBrief} from "../public/engine.mjs";
test("new synthetic phrase regressions preserve reviewed scope and open decisions",()=>{
 for(const [name,source,expected,forbidden,open] of novelFixtures){
  const a=analyzeLocal(source);assert(a.items.every(i=>evidenceMatches(source,i)),name);
  assert.equal(makeBrief(a.items).confirmed,0,name);
  const reviewed=a.items.map(i=>i.status==="confirmed"?{...i,review:"approved"}:i);
  const b=makeBrief(reviewed,source),c=makeClientBrief(reviewed);
  const vals=b.deliverables.map(i=>i.value),has=q=>vals.some(v=>v.toLowerCase().includes(q.toLowerCase()));
  assert.deepEqual(vals,c.deliverables.map(i=>i.value),name);
  for(const q of expected)assert(has(q),name+" missing "+q);
  for(const q of forbidden)assert(!has(q),name+" leaked "+q);
  for(const k of open)assert(b.questions.some(q=>q.key===k),name+" missing question "+k);
 }
});
test("conditional scope retains its whole exact clause and isn't auto-stated",()=>{
 const source="If we secure approval, we will add booking. Build a site.";
 const a=analyzeLocal(source);
 const clause=a.items.find(i=>i.evidence?.quote.includes("we will add booking"));
 assert(clause);assert.equal(clause.evidence.quote,"If we secure approval, we will add booking.");
 assert.equal(clause.status,"unclear");assert(evidenceMatches(source,clause));
 assert(a.items.some(i=>i.evidence?.quote==="Build a site."&&i.status==="confirmed"));
});
