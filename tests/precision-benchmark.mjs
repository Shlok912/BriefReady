import {fixtures} from "./precision-fixtures.mjs";
import {analyzeLocal,evidenceMatches,makeBrief} from "../public/engine.mjs";
import {writeFileSync} from "node:fs";
const results=[];let wanted=0,found=0,forbidden=0,violations=0,quotes=0,valid=0,auto=0;
const count=process.argv.includes("--original")?34:fixtures.length;
for(const [name,input,expected,excluded] of fixtures.slice(0,count)){
 const a=analyzeLocal(input);
 const evidence=a.items.filter(i=>i.evidence);
 quotes+=evidence.length;valid+=evidence.filter(i=>evidenceMatches(input,i)).length;
 auto+=makeBrief(a.items).confirmed;
 // Simulate a reviewer accepting EVERY stated candidate to probe the safeguards.
 // This is not the actual UI (it requires explicit individual actions).
 a.items.filter(i=>i.status==="confirmed").forEach(i=>{i.review="approved";});
 const d=makeBrief(a.items).deliverables.map(i=>i.value);
 const has=s=>d.some(v=>v.toLowerCase().includes(s.toLowerCase()));
 const missed=expected.filter(x=>!has(x)),wrong=excluded.filter(has);
 wanted+=expected.length;found+=expected.length-missed.length;
 forbidden+=excluded.length;violations+=wrong.length;
 results.push({name,input,expected,excluded,deliverables:d,missed,wrong});
}
const summary={fixtures:count,labelledPositiveTargets:wanted,positiveTargetsFound:found,labelledForbiddenTargets:forbidden,forbiddenTargetsLeaked:violations,exactQuotes:valid,totalQuotes:quotes,automaticApprovals:auto,note:"Hand-labelled synthetic examples, targeted coverage only. Simulated reviewer approves every stated candidate. Not an estimate of population accuracy. The post-fix fixture set is regression data, not independent evaluation."};
console.log(JSON.stringify(summary,null,2));for(const r of results.filter(x=>x.missed.length||x.wrong.length))console.log(r.name, "MISSED",r.missed,"WRONG",r.wrong);
const output=process.argv[2]||"docs/precision-results.json";
writeFileSync(output,JSON.stringify({summary,results},null,2)+"\n");
