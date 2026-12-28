import {createHash} from "node:crypto";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
const read=n=>readFileSync(new URL("../public/"+n,import.meta.url),"utf8");
const html=read("index.html");
const css=read("styles.css");
const engine=read("engine.mjs").replace(/^export\s+/gm,"");
let app=read("app.mjs").replace(/^import .*?\n/,"");
app=app.replace(/^loadConfig\(\);$/m,'$("ai-status").textContent="Local-only mode: no external AI";');
const styleContent="\n"+css+"\n", scriptContent="\n"+engine+"\n"+app+"\n";
const hash=s=>createHash("sha256").update(s).digest("base64");
const policy="default-src 'none'; script-src 'sha256-"+hash(scriptContent)+"'; style-src 'sha256-"+hash(styleContent)+"'; img-src data: blob:; connect-src 'none'; base-uri 'none'; object-src 'none'; form-action 'none'";
const inline=html.replace('<meta charset="utf-8">','<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="'+policy+'">').replace('<link rel="stylesheet" href="styles.css">',"<style>\n"+css+"\n</style>")
  .replace('<script src="app.mjs" type="module"></script>',"")
  .replace("</body>","<script>\n"+engine+"\n"+app+"\n</script>\n</body>");
mkdirSync(new URL("../exports/",import.meta.url),{recursive:true});
writeFileSync(new URL("../exports/BriefReady-Round2-Offline-Preview.html",import.meta.url),inline);
