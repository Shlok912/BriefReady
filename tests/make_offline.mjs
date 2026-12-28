import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
const read=n=>readFileSync(new URL("../public/"+n,import.meta.url),"utf8");
const html=read("index.html");
const css=read("styles.css");
const engine=read("engine.mjs").replace(/^export\s+/gm,"");
let app=read("app.mjs").replace(/^import .*?\n/,"");
app=app.replace(/^loadConfig\(\);$/m,'$("ai-status").textContent="Offline preview: no external AI";');
const inline=html.replace('<link rel="stylesheet" href="styles.css">',"<style>\n"+css+"\n</style>")
  .replace('<script src="app.mjs" type="module"></script>',"")
  .replace("</body>","<script>\n"+engine+"\n"+app+"\n</script>\n</body>");
mkdirSync(new URL("../exports/",import.meta.url),{recursive:true});
writeFileSync(new URL("../exports/BriefReady-Round2-Offline-Preview.html",import.meta.url),inline);
