# BriefReady
**Team Vortex · HackTheFuture Round 2 · evidence-first project discovery**

BriefReady converts one vague project message into a reviewable requirements
board and editable brief. Unlike automatic prose generation, suggestions need
explicit human review before appearing under confirmed requirements.

## Try the product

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
No internet or model required. It is a personal QA file, not a deployed entry.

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
  and in-process per-hour cap are checked. No key is enabled in the current
  private test build. The mock-tested adapter has **not** been validated against
  a live model. Public output with sensitive data or spend enabled needs further
  user authorization and provider-specific rate/budget controls. Google terms:
  https://ai.google.dev/gemini-api/docs/terms and models
  https://ai.google.dev/gemini-api/docs/models.
- No Express dependency: the submitted plan intended Node.js + Express; a
  Node HTTP implementation with equivalent endpoints was chosen for this initial
  offline-compatible build. This change must be disclosed in Round 2.

## Verify locally

```sh
npm test
npm run benchmark
node tests/make_offline.mjs
```

The browser tests use Python Playwright and Chromium; installation/setup is
independent of the app. Point `BRIEFREADY_CHROMIUM` to your trusted browser
binary. Start the server at localhost:3187 for `tests/browser_smoke.py`, then
run that script; `tests/offline_smoke.py` tests the portable file. Screenshots
and results were produced with a local verified Debian Chromium Headless Shell
package; no physical phone or laptop was tested. Don't disable user's OS
security. Browser tooling is not bundled.

## Current limitations and staged roadmap

Local classification is heuristic, not a substitute for clarification.
The synthetic benchmark checks exact quotation and hand-labelled omissions,
not semantic correctness across the world; no user interviews or real-world
impact results are claimed. Optional AI not configured for live use.
Full production deployment, public repo, public-view PDF and form submission
are not done; user specifically requested iterative review before submitting.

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
contains AI-assisted original code with ChatGPT/Anya and independent Astra 6.2
review. No prior finished app reused. Human participant must personally review
the functionality and accurately disclose contributions, model usage and
limitations. No fake development timestamps, interview results or ranking claims.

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
scope and limitations. The offline preview is a local review artifact rather
than a public deployed site.
