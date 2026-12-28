# Novel synthetic phrasing regression — v0.2.7

24 hand-labelled synthetic requests were written and baseline was recorded before
engine edits. This is a targeted stress test of common client wording, not a
representative user sample or an independently evaluated semantic benchmark.
The simulated reviewer accepts all stated candidates; actual UI always requires
human approval. No real client data or live AI was used.

| Check | Before v0.2.6 | After v0.2.7 |
| --- | ---: | ---: |
| Intended deliverable fragments found | 21 / 22 | 22 / 22 |
| Forbidden fragments proposed as deliverables | 7 / 17 | 0 / 17 |
| Flagged open decisions detected | 8 / 16 | 16 / 16 |
| Exact source quote offsets | 45 / 45 | 44 / 44 |
| Automatic approvals | 0 | 0 |
| Client/internal checklist agreement | 24 / 24 | 24 / 24 |

Before and after data: novel-baseline.json and novel-results.json. The quote
count changes because conditional clauses no longer split into separate
apparently confirmed requests. Both sets retain exact source evidence.

Changes: recognize polite explicit requests without treating the exact
"would like to build" phrase as a design preference; treat exploration, leaning
toward, undecided/deferred, pending approval, negotiating, conditional phrases
and unresolved pricing/timing more conservatively; recognize current tooling
and previously acquired assets as background; retain complete conditional
clause instead of splitting the "if" from the scope; include "delivery date"
and "portal" in relevant field recognition. This is local heuristic refinement,
not the promised Round3 structured cross-clause conflict-resolution system.

Actual desktop/mobile browser scenario combines existing booking system,
polite requested landing page, conditional login and unsettled pricing.
Verified no autoapprove, trace entire conditional, no direct approval for
conditional and budget, actual client/internal checklist only requested
landing page, background separated, open budget question, no page errors.
Full QA includes novel fixture and browser gates.
