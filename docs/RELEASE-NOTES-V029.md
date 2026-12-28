# v0.2.9 — explicit review correction

The independent Claude rerun of v0.2.8 reported 93/93 unit tests and 17/17 QA stages passing in Chromium 140, including three repeated 390px keyboard focus sweeps. It identified an ordinary source phrase ("I don't have a website and need one") that remained an exclusion even when the reviewer edited it to a positive requirement. Gemini's separate source review found no blocker, but did not execute the application. These reviews apply to v0.2.8; no independent v0.2.9 score is claimed.

- Local review now provides an explicit Exclusion checkbox. Correct a mistaken classification by rewriting the intended positive requirement and clearing the checkbox. The original quote and human-edit attribution are retained. Current negative wording, instruction-like source, and sensitive evidence remain protected; AI suggested exclusions are not overridden by this control. When unchecked but still protected, feedback explains the retained exclusion.
- The local numeric warning normalizes ordinal dates (for example, 5th March and March 5), and phone-like bare numbers/contact wording receive additional best-effort privacy screening. Ordinary prose such as password required or password reset by OTP is no longer mistaken for a credential value. Explicit credential values remain protected; manual redaction is still required.
- Four additional unit tests and expanded desktop, narrow mobile and static browser fixtures reproduce the manual scope correction and verify true exclusions and privacy protections.
- The local-only hosted demo does not use a live provider. Mixed clauses remain conservative; structured conflict resolution, impact ranking and client-answer reconciliation are still Round 3 commitments.

QA report's Git HEAD identifies the pre-commit checkout; source-file hashes and the offline artifact hash identify the tested working tree. The synthetic tests are not a privacy guarantee, evidence of population accuracy, physical-device testing, or a human pilot.

Candidate QA: 97/97 Node tests and 17/17 local QA stages passed. Source fingerprint: 0473289aa8cbcb9b6d71d8e7cce7fe1ad0eb2c26a61ebdb2fc76bfd68ae6ca4e. Offline artifact SHA-256: 67f420bb24beca5a828b50076866accf5f6de234577d300afaf75bb27a6a3cd2. The expanded reviewer UI checks passed at desktop local, mobile local and mobile static viewports.
