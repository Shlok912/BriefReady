import test from "node:test";
import assert from "node:assert/strict";
import {analyzeLocal,canConfirmExclusion,makeBrief,makeClientBrief} from "../public/engine.mjs";
test("clear verbatim exclusions need explicit human action and stay out of deliverables",()=>{
 for(const source of ["No online payments.","Need a website without online payments.","Exclude chat.","Do not include invoices."]){
  const a=analyzeLocal(source);const item=a.items.find(i=>canConfirmExclusion(i,source));
  assert(item,source);assert.equal(item.review,"pending");assert.equal(makeBrief(a.items).confirmed,0);
  item.status="confirmed";item.review="approved";assert.equal(makeBrief(a.items).confirmed,1);
  const draft=makeBrief(a.items,source);const client=makeClientBrief(a.items);
  assert(draft.text.includes(item.value+" [constraint / exclusion]"));assert(client.text.includes(item.value+" [constraint / exclusion]"));
  assert(!draft.deliverables.some(i=>i.id===item.id));assert(!client.deliverables.some(i=>i.id===item.id));
 }
});
test("quick confirmation rejects uncertain, sensitive, AI, edited and mismatching quotes",()=>{
 for(const source of ["No online payments?","No online payments unless needed.","No online payments yet.","No budget agreed.","No deadline confirmed.","No API key.","No idea.","No online payments, but maybe later.","No online payments and add login.","No login for guests."]){
  assert(!analyzeLocal(source).items.some(i=>canConfirmExclusion(i,source)),source);
 }
 const source="No online payments.";
 const item=analyzeLocal(source).items[0];
 assert(!canConfirmExclusion(item,"No payments."));
 assert(!canConfirmExclusion({...item,value:"No payments."},source));
 assert(!canConfirmExclusion({...item,origin:"ai"},source));
 assert(!canConfirmExclusion({...item,review:"rejected"},source));
});
