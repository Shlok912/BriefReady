# v0.2.7 — Round 2 review candidate

Version 0.2.7 is a cumulative improvement over the initial public v0.2.1 snapshot.
The release candidate does not add remote AI or claim to finish Round 3.

## Key changes
- Evidence status, human approval and open decisions are deliberately separate.
- More conservative treatment of conditional scope, uncertain budgets/dates,
  background tooling and exclusions; exact source offsets remain traceable.
- Edited question consistency; separate client export without raw request,
  stale-review locks, source recovery, reset clearing state and per-request consent.
- Mobile draft shortcut, targeted accessibility fixes, and guarded exact
  exclusion confirmation.
- One-command test runner and repeatable synthetic regression data.

## Verification and limitations
Fresh source verification for v0.2.7 includes 88 automated Node tests and 16
QA stages, with actual Chromium desktop and mobile-sized flows; all passed.
The 40 precision, 30 omitted-decision and 24 novel-phrasing fixtures are
hand-labelled targeted synthetic checks, not a population accuracy estimate.
No automatically approved claims. Optional AI is mock tested only; no live
provider, production authentication, payments, physical-device or user-pilot
results are claimed. Accessibility testing is targeted, not full conformance.

The three substantial future Round 3 deliverables remain structured conflict
resolution, impact-ranked readiness and answer reconciliation with provenance.
