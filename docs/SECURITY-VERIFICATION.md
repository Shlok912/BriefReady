# Security and privacy verification — Round 2

2026-12-28, midday IST; locally tested with synthetic data and mock providers.
No model key, real client records, public service deployment or real user pilot.

Before fixes, a synthetic cross-origin POST and a lookalike JSON content type
both reached the fake provider; malformed UTF-8, invalid flag types and unknown
properties were accepted. See security-baseline.json (reproduced before fix).
The server now denies cross-origin browser requests, applies a strict UTF-8
JSON type and size check, validates request fields, rejects unsupported methods,
limits provider response bytes, and uses per-server mock-testable concurrency
and hourly budgets. Consent is still required for every optional AI call.

Automated results: 66/66 Node tests, including 14 invalid request cases with
zero provider calls, allowed same-origin requests, no provider call for local
review, allowed methods/static file allowlist, bounded provider response, 20-call
budget with local fallback. Full Chromium desktop and mobile flows, including
literal script-like content, keyboard/review recovery, 12 responsive/theme
combinations, and offline preview (zero network requests) passed. See docs test
results and the runnable tests. These checks do not certify security, production
availability or real-user usability. Public API clients are not authenticated;
the optional Gemini path must stay disabled without additional production
controls. Never commit provider keys or real client briefs.

Source snapshot was reviewed for likely secret patterns and private chat/Library
identifiers; no matches in tracked textual files or prior local commits.
Synthetic test fixtures only. This is a bounded scan, not a guarantee of no
secrets or vulnerabilities. Public source sharing is separate from deployment
or competition submission. No prior finished project reused.
