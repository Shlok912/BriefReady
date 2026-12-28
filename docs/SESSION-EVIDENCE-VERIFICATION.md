# Evidence labels and session clearance (v0.2.4, local candidate)
Before the change a confirmed New brief left six hidden DOM containers populated:
source-highlight, evidence-offset, brief-summary, questions, checklist and review-notice.
See the actual synthetic browser baseline in session-reset-baseline.json.

New brief and confirmed sample replacement clear old content, draft fields, review
counters, traces and checklist state, disable stale exports and return to local
mode with consent unchecked. Cancel preserves the current brief. This clears
application state and DOM, not files, clipboard, browser memory/history, or provider
requests already sent. No durable project storage is introduced.

Each review card now explicitly distinguishes original quote, unapproved quoted
candidate, human-reviewed quote, edited interpretation, rejected quote, and missing
source. The source is never approval; a reviewed interpretation remains traceable.
This is UI clarity, not the more substantial cross-clause conflict resolution
promised for Round 3.

Actual Chromium desktop/mobile smoke results in session-evidence-results.json.
Test uses synthetic marker, cancel preservation, confirmed reset, new sample,
local/session storage checks and mocked optional-AI reset, no external AI.
The full QA runner now includes this suite. An intermittent CSP-related test
wait was replaced with a locator assertion; server CSP was not weakened.
Public website has not been updated.
