# Mobile review and explicit exclusions (v0.2.5, private)
A narrow verbatim local exclusion can now be confirmed in one action rather than
opening the edit form, changing status, and saving. Exact simple phrases like
"No online payments." qualify. Sensitive or instruction-like text, questions,
conditional or mixed clauses, unknown budgets, edited interpretations, and AI
suggestions do not qualify. Confirming preserves the exclusion flag; both exports
include the constraint but never add it to the deliverables. Undo returns it to
pending review. Human action is required, not automatic confirmation.

The mobile review section now offers a fixed Create draft / Update draft
shortcut above the existing navigation when an eligible review is ready. It
uses the exact existing guarded generation path with confirmation for
regeneration; stale source, busy analysis and already-current drafts hide
it. Mobile card action heights increased to 44 px; desktop remains unchanged.

Actual browser checks at desktop 1440×900, mobile 320×640/390×844 with
touch emulation verify one-action exclusion, unsafe/ambiguous no shortcut,
constraint in both exports but never checklist, undo, stale source guards,
regeneration cancel/confirm, no overlap/overflow, and zero page errors.
The three-step to one-step comparison is a workflow comparison, not a measured time
saving or physical phone study. No live AI or public publication.
