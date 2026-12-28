import {novelFixtures} from "./novel-fixtures.mjs";
import {analyzeLocal,evidenceMatches,makeBrief,makeClientBrief} from "../public/engine.mjs";
import {writeFileSync} from "node:fs";
const results=[];
for(const [name,input,expected,forbidden,criticalOpen] of novelFixtures){
 const a=analyzeLocal(input);
 const initialApproved=makeBrief(a.items).confirmed;
 const quoteTotal=a.items.filter(i=>i.evidence).length;
 const quoteExact=a.items.filter(i=>i.evidence&&evidenceMatches(input,i)).length;
 const simulated=a.items.map(i=>i.status==="confirmed"?{...i,review:"approved"}:i);
 const internal=makeBrief(simulated,input),client=makeClientBrief(simulated);
 const scope=internal.deliverables.map(i=>i.value);
 const has=q=>scope.some(v=>v.toLowerCase().includes(q.toLowerCase()));
 const missing=expected.filter(q=>!has(q)),leaked=forbidden.filter(has);
 const openKeys=new Set(internal.questions.map(q=>q.key));
 const omittedOpen=criticalOpen.filter(q=>!openKeys.has(q));
 results.push({name,input,expected,forbidden,criticalOpen,scope,missing,leaked,omittedOpen,quoteTotal,quoteExact,initialApproved,exportProjectionMatches:JSON.stringify(scope)===JSON.stringify(client.deliverables.map(i=>i.value))});
}
const sum=f=>results.reduce((a,r)=>a+f(r),0);
const summary={fixtures:results.length,positiveTargets:sum(r=>r.expected.length),positiveFound:sum(r=>r.expected.length-r.missing.length),forbiddenTargets:sum(r=>r.forbidden.length),forbiddenLeaked:sum(r=>r.leaked.length),openTargets:sum(r=>r.criticalOpen.length),openTargetsFound:sum(r=>r.criticalOpen.length-r.omittedOpen.length),quoteTotal:sum(r=>r.quoteTotal),quoteExact:sum(r=>r.quoteExact),automaticApprovals:sum(r=>r.initialApproved),matchingProjections:sum(r=>Number(r.exportProjectionMatches)),note:"Synthetic targeted labels authored before changes, simulated unsafe reviewer accepts each stated candidate; not semantic population accuracy or real user impact."};
const dest=process.argv[2]||"docs/novel-results.json";
writeFileSync(dest,JSON.stringify({summary,results},null,2)+"\n");
console.log(JSON.stringify(summary,null,2));
for(const r of results.filter(r=>r.missing.length||r.leaked.length||r.omittedOpen.length))console.log(r.name,"missed",r.missing,"leaked",r.leaked,"missing open",r.omittedOpen);
