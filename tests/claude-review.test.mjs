import {test} from "node:test";
import assert from "node:assert/strict";
import {analyzeLocal,evidenceMatches,makeBrief,makeClientBrief,reviewSafety} from "../public/engine.mjs";
const approved=source=>analyzeLocal(source).items.map(i=>i.evidence?{...i,status:"confirmed",review:"approved"}:i);
test("positive password reset and emphasis idioms are not scope exclusions",()=>{
 for(const [source,needle] of [
  ["Build a website with login and password reset.","password reset"],
  ["Don't forget to add a contact form.","contact form"],
  ["Do not forget to add a contact form.","contact form"],
  ["Not only a website but also a mobile app.","mobile app"]
 ]){
  const a=analyzeLocal(source);assert(a.items.every(i=>evidenceMatches(source,i)));assert.equal(makeBrief(a.items).confirmed,0);
  const r=approved(source);assert(makeBrief(r).deliverables.some(i=>i.value.includes(needle)),source);
  assert(makeClientBrief(r).deliverables.some(i=>i.value.includes(needle)),source);
 }
});
test("reviewed safety classification may not turn genuine original exclusions into positive commitments",()=>{
 assert.deepEqual(reviewSafety("Add a payment screen","No payments."),{excluded:true,sensitive:false});
 assert.deepEqual(reviewSafety("Build a contact form","Don't forget to add a contact form."),{excluded:false,sensitive:false});
 assert.deepEqual(reviewSafety("Build login","Build login and password reset."),{excluded:false,sensitive:false});
 assert.deepEqual(reviewSafety("Redacted locally","Our api_key is FAKE_PLACEHOLDER."),{excluded:false,sensitive:true});
});
test("currency and month-first conflict warnings cover common Indian request variants",()=>{
 for(const source of ["Budget Rs 20000. Budget Rs 50000.","Budget Rs. 20000. Budget Rs. 50000.","Budget 20k. Budget 50k.","Launch date March 5. Launch date March 20.","Budget ₹20,000, then ₹50,000."]){
  const a=analyzeLocal(source);assert(a.items.filter(i=>i.evidence).every(i=>i.status==="unclear"),source);assert(a.items.some(i=>i.reason.includes("More than one")),source);
 }
 // Equivalent spellings should not be a spurious conflict.
 for(const source of ["Budget ₹20,000. Budget Rs 20000.","Budget 20k. Budget ₹20,000.","Launch date March 5. Launch date 5 March."]){
  assert(!analyzeLocal(source).items.some(i=>i.reason.includes("More than one")),source);
 }
});
test("credential values and contact details cannot enter client projection after force approval",()=>{
 const source="Build a portal. Our api_key is sk-FAKE_PLACEHOLDER. Contact example@example.invalid. Phone +91 99999 00000.";
 const r=approved(source),b=makeClientBrief(r);
 assert(b.text.includes("Build a portal."));assert.equal(b.withheld,3);
 for(const token of ["FAKE_PLACEHOLDER","example@example.invalid","99999 00000"])assert(!b.text.includes(token),token);
 assert(!makeBrief(r,source).deliverables.some(i=>i.sensitive));
});
test("real exclusions remain excluded and synthetic near-empty or run-on requests remain conservative",()=>{
 for(const source of ["No online payments.","Don't add login."])assert.equal(makeBrief(approved(source)).deliverables.length,0,source);
 for(const source of ["idk maybe an app???","Need a fast MVP by Friday, also enterprise SSO, SAP sync, SOC2, and 'make it pop'—budget is flexible, actually $500."]){
  let r=analyzeLocal(source);assert.equal(makeBrief(r.items).confirmed,0);assert(r.items.some(i=>i.status==="unclear"));assert(r.items.every(i=>evidenceMatches(source,i)));
 }
});
