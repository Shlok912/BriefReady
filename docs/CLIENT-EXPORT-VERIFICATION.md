# Client-facing and internal report export separation

Independent product review recommended a cleaner sharing option alongside
the full evidence report. The v0.2.3 private candidate now provides an
explicit, collapsible read-only client brief based on the current review.
The full internal report still preserves original text, source spans, and
manual edits. The client view never includes the raw source appendix or
unresolved raw values; approved sensitive/instruction-like text recognized
by the existing heuristic is withheld and flagged, without claiming
comprehensive secret detection. User should check/redact before sharing.
Client preview is regenerated from reviewed data, not arbitrary internal
report text edits; it syncs checked deliverables. Exports lock after changes
to the source or review and are restored only for a valid revision.
No external messaging or storage, no live model, no submission.

Four targeted Node tests added, 84/84 pass. Actual local Chromium
desktop 1440x900 and mobile 390x844 browser checks passed: separate preview,
scope/context/exclusion included, synthetic password and raw unclear note
not copied, internal report intact, manual internal edit not propagated,
checklist sync, exact client clipboard and downloaded text, stale source and
review guard including restore/regeneration, no overflow/JS errors.
Initial CSS overflow (desktop +2px) was reproduced; explicit border-box sizing
fixed it. Prior full browser, independent-review, keyboard, 12 viewport/theme,
offline-zero-network and synthetic regression checks still pass. These are
local/synthetic engineering checks, not an actual client or physical phone trial.
Public v0.2.1 demo remains unchanged pending owner approval.
