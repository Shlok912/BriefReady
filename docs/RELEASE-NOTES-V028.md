# v0.2.8 — external reviewer hardening

Candidate following independent Gemini and Claude reviews on Dec 28, 2026.
This is a follow-up to v0.2.7, not a new product or Round 3 deliverable.
Deployment is verified separately by comparing the hosted artifact and the public source tree.

- Fixed positive request idioms ("don't forget to", "not only") and ordinary
  password-reset feature wording so they do not become exclusions.
- Likely credential values, email addresses and phone-like values are held
  out of the client projection and checklist even after manual approval.
  The internal evidence report retains original wording; the warnings and
  manual redaction obligation remain. Detection is best-effort, not a privacy guarantee.
- The basic conflict warning recognizes Rs/Rs., k amounts and month-first dates;
  equivalent spellings normalize together. Mixed clauses are still conservative.
- Client/internal export difference is now visible before the sharing preview.
- Added mobile scroll padding and focused-control visibility fallback; tested
  on current local Chromium (older reviewer Chromium 140 not independently rerun).
- Static export includes a hashed CSP with no connection permission.
- Added five targeted Node regressions and one three-viewport browser gate,
  incorporating Gemini's sample/ambiguity/source-recovery checks.

Local QA: 93/93 tests and 17/17 stages passed, keyboard focus sweep sampled
59 controls at each desktop/small mobile/mobile viewport, no obscured controls
observed on that browser. This is synthetic evidence, not population accuracy,
human pilot, physical-device or live-provider verification. See the raw
release-qa-report.json and claude-review-browser-results.json. The QA report's
Git HEAD identifies the baseline checkout; its source-file hashes/fingerprint
identify precisely the tested working tree. No remote workflow enabled.
