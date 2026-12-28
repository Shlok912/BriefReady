"""Full local-only acceptance gate. No packages are installed or network providers called."""
import hashlib
import importlib.metadata
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import time
import urllib.request
import socket

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / ".qa"
OUT.mkdir(exist_ok=True)
REPORT = OUT / "report.json"
ENV = dict(os.environ)
for key in ("GEMINI_API_KEY", "GEMINI_MODEL", "NODE_OPTIONS", "NODE_V8_COVERAGE"):
    ENV.pop(key, None)
ENV["GEMINI_API_KEY"] = ""
ENV["PYTHONOPTIMIZE"] = ""
NODE = shutil.which("node")
report = {"status": "RUNNING", "steps": [], "scope": "Local synthetic acceptance checks; AI provider mocked/disabled, not physical-device or live-provider testing."}

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def save():
    REPORT.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")

def run(name, cmd):
    print(f"\n[QA] {name}", flush=True)
    started = time.monotonic()
    log = OUT / f"{name}.log"
    step = {"name": name, "status": "FAIL", "log": log.name}
    report["steps"].append(step)
    try:
        with log.open("w", encoding="utf-8") as out:
            result = subprocess.run(cmd, cwd=ROOT, env=ENV, stdout=out, stderr=subprocess.STDOUT, timeout=180)
        if result.returncode:
            print(log.read_text(encoding="utf-8", errors="replace")[-4000:], file=sys.stderr)
            raise RuntimeError(f"{name} exited {result.returncode}; see {log}")
        step["status"] = "PASS"
    finally:
        step["seconds"] = round(time.monotonic() - started, 2)
        save()

def require(condition, message):
    if not condition:
        raise RuntimeError(message)

def output(name):
    return json.loads((ROOT / "docs" / name).read_text(encoding="utf-8"))

server = None
try:
    require(not sys.flags.optimize, "Run Python without -O (browser assertions must remain enabled).")
    require(NODE, "Install Node.js 20+ before running QA.")
    node_version = subprocess.check_output([NODE, "--version"], env=ENV, text=True).strip()
    require(int(node_version.split(".")[0].lstrip("v")) >= 20, "Node.js 20+ required.")
    try:
        pw_version = importlib.metadata.version("playwright")
    except importlib.metadata.PackageNotFoundError:
        raise RuntimeError("Install browser QA dependencies: python -m pip install -r tests/requirements-qa.txt") from None
    require(pw_version == "1.62.0", "Install the tested Playwright version: python -m pip install -r tests/requirements-qa.txt")
    if ENV.get("BRIEFREADY_CHROMIUM"):
        custom = Path(ENV["BRIEFREADY_CHROMIUM"]).expanduser().resolve()
        require(custom.is_file(), "BRIEFREADY_CHROMIUM must point to a trusted browser executable.")
        ENV["BRIEFREADY_CHROMIUM"] = str(custom)
    report.update(node=node_version, python=sys.version.split()[0], playwright=pw_version,
                  version=json.loads((ROOT/"package.json").read_text())["version"],
                  browser="custom path" if ENV.get("BRIEFREADY_CHROMIUM") else "Playwright-managed Chromium")
    sources = [ROOT/"package.json", ROOT/"server.mjs", *sorted((ROOT/"public").glob("*")),
               *sorted(p for p in (ROOT/"tests").glob("*") if p.is_file() and p.suffix in (".py", ".mjs", ".txt"))]
    manifest = {p.relative_to(ROOT).as_posix(): digest(p) for p in sources if p.is_file()}
    report["source_sha256"] = hashlib.sha256(json.dumps(manifest, sort_keys=True).encode()).hexdigest()
    report["source_files"] = manifest
    try:
        report["git_head"] = subprocess.check_output(["git","rev-parse","HEAD"], cwd=ROOT, stderr=subprocess.DEVNULL, text=True).strip() if (ROOT/".git").exists() else None
    except (OSError, subprocess.CalledProcessError):
        report["git_head"] = None
    save()
    # Gate browser startup explicitly before running a full test suite.
    run("browser-prerequisite", [sys.executable,"-c",
        "from playwright.sync_api import sync_playwright; import os; "
        "p=sync_playwright().start(); b=p.chromium.launch(executable_path=os.environ.get('BRIEFREADY_CHROMIUM'),headless=True); "
        "print(b.version); b.close(); p.stop()"])
    run("unit", [NODE,"--test","--test-reporter=tap",*map(str,sorted((ROOT/"tests").glob("*.test.mjs")))])
    unit_log = (OUT/"unit.log").read_text(encoding="utf-8")
    match = re.search(r"^# pass (\d+)$",unit_log,re.M)
    require(match and int(match.group(1)) > 0, "No passing-test count found.")
    report["unit_tests_passed"] = int(match.group(1))
    run("precision", [NODE,"tests/precision-benchmark.mjs","docs/precision-expanded-regression.json"])
    run("omissions", [NODE,"tests/benchmark.mjs"])
    run("novel-phrasing", [NODE,"tests/novel-benchmark.mjs","docs/novel-results.json"])
    p = output("precision-expanded-regression.json")["summary"]
    o = output("benchmark-results.json")["summary"]
    require(p["positiveTargetsFound"] == p["labelledPositiveTargets"] and p["forbiddenTargetsLeaked"] == 0 and p["exactQuotes"] == p["totalQuotes"] and p["automaticApprovals"] == 0, "Precision regression gate failed.")
    require(o["detectedCriticalOmissions"] == o["expectedCriticalOmissions"] and o["validQuotes"] == o["quoteCount"] and o["automaticApprovedClaims"] == 0, "Omission regression gate failed.")
    report["precision"] = p
    report["omissions"] = o
    n = output("novel-results.json")["summary"]
    require(n["positiveFound"] == n["positiveTargets"] and n["forbiddenLeaked"] == 0 and n["openTargetsFound"] == n["openTargets"] and n["quoteExact"] == n["quoteTotal"] and n["automaticApprovals"] == 0 and n["matchingProjections"] == n["fixtures"], "Novel phrasing regression gate failed.")
    report["novel_phrasing"] = n
    # Ask the operating system for a free port, then obtain it from our own server.
    with (OUT/"server.log").open("w",encoding="utf-8") as slog:
        server = subprocess.Popen([NODE,"--input-type=module","-e",
            "import {makeServer} from './server.mjs';"
            "const s=makeServer({apiKey:''});s.listen(0,'127.0.0.1',()=>console.log(s.address().port));"],
            cwd=ROOT,env=ENV,stdout=slog,stderr=subprocess.STDOUT)
    for _ in range(100):
        require(server.poll() is None,"QA server exited; see .qa/server.log")
        line=(OUT/"server.log").read_text(encoding="utf-8").strip()
        if line.isdigit():
            ENV["BRIEFREADY_TEST_URL"]=f"http://127.0.0.1:{line}/"
            try:
                opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
                with opener.open(ENV["BRIEFREADY_TEST_URL"]+"api/config",timeout=1) as response:
                    require(json.load(response).get("aiAvailable") is False,"QA server unexpectedly enables external AI.")
                break
            except (OSError, socket.timeout):
                pass
        time.sleep(.1)
    else:
        raise RuntimeError("QA server did not become ready.")
    for name in ("browser_smoke","ux_smoke","design_smoke","independent_review_smoke","client_export_smoke","session_evidence_smoke","mobile_action_smoke","accessibility_smoke","novel_ui_smoke"):
        run(name,[sys.executable,f"tests/{name}.py"])
    artifact=ROOT/"exports/BriefReady-Round2-Offline-Preview.html"
    require(artifact.exists(),"Committed offline export is missing.")
    before=digest(artifact)
    run("offline-build",[NODE,"tests/make_offline.mjs"])
    require(digest(artifact)==before,"Committed offline export differed from rebuilt file; regenerate and review before release.")
    report["offline_sha256"]=before
    run("offline_smoke",[sys.executable,"tests/offline_smoke.py"])
    run("claude-review-smoke",[sys.executable,"tests/claude_review_smoke.py"])
    report["status"]="PASS"
except Exception as exc:
    report["status"]="FAIL"
    report["error"]=str(exc)
    print(f"QA failed: {exc}",file=sys.stderr)
finally:
    if server is not None and server.poll() is None:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()
            server.wait()
    save()
print(f"QA {report['status']}: {REPORT}")
sys.exit(0 if report["status"]=="PASS" else 1)
