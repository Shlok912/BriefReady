# Targeted contrast and keyboard verification (v0.2.6)
This is a targeted accessibility regression audit, not certification of full
WCAG conformance or a screen-reader/physical-device study.

References (verified Dec 28, 2026):
- [WCAG 2.2 minimum text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- [Non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
- [Focus not obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)

The old rejected card reduced opacity for the entire component, including active
Undo review. Muted labels on the evidence-traced tinted background also went below
4.5:1 in light mode. The visible field boundaries were low contrast, and the
skip link scrolled to main without transferring keyboard focus.
Actual baseline measurements in accessibility-baseline.json.

Changes: preserve readable rejected cards and explicit rejection status; darken
light-mode muted text; use separate higher-contrast editable control border;
make the main landmark programmatically focusable; retain visible focus outline.
Existing design, behavior and substantial Round 3 roadmap unchanged.

Actual Chromium check at 1440x900, 390x844, 320x640 in light + dark, populated
sample including rejected and traced items, draft/early client export, and privacy
panel. Sampled labels and enabled review buttons target >=4.5:1, sampled textarea
and select borders >=3:1 (computed CSS flat-surface contrast). Keyboard traversal
of 59 controls per viewport after draft generation, mobile shortcut focus before
generation, skip link activation, no fully occluded focus or page errors.
The script uses computed style and opacity approximations for flat surfaces; not
all UI states, native controls, graphics, assistive tech, or accessibility
criteria are covered.

Before minimum light text 2.68:1 / dark 4.495:1, field border light 1.22:1 /
dark 1.60:1. After minimum light text 5.09:1 / dark 5.76:1, field border light
3.57:1 / dark 4.56:1. These are sampled UI states, not whole-product guarantees.
