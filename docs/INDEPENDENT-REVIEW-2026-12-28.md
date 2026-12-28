# Independent-review pass (Round 2 candidate v0.2.2)

Two separate AI reviewer agents independently reviewed the public v0.2.1 source;
one also exercised the actual published browser interface. Both reproduced the
same defect: a customized missing question appeared in unresolved items but the
question sidebar and copied list retained its original wording. The reliability
review independently checked public source blob hashes and used 38 synthetic
cases, then reported specific failure cases; see the reproduced baseline
`independent-review-baseline.json`. These are targeted findings, not a
statistical estimate of semantic precision. A separate read-only GitHub Copilot
Fusion critique was requested for the public repo/demo only; results pending
at this snapshot.

Round 2 fixes already implemented and locally checked:
- Custom edited missing questions now override generic duplicates consistently.
- Explicit unknown/undecided budget and open decision wording stay unresolved.
- Existing products, audience facts and named client/designer responsibilities
  are not new deliverables; narrow independent affirmative clauses after
  exclusions and before client responsibilities retain exact source spans.
- Client questions no longer automatically echo potentially sensitive or
  instruction-like source text; full evidence draft includes a redaction
  warning. Partial source-truncation status appears in the draft.
- Optional AI consent resets when the source changes and after use; UI no
  longer implies unapproved drafts are already human-reviewed. Provider remains
  disabled in all public hosting; no live provider calls.

Acceptance: 80/80 Node tests (14 added); actual local desktop/mobile browser
checks show edited custom question in generated brief/sidebar/copied questions,
no synthetic credential in question copy, partial-review warning; optional
consent checked with two intercepted mock requests and zero real provider
requests. Existing core browser, UX, 12 responsive/theme, offline zero-request,
40 prior scope regressions and 30 omission fixtures passed. No physical user
or device trial. Actual demo remains v0.2.1 at the time of this review.

Further candidate improvements: separate client-facing export vs complete
evidence report, direct explicit exclusion review, concise judge walkthrough.
Keep structured conflict resolution, impact-ranked blocker readiness, and
client-answer provenance/reconciliation substantial for Round 3. No new source
or deployment is public without owner approval; no competition submission.

Subsequent read-only Copilot Fusion review completed. Suggestions included explicit evidence status, separate sharing preview, mobile review workflow, and reproducible QA. No implementation plan was accepted or external provider accessed; actual improvements were developed and tested locally.
