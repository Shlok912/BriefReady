import {test} from "node:test";
import assert from "node:assert/strict";
import {makeServer} from "../server.mjs";
async function withServer(opts,cb){
 const s=makeServer(opts);await new Promise((ok,fail)=>{s.on("error",fail);s.listen(0,"127.0.0.1",ok);});
 try{await cb("http://127.0.0.1:"+s.address().port);}finally{await new Promise(ok=>s.close(ok));}
}
const post=(url,data)=>fetch(url+"/api/analyze",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(data)});
test("server provides working static entry and local analysis; consent required",async()=>withServer({apiKey:""},async url=>{
 const home=await fetch(url);assert.equal(home.status,200);assert((await home.text()).includes("BriefReady"));assert(home.headers.get("content-security-policy").includes("object-src 'none'"));
 assert.equal((await (await fetch(url+"/api/config")).json()).aiAvailable,false);
 assert.equal((await post(url,{text:""})).status,400);
 assert.equal((await post(url,{text:"Build a website.",ai:true})).status,400);
 let r=await post(url,{text:"Build a website.",ai:true,consent:true});assert.equal((await r.json()).mode,"local");
 r=await post(url,{text:"Build a website."});assert.equal((await r.json()).items[0].evidence.quote,"Build a website.");
 assert.equal((await fetch(url+"/.env")).status,404);
}));
test("AI provider malformed or failed response yields local-only result",async()=>withServer({apiKey:"test-only-fake-key",fetcher:async()=>new Response("unavailable",{status:503})},async url=>{
 const r=await post(url,{text:"Build a website.",ai:true,consent:true});let data=await r.json();assert.equal(data.mode,"local");assert.match(data.notice,/local analysis/);
}));
test("AI mock validates exact evidence but doesn't mark it approved; provider only called with consent",async()=>{
 let calls=0;await withServer({apiKey:"test-only-fake-key",fetcher:async(_url,opts)=>{calls++;assert(opts.headers["x-goog-api-key"]);return Response.json({candidates:[{content:{parts:[{text:JSON.stringify([{status:"confirmed",value:"Website",evidence:{quote:"website",start:8,end:15}}])}]}}]});}},async url=>{
  await post(url,{text:"Build a website.",ai:true});assert.equal(calls,0);
  const r=await post(url,{text:"Build a website.",ai:true,consent:true});const out=await r.json();assert.equal(calls,1);assert.equal(out.mode,"ai-assisted");assert(out.items.every(i=>i.review==="pending"));
 });
});

test("malformed and cross-origin requests never reach provider",async()=>{
 let calls=0;
 await withServer({apiKey:"test-only-fake-key",fetcher:async()=>{calls++;return Response.json({candidates:[{content:{parts:[{text:"[]"}]}}]});}},async url=>{
  const payload=JSON.stringify({text:"Build a website.",ai:true,consent:true});
  const cases=[
   ["cross-origin",403,{"content-type":"application/json",origin:"https://untrusted.example"},payload],
   ["cross-site",403,{"content-type":"application/json","sec-fetch-site":"cross-site"},payload],
   ["opaque origin",403,{"content-type":"application/json",origin:"null"},payload],
   ["lookalike media type",415,{"content-type":"application/jsonx"},payload],
   ["non-UTF8 encoding",415,{"content-type":"application/json; charset=latin1"},payload],
   ["compressed body",415,{"content-type":"application/json","content-encoding":"gzip"},payload],
   ["malformed JSON",400,{"content-type":"application/json"},'{'],
   ["null",400,{"content-type":"application/json"},'null'],
   ["array",400,{"content-type":"application/json"},'[]'],
   ["invalid boolean",400,{"content-type":"application/json"},JSON.stringify({text:"Build a website.",ai:"true"})],
   ["unknown field",400,{"content-type":"application/json"},JSON.stringify({text:"Build a website.",unexpected:1})],
   ["invalid UTF8",400,{"content-type":"application/json"},Buffer.concat([Buffer.from('{"text":"Build a website '),Buffer.from([0xc3,0x28]),Buffer.from('"}')])],
   ["oversized",413,{"content-type":"application/json"},JSON.stringify({text:"x".repeat(80000)})],
   ["absent consent",400,{"content-type":"application/json"},JSON.stringify({text:"Build a website.",ai:true})],
  ];
  for(const [label,status,headers,body] of cases){
   const r=await fetch(url+"/api/analyze",{method:"POST",headers,body});assert.equal(r.status,status,label);await r.arrayBuffer();
  }
  assert.equal(calls,0);
  const local=await fetch(url+"/api/analyze",{method:"POST",headers:{"Content-Type":"Application/JSON; Charset=UTF-8",Origin:url},body:JSON.stringify({text:"Build a website."})});assert.equal(local.status,200);await local.arrayBuffer();
  assert.equal(calls,0);
  const valid=await fetch(url+"/api/analyze",{method:"POST",headers:{"Content-Type":"application/json",Origin:url},body:payload});assert.equal(valid.status,200);await valid.arrayBuffer();assert.equal(calls,1);
 });
});
test("method allowlist and static access contain no confidential files",async()=>withServer({apiKey:""},async url=>{
 for(const p of ["/.env","/.git/config","/server.mjs","/README.md","/tests/server.test.mjs"])assert.equal((await fetch(url+p)).status,404,p);
 const bad=await fetch(url+"/api/analyze");assert.equal(bad.status,405);assert.equal(bad.headers.get("allow"),"POST");
 const head=await fetch(url,{method:"HEAD"});assert.equal(head.status,200);assert.equal(await head.text(),"");
 for(const p of ["/","/api/config","/public/secret","/api/analyze"]){
  const r=await fetch(url+p);assert.equal(r.headers.get("x-content-type-options"),"nosniff");
  assert(r.headers.get("content-security-policy").includes("frame-ancestors 'none'"));
  assert.equal(r.headers.get("access-control-allow-origin"),null);
 }
}));
test("bounded provider reply falls back without accepting its content",async()=>withServer({apiKey:"test-only-fake-key",fetcher:async()=>new Response("x".repeat(300000))},async url=>{
 const r=await post(url,{text:"Build a website.",ai:true,consent:true});const data=await r.json();assert.equal(data.mode,"local");assert.match(data.notice,/local analysis/);
}));
test("independent server caps provider requests and allows local work when exhausted",async()=>{
 let calls=0;
 await withServer({apiKey:"test-only-fake-key",fetcher:async()=>{calls++;return Response.json({candidates:[{content:{parts:[{text:"[]"}]}}]});}},async url=>{
  for(let i=0;i<21;i++){const r=await post(url,{text:"Build a website.",ai:true,consent:true});const out=await r.json();assert.equal(out.mode,i<20?"ai-assisted":"local");}
  assert.equal(calls,20);
  const local=await post(url,{text:"Build a website."});assert.equal((await local.json()).mode,"local");
 });
});
