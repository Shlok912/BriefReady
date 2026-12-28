# BriefReady
**Team Vortex · HackTheFuture Round 2 · evidence-first project discovery**

BriefReady converts one vague project message into a reviewable requirements
board and editable brief. Unlike automatic prose generation, suggestions need
explicit human review before appearing under confirmed requirements.

## Try the product

[Live public demo](https://shlok912.github.io/BriefReady/) — browser-local, no account or model key. This repository snapshot contains v0.2.9; hosted builds may briefly lag during deployment. Click Try a sample, Analyze request, trace a source quote, approve an item and Generate draft.

### What's improved in v0.2.9

- Evidence-linked review distinguishes original quotes, human approval, edited interpretation and missing source; tentative and conditional scope stays open.
- Separate client-facing export and editable internal evidence report. Reviewed constraints and client context never become deliverables.
- Mobile draft shortcut, one-action review of certain exact exclusions, readable light/dark contrast, keyboard navigation, and clear new-session reset.
- Reproducible local QA with three synthetic regression suites and real browser flows. No external AI provider or account is needed for the demo.
- Independent reviewer follow-up: distinguish password-reset features and affirmative idioms from exclusions; flag likely credential values and contact details separately from scope; recognize common Indian currency and month-first date formats; add static CSP and mobile keyboard-focus guard.
- A reviewer can explicitly correct an inferred exclusion by editing to positive wording and unchecking the exclusion control; the original evidence, private content safeguards and genuine negative wording are retained. Ordinal dates normalize together, phone-like contact values receive additional protection, and ordinary password-feature prose remains reviewable.

The local engine is conservative. A run-on request with mixed goals, vague modifiers or conditions may remain one unclear item instead of being split into multiple candidates. Clarify or review it manually; the app will not silently infer the intended scope. The client preview deliberately omits freeform internal notes.

The hosted demo uses **Local review**; it does not call a model. The client preview is derived from approved items and open questions, not manual report edits. Review and redact all exports before sharing.

Requires Node.js 20+ (tested on Node.js 24). No npm dependencies or account
required. In this folder:

```sh
npm start
```

Open http://127.0.0.1:3000. Click **Try a sample**, analyze, review individual
source quotes, approve confirmed items or edit/reject uncertain ones, then
generate the draft. Copy the brief or questions, tick deliverables, or download
the editable plain-text draft. Source edits block exports until reanalysis;
review edits block stale drafts from being copied until regenerated.

An optional portable `exports/BriefReady-Round2-Offline-Preview.html` runs
the same local review workflow in an ordinary browser without a web server.
No internet or model required. The same file is suitable for static-only hosting.

## Architecture

- Native HTML/CSS/JS, browser-local evidence engine, Node HTTP API.
- Actual local rules preserve exact UTF-16 source spans. Candidate labels are
  not claims of facts; human approval is necessary. Negations, instruction-like
  text, existing assets, and inconsistent budget/timeline/scope numbers receive
  conservative handling. Missing decision categories use questions, not invented
  answers. A basic conflict flag is not advanced semantic conflict resolution.
- Browser session memory only, no project persistence, analytics, raw input logs,
  external client messaging, or accounts. Inputs are rendered via text content.
- Optional Gemini adapter uses server-side key and explicit per-request consent.
  Configure a supported model for the specific account via `GEMINI_MODEL` and
  `GEMINI_API_KEY`; do not commit keys. The adapter's response, exact source
  offsets, schema-like constraints, request size, timeout, concurrent request
  and in-process per-hour cap are checked. No key is enabled in this snapshot or the static demo. The mock-tested adapter has **not** been validated against
  a live model. Public output with sensitive data or spend enabled needs further
  user authorization and provider-specific rate/budget controls. Google terms:
  https://ai.google.dev/gemini-api/docs/terms and models
  https://ai.google.dev/gemini-api/docs/models.
- No Express dependency: the submitted plan intended Node.js + Express; a
  Node HTTP implementation with equivalent endpoints was chosen for this initial
  offline-compatible build. This is a disclosed change from the proposed stack.

## Verify locally

```sh
npm test
npm run benchmark
node tests/make_offline.mjs
```

### Reproduce the complete acceptance check

With Node.js 20+ and Python 3.10+ installed, from a fresh checkout or extracted source:

```sh
python -m pip install -r tests/requirements-qa.txt
python -m playwright install chromium
python tests/qa.py
```

The one-time browser installation requires internet; no downloads or live AI calls occur
inside the QA runner. On Linux, install Chromium system dependencies if prompted by
Playwright. Alternatively set `BRIEFREADY_CHROMIUM` to a trusted, compatible executable
(e.g. from your OS package manager). This skips the Playwright Chromium download.
On Windows use `py` instead of `python` if that is how Python is installed.
Do not use `python -O`; the browser smoke tests rely on assertions.

The runner disables the provider key, uses a free loopback port, checks the Node unit
suite, three synthetic regression suites, nine hosted-browser flow suites and the
regenerated offline HTML. It verifies that the committed offline export matches
the rebuilt bytes, stops the server on failure or completion, and returns a nonzero
exit code for any failed gate. See `.qa/report.json` and step logs in `.qa/`.
Fixture outputs and screenshots are refreshed in `docs/` (run in a disposable
checkout if preserving previous evidence). The report records the input source
hash, version and test results. It is not a signed attestation. This same command
can be used as a CI gate; the optional workflow template in docs/qa-workflow.example.yml is provided for review, not activated. No remote CI execution is claimed.

## Current limitations and staged roadmap

Local classification is heuristic, not a substitute for clarification.
The synthetic benchmark checks exact quotation and hand-labelled omissions,
not semantic correctness across the world; no user interviews or real-world
impact results are claimed. Optional AI not configured for live use.
The static demo is local-only. Full production AI deployment and independently observed real-user results remain pending.

Round 3 commitments carried over from the original plan:
1. Structured conflict/evidence resolution across requirements (beyond current
   conservative numeric warning), evidence interaction and contradiction tests.
2. Explicit priority reasons, blocker/readiness summary and scope impact (not a
   probabilistic AI confidence score).
3. Client-answer reconciliation with before/after provenance and explicit
   approval, preserving the original evidence.

## Integrity

Original Round 1 proposal, research and permitted plan were completed Dec25.
Implementation started Dec28 after 10:00 IST, inside Round 2. This project
contains AI-assisted original code with ChatGPT/Anya; independent reviews used Astra 6.2, separate ChatGPT review agents, and the GitHub Copilot Fusion read-only critique, Gemini, and Claude Sonnet. The human participant reviews the work and makes submission decisions. No prior finished app reused. The optional Gemini feature was only mock-tested; there is no completed human user pilot.

### Public-demo safeguards

The default public-source configuration has **no provider key**. The main
workflow is browser-local and does not send requests to an AI service; the
configuration check may contact the same-origin server. The optional provider
path requires explicit consent, accepts only bounded UTF-8 JSON with typed
fields, rejects cross-origin browser requests, limits response size and
provider traffic, and falls back to local review on failure. These are
defense-in-depth checks, not user authentication or a production abuse-prevention
system. Origin headers can be spoofed by clients outside browsers; the in-process
budget resets on restart and is not shared across replicas. Keep Gemini disabled
on any public demo until a secure authorized account, authentication, provider
spend limits, and live verification are available. Do not paste sensitive
client data into the optional AI mode. Host only the public/ directory for a
static-only demo; the local engine works without the optional API. Set
HOST=0.0.0.0 only in a trusted hosting environment behind HTTPS, and use the
allowlisted server paths rather than exposing the project filesystem.

See [security verification](docs/SECURITY-VERIFICATION.md) for actual checks,
scope and limitations. The offline file can also serve as a static local-only demo. See [v0.2.9 release notes](docs/RELEASE-NOTES-V029.md) for the reviewer follow-up and verification scope, alongside the earlier release notes.
