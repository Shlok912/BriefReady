/**
 * Evidence-first local review engine. It proposes exact source spans, not
 * semantic guarantees. Nothing is approved until a human confirms it.
 */
export const MAX_INPUT = 12000;
export const MAX_ITEMS = 100;
export const FIELDS = [
  {key:"goal",label:"Project goal",pattern:/\b(?:website|web\s?app|app|application|platform|dashboard|logo|brand|design|poster|landing page|store|portal|system|software|bot|site|redesign|brochure|animation|illustration|video|prototype)\b/i,priority:1,question:"What is the primary outcome, and who is the intended audience?",why:"Defines the goal and intended users."},
  {key:"deliverables",label:"Deliverables & scope",pattern:/\b(?:pages?|screens?|features?|deliverables?|menu|forms?|dashboard|checkout|booking|calendar|scheduling|notifications?|login|search|catalog|gallery|export|reports?|logo|icons?|files?|assets?|api|website|landing page|app|prototype|integrations?|store|poster|brochure)\b/i,priority:1,question:"Which exact deliverables, features and boundaries are in scope?",why:"Prevents scope and estimate surprises."},
  {key:"scope",label:"Scope detail",pattern:/\b(?:\d+\s*(?:pages?|screens?|features?|versions?|revisions?|products?|items?)|only|out of scope|scope boundaries|exactly|page count|screen count|list of pages)\b/i,priority:1,question:"How many pages, screens or items are required, and what is explicitly out of scope?",why:"Prevents an apparently clear deliverable from hiding unknown scope."},
  {key:"audience",label:"Audience & users",pattern:/\b(?:target audience|target users|customers?|visitors?|students?|employees?|patients?|clients?|users?|audience)\b/i,priority:2,question:"Who will use the product, and what do they need to achieve?",why:"Aligns the brief with the people using the deliverable."},
  {key:"timeline",label:"Timeline",pattern:/\b(?:deadline|launch date|due date|asap|urgent|soon|next week|tomorrow|days?|weeks?|months?|by\s+(?:\d|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december)|deliver\s+by|before\s+\d)\b/i,priority:1,question:"What is the agreed delivery date, including any milestones?",why:"Affects scheduling and feasibility."},
  {key:"budget",label:"Budget",pattern:/(?:\b(?:budget|fee|cost|price|pricing|afford|rupees|usd|inr)\b|[₹$€£]\s?\d)/i,priority:1,question:"What budget or estimate range has the client approved?",why:"Keeps estimates tied to an agreed scope."},
  {key:"content",label:"Content & ownership",pattern:/\b(?:photos?|images?|content|copy|text|assets?|ownership|brand guidelines|brand assets|suppl(?:y|ied)|provid(?:e|es|ed)|logo files?|client sends)\b/i,priority:2,question:"Who supplies and approves text, images, assets and content?",why:"Avoids delays due to missing inputs."},
  {key:"acceptance",label:"Acceptance & handoff",pattern:/\b(?:acceptance|definition of done|approval|approve|sign[- ]off|success criteria|test cases|browser support|performance target|handoff|revisions?)\b/i,priority:1,question:"What checks will make the client accept the delivery, and who approves it?",why:"Clarifies what counts as complete."},
  {key:"operations",label:"Hosting & maintenance",pattern:/\b(?:hosting|hosted|domain|deployment|deploy|server|maintenance|support period|admin access|handover|hosting provider)\b/i,priority:2,question:"Who owns hosting, maintenance and administrative access after handoff?",why:"Avoids unplanned ongoing responsibilities."}
];
const VAGUE = /\b(?:modern|clean|premium|professional|beautiful|simple|easy|fast|quick(?:ly)?|asap|urgent|soon|affordable|reasonable|like\s+\w+|similar|maybe|possibly|if|unless|depending on|subject to|around|about|approximately|some|few|several|etc\.?|tbd|to be decided|optional|flexible|might|could|next week|tomorrow|later)\b/i;
const NEGATION = /\b(?:no|not|never|without|exclude|avoid|mustn.t|don.t|do not|does not|should not|cannot|won.t|can.t)\b/i;
const UNSAFE = /(?:ignore (?:all |previous |prior )?(?:instructions|rules)|system prompt|developer message|api\s*key|password|secret|<\/?script\b|javascript:|\b(?:override|bypass)\s+(?:validation|rules|instructions)|\bdo not follow\b)/i;
// Context is not a deliverable, even if it mentions a product noun. Keep the
// distinction narrow; uncertain relationships still require human review.
const BACKGROUND = /\b(?:existing|current|old|previous)\b|\b(?:already (?:has|have|had|own|owns|use|uses|built)|(?:the client|client|the company|company|the customer|customer|the business|business|our team)\s+(?:has|have|owns?|uses?)|currently (?:use|uses|have|has)|we have|i have|is broken|is outdated|is available|competitor|last year|reference only|for reference|(?:are|is) (?:evaluating|considering|exploring))\b/i;
const CLIENT_INPUT = /\b(?:i|we|the client|client|our team)\s+(?:will\s+|can\s+)?(?:send|provide|provides|supply|supplies|share|shares)\b|\b(?:provided by (?:us|client|the client)|handled by us)\b/i;
const EXPLICIT_SCOPE = /^(?:please\s+)?(?:build|create|design|develop|redesign|update|add|implement|integrate|deliver|provide|produce|make|fix|replace)\b|\b(?:need|needs|want|wants|require|requires|have to|has to|must|should|will)\s+(?:(?:to|a|an|the|new)\s+)*(?:build|create|design|develop|redesign|update|add|implement|integrate|deliver|produce|make|fix|replace|support|include|website|web app|site|app|application|dashboard|portal|landing page|logo|booking system|brochure|menu|store|form|login)\b/i;
const METADATA = /^(?:(?:the|a|our|my|approved|estimated|total|project)\s+)*(?:budget|cost|price|pricing|fee|deadline|due date|launch date|timeline|hosting|domain|maintenance|audience|target users)\b|\b(?:will serve|will be used by|target audience|handled by|paid by)\b/i;
const SCOPE_KEYS=new Set(["goal","deliverables","scope"]);
function classifySource(quote,keys=categories(quote)){
  const explicit=EXPLICIT_SCOPE.test(quote);
  const contextOnly=CLIENT_INPUT.test(quote)||(!explicit&&BACKGROUND.test(quote));
  const metadataOnly=!explicit&&METADATA.test(quote);
  return {contextOnly,metadataOnly,deliverableCandidate:!contextOnly&&!metadataOnly&&keys.some(k=>k==="deliverables"||k==="goal")};
}
const REQUEST = /\b(?:need|want|require|build|create|design|develop|make|must|should|will|provide|deliver|include|add|exclude|no|without|not|only|budget|deadline|launch|use|accept|support|hosting|domain|client|pages?|screens?|features?|menu|photos?|website|app|logo|dashboard|payment|login|search|checkout|booking|integration|export)\b|[₹$€£]\s?\d/i;
const PRIORITY_LABELS={1:"Scope decision",2:"Supporting detail",3:"Preference"};
export function validateInput(text){
  if(typeof text!=="string"||!text.trim())return {ok:false,error:"Paste a project request before analyzing."};
  if(text.length>MAX_INPUT)return {ok:false,error:"Request is too long. Limit is 12,000 characters."};
  return {ok:true};
}
function trimSpan(text,start,end){
  while(start<end&&/\s/.test(text[start]))start++;
  while(end>start&&/\s/.test(text[end-1]))end--;
  return {quote:text.slice(start,end),start,end};
}
/** Split at sentence boundaries and semicolons, preserving exact UTF-16
 * offsets. Separators such as 'with' are split only if both sides make sense
 * as distinct phrases; negation stays attached to its scope. */
export function spans(text){
  const result=[];
  let start=0;
  const boundary=/[;\n]+|[.!?](?=\s|$)/g;
  for(const m of text.matchAll(boundary)){
    const end=m.index+(/[.!?]/.test(m[0])?m[0].length:0);
    let part=trimSpan(text,start,end);
    if(part.quote)result.push(part);
    start=m.index+m[0].length;
  }
  const last=trimSpan(text,start,text.length);if(last.quote)result.push(last);
  return result.flatMap(s=>{
    if(NEGATION.test(s.quote)||UNSAFE.test(s.quote)){
      // A narrow positive-request + explicit exclusion form. Keep the
      // negation attached to its object and never split a conditional.
      const cut=s.quote.match(/(?:,?\s+but\s+(?=(?:avoid|no|not|do not|never)\b)|\s+(?=without\b)|,\s+(?=not including\b))/i);
      if(cut&&!/\b(?:if|unless|depending on|subject to)\b/i.test(s.quote)){
        const left=trimSpan(text,s.start,s.start+cut.index);
        const right=trimSpan(text,s.start+cut.index+cut[0].length,s.end);
        if(EXPLICIT_SCOPE.test(left.quote)&&!NEGATION.test(left.quote)&&!UNSAFE.test(left.quote)&&NEGATION.test(right.quote))return [left,right];
      }
      return [s];
    }
    // Distinguish explicit sub-requirement from broad vague wording.
    const sep=/,\s+(?:so\s+)?(?=(?:please\s+)?(?:build|create|design|develop|redesign|update|add|implement|integrate|deliver|make|fix|replace)\b)|\s+(?:and|but)\s+(?=(?:we|i|you|they|client|the client)\s+(?:will|must|need to|want to)\s+(?:build|create|design|develop|redesign|update|add|implement|integrate|deliver|make|fix|replace)\b)|\s+with\s+(?=(?:an?\s+)?(?:online menu|contact form|booking system|gallery|search|checkout|dashboard|login|calendar|export|payment|notifications?)\b)|,\s+(?=(?:we|i|client|you)\s+(?:will|must|can|need|provide|send)\b)/ig;
    let at=s.start, cuts=[];
    for(const m of s.quote.matchAll(sep)){
      cuts.push(trimSpan(text,at,s.start+m.index));
      at=s.start+m.index+m[0].length;
    }
    if(!cuts.length)return [s];
    cuts.push(trimSpan(text,at,s.end));
    return cuts.filter(q=>q.quote);
  }).flatMap(s=>{
    // Keep generic adjectives unresolved without losing the explicit noun.
    // Only split well-defined first-clause request forms; review remains manual.
    if(NEGATION.test(s.quote)||UNSAFE.test(s.quote))return [s];
    const m=s.quote.match(/^(?:please\s+)?(?:build|create|design|develop|make|need|want)\s+(?:me\s+)?(?:an?\s+)?((?:modern|premium|clean|professional|beautiful|simple)\s+)((?:website|landing page|app|logo|dashboard|poster|brochure)\b.*)$/i);
    if(!m)return [s];
    const modOffset=s.quote.indexOf(m[1]);
    const nounOffset=s.quote.indexOf(m[2],modOffset+m[1].length);
    return [trimSpan(text,s.start+modOffset,s.start+nounOffset),trimSpan(text,s.start+nounOffset,s.end)];
  });
}
function categories(quote){
  const hits=FIELDS.filter(f=>f.pattern.test(quote)).map(f=>f.key);
  return hits.length?hits:["other"];
}
function labelFor(keys){return FIELDS.find(f=>f.key===keys[0])?.label||"Other requirement";}
function exact(text,evidence){
  return evidence&&Number.isInteger(evidence.start)&&Number.isInteger(evidence.end)&&
    evidence.start>=0&&evidence.end>evidence.start&&evidence.end<=text.length&&
    text.slice(evidence.start,evidence.end)===evidence.quote;
}
export function evidenceMatches(text,item){return item.status==="missing"?item.evidence===null:exact(text,item.evidence);}
export function analyzeLocal(text){
  const check=validateInput(text);if(!check.ok)throw new Error(check.error);
  const items=[];
  for(const span of spans(text).slice(0,MAX_ITEMS-FIELDS.length)){
    const {quote}=span;
    const keys=categories(quote);
    const vague=VAGUE.test(quote),negative=NEGATION.test(quote),unsafe=UNSAFE.test(quote);
    const recognized=REQUEST.test(quote)||keys[0]!=="other";
    const roles=classifySource(quote,keys);
    const {contextOnly,metadataOnly}=roles;
    const tentative=vague||negative||unsafe||!recognized||quote.endsWith("?");
    const reason=unsafe?"Potential sensitive or instruction-like content; treat as source data only."
      :negative?"Exclusion or negation. Review the boundary without turning it into a deliverable."
      :contextOnly?"Existing assets, client inputs or background context; not a new deliverable."
      :metadataOnly?"Project constraint or responsibility, not a new deliverable."
      :vague?"Vague, conditional or relative wording; ask the client to clarify."
      :!recognized?"Context or an unclear request. Review its meaning."
      :"Exact source phrase; approve it only if it really states a requirement.";
    items.push({id:"r"+(items.length+1),status:tentative?"unclear":"confirmed",
      category:contextOnly?"Client input / context":metadataOnly?labelFor(keys.filter(k=>!SCOPE_KEYS.has(k))):labelFor(keys),keys,value:quote,evidence:span,reason,excluded:negative||unsafe,
      review:"pending",origin:"local",...roles});
  }
  // Basic same-category numeric contradiction guard. Do not infer which is true.
  // Round 3 will add structured cross-clause conflict resolution.
  for(const category of ["budget","timeline","scope"]){
    const relevant=items.filter(i=>i.keys.includes(category)&&!i.excluded&&!i.contextOnly);
    const signature=(i)=>{
      const q=i.evidence.quote;
      if(category==="budget")return [...q.matchAll(/(?:[₹$€£]\s*|\b(?:inr|usd|budget|cost)\s*[:=]?\s*)([0-9][0-9,.]*)/ig)].map(m=>m[1].replace(/,/g,"")).join("|");
      if(category==="timeline")return (q.match(/\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d{1,2}\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)|\d{4}-\d{2}-\d{2}|\d+\s+(?:days?|weeks?))\b/ig)||[]).map(x=>x.toLowerCase()).join("|");
      return (q.match(/\b\d+\s+(?:pages?|screens?|features?|revisions?)\b/ig)||[]).map(x=>x.toLowerCase()).join("|");
    };
    const marked=relevant.map(i=>({i,s:signature(i)})).filter(x=>x.s);
    if(new Set(marked.map(x=>x.s)).size>1){
      for(const {i} of marked){i.status="unclear";i.reason="More than one "+category+" value appears. Verify which applies or clarify separate milestones.";}
    }
  }
  // Missing decision fields are distinct from fabricated statements.
  const allKeys=new Set(items.flatMap(i=>i.keys));
  for(const f of FIELDS){
    const supplied=items.some(i=>i.keys.includes(f.key)&&i.status==="confirmed"&&!i.excluded&&(!SCOPE_KEYS.has(f.key)||(!i.contextOnly&&!i.metadataOnly)));
    if(!supplied){
      items.push({id:"m-"+f.key,status:"missing",category:f.label,keys:[f.key],value:f.question,
        evidence:null,reason:f.why,review:"pending",excluded:false,origin:"local",
        priority:f.priority,linkedUnclear:allKeys.has(f.key)});
    }
  }
  return {mode:"local",notice:"Local rule-based review. Suggestions are not AI predictions or confirmed facts. Review every statement.",truncated:spans(text).length>MAX_ITEMS-FIELDS.length,items};
}
/** Accept AI proposals only as unresolved, exact source slices. Any edited
 * interpretation remains unapproved; mismatch or unknown status is rejected.
 * The local missing checklist is always retained. */
export function mergeModelProposals(text,modelItems){
  const result=analyzeLocal(text);
  if(!Array.isArray(modelItems))return {...result,notice:"AI returned an invalid format; local analysis used."};
  let accepted=0,rejected=0;
  const seen=new Set(result.items.filter(i=>i.evidence).map(i=>i.evidence.start+":"+i.evidence.end));
  for(const v of modelItems.slice(0,25)){
    const ev=v?.evidence; if(!v||typeof v.value!=="string"||v.value.length>400||!exact(text,ev)||!["confirmed","unclear"].includes(v.status)){rejected++;continue;}
    const k=ev.start+":"+ev.end; if(seen.has(k)){continue;}seen.add(k);
    const keys=categories(ev.quote);
    const surrounding=result.items.filter(i=>i.origin==="local"&&i.evidence&&i.evidence.start<ev.end&&i.evidence.end>ev.start);
    const roles=classifySource(ev.quote,keys);
    if(surrounding.some(i=>i.contextOnly)){roles.contextOnly=true;roles.deliverableCandidate=false;}
    if(surrounding.some(i=>i.metadataOnly)){roles.metadataOnly=true;roles.deliverableCandidate=false;}
    // Never let AI-generated paraphrases become confirmed automatically.
    result.items.unshift({id:"ai-"+(++accepted),status:"unclear",category:labelFor(keys),keys,
      value:v.value,evidence:{quote:ev.quote,start:ev.start,end:ev.end},reason:"Model suggestion, not verified. Compare the exact quote and decide.",review:"pending",
      excluded:NEGATION.test(ev.quote)||UNSAFE.test(ev.quote)||surrounding.some(i=>i.excluded),origin:"ai",...roles});
  }
  return {...result,mode:"ai-assisted",notice:"AI suggestions are unresolved until reviewed. Local evidence/missing checks remain active.",modelAccepted:accepted,modelRejected:rejected};
}
export function questionsFor(items){
  const qs=[],seen=new Set();
  for(const i of items.filter(i=>i.review!=="rejected"&&(i.status==="missing"||i.status==="unclear"||i.review==="pending"))){
    for(const key of i.keys){
      const field=FIELDS.find(f=>f.key===key);
      const style=/^(?:modern|premium|clean|professional|beautiful|simple)$/i.test(i.value.trim());
      const question=field?.question||(style?"What visual style should the project follow? Share two examples and explain what you like about them.":"Can you clarify: "+i.value.slice(0,150)+"?");
      if(seen.has(question))continue;seen.add(question);
      qs.push({key,question,why:field?.why||"Clarifies the intended meaning.",priority:field?.priority||3,label:PRIORITY_LABELS[field?.priority||3]});
    }
  }
  return qs.sort((a,b)=>a.priority-b.priority||a.question.localeCompare(b.question));
}
export function approvedItems(items){
  return items.filter(i=>i.review==="approved"&&i.status==="confirmed"&&typeof i.value==="string"&&i.value.trim());
}
export function makeBrief(items,sourceText=""){
  const approved=approvedItems(items),open=items.filter(i=>i.review!=="rejected"&&!approved.includes(i));
  const lines=["PROJECT BRIEF — reviewed draft","","CONFIRMED REQUIREMENTS"];
  const obligations=approved.filter(i=>!i.contextOnly||i.excluded);
  if(!obligations.length)lines.push("No approved requirements yet.");
  else for(const i of obligations)lines.push("• "+i.value+(i.excluded?" [constraint / exclusion]":""));
  const context=approved.filter(i=>i.contextOnly&&!i.excluded);
  if(context.length){lines.push("","CLIENT INPUTS / BACKGROUND");for(const i of context)lines.push("• "+i.value);}
  lines.push("","DELIVERABLES CHECKLIST");
  const deliverables=approved.filter(i=>!i.excluded&&!i.contextOnly&&!i.metadataOnly&&i.deliverableCandidate!==false&&(i.keys.includes("deliverables")||i.keys.includes("goal")));
  if(!deliverables.length)lines.push("No approved deliverables yet.");
  for(const i of deliverables)lines.push("[ ] "+i.value);
  lines.push("","TO BE CONFIRMED");
  if(!open.length)lines.push("No unresolved items remain in this review. Verify scope with the client.");
  for(const i of open)lines.push("• "+i.category+": "+i.value+(i.status==="missing"?"":" [Unresolved]"));
  lines.push("","CLIENT QUESTIONS");
  let q=questionsFor(items);if(!q.length)lines.push("No open questions in this review.");
  q.forEach((v,n)=>lines.push((n+1)+". "+v.question));
  lines.push("","SOURCE EVIDENCE");
  for(const i of approved){if(i.evidence)lines.push("• “"+i.evidence.quote+"” (source "+i.evidence.start+"–"+i.evidence.end+")"+(i.edited?" [user-edited interpretation]":""));}
  if(sourceText.trim())lines.push("","ORIGINAL REQUEST (verbatim)",sourceText);
  lines.push("","Draft for review, not a contract or an approved quote.");
  return {text:lines.join("\n"),deliverables,questions:q,confirmed:approved.length,unresolved:open.length};
}
