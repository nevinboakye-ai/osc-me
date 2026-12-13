# Status

Last updated 2026-12-13.

## Implemented
- Web prototype (`web/`, branch `prototype`): marketing site, sign-up with invite code, student portal (dashboard, new attempt with upload or in-browser recording, consent step, attempt history, delete recording or attempt), live processing screen, evidence report (video with clickable evidence timeline, marks, feedback citing observation IDs, evidence ledger), educator portal (cohort, review and override marks with reasons), sample report.
- Mobile-first redesign (2026-12-13): bottom tab bar with a record button, account sheet, page transitions; new home with score ring and progress chart; four-step new-attempt flow (brief with Practice or Exam mode, tap-to-tick setup and consent, record or upload, send); full-screen recorder with an on-device framing check (MediaPipe pose, nothing uploaded, never affects marks) that keeps warning visually during Practice recordings, and an 8-minute auto-stopping countdown in Exam mode; processing screen shows each mark as soon as it is final while re-checks run. Framing check tested only with a synthetic camera feed in headless Chromium, not yet on a real phone or with real people.
- Report upgrades (2026-12-13): speech lane on the timeline, player controls (step skip, loop, speed, full screen, keyboard shortcuts), info button on every criterion (technique, full-marks rules, what to say, camera tips, pitfalls), top three priorities, progress since the last attempt, zone coverage maps, station guide page.
- Marking engine (`web/src/lib/engine`): deterministic, 9 unit tests. Analysis pipeline with Gemini (D-010).
- Deployed privately at osc-me.vercel.app (Vercel + Supabase London, invite code). Verified end to end in a browser with recorded model output (replay). **Not yet run against the live Gemini API**: the first real recording is the first live test.
- Videos over 50 MB are shrunk on the device before upload (D-012). Tested in headless Chromium: a 61 MB, 2-minute 1080p file became 22 MB in about 45 s. Not yet tested on iPhone Safari.
- Guidance text behind the info buttons (`web/src/lib/station/guidance.ts`) is a draft from standard UK OSCE teaching and needs Nevin's clinical review.
- Experiment 1 pack (v2 protocol using public demo videos; v1 run scripts kept for the short filming session): protocol, 36 balanced run scripts (`tools/gen_runs.py` regenerates them), consent form, labelling template.

## In progress
- M1 Experiment 1 (public videos): harness and first results done. Next: reduce false credit below 10% (sustained-contact rule, tighter labels, muted-audio Tier B). Still waiting on Nevin's clinical review of the manoeuvre definitions and the draft respiratory rubric.

## Next
- M1 (v2, D-006): confirm candidate videos and licences, label 20 to 40 public demos, build the evaluation harness (Gemini on YouTube URLs with clip windows), then Tier B on licensed copies. One 1-hour filming session (Tier C) before Gate 1.

## Experimental
- Experiment 1 evaluation harness (`experiments/exp01-said-vs-did/tools`): runs Gemini on YouTube clip windows and scores against human labels. Works end to end on Nevin's Mac. 8 public videos labelled by Nevin (64 rows).
- First results, 26 Nov 2026, obs-v2 prompt, 93 windows per model, 1 repeat (internal evaluation only, n is small):

| Metric | gemini-3.5-flash-lite | gemini-3.8-flash | Threshold |
| --- | --- | --- | --- |
| Detected when done | 59/59 | 59/59 | ≥85% |
| False credit when only announced | 17/32 (53%) | 7/32 (22%) | ≤10% |
| Credited steps the labeller could not see (blocked) | 2/2 | 2/2 | ≤30% |
| False alarm | 2% | 1% | — |
| Side correct | 100% | 94% | ≥90% |
| Zones correct | 69% | 93% | ≥90% |
| Cost for 93 windows | $0.10 | $0.56 | — |

  Neither model passes the false-credit threshold yet. All 7 of 3.8-flash's false credits are 2–4 s before the labelled start; flash-lite's include 10–17 s early. obs-v1 vs obs-v2 prompt made no difference for flash-lite (44% vs 46%). Total spend on Experiment 1 so far about $1.27.
- Re-analysis (no new calls): requiring the model's own contact duration ≥3 s gives 3.8-flash 59/59 detected and 0/32 false credit (flash-lite 58/59, 5/32). N=3 was chosen on this same data, so it must be confirmed on new videos. N≥4 loses real 3–4 s trachea/expansion checks. The 7 remaining 3.8-flash false credits were 0–2 s contacts at the window edge, not narration.
- Unsolved: both models credited the 2 steps the labeller marked blocked (heard, not seen), with full sides and zones. A duration rule cannot catch this; muted-video testing (Tier B) is the planned check.

## Known limitations (by design)
- Auscultation: placement only, not technique or findings.
- Single camera: the examiner will sometimes block the view, so coverage will be below 100%.

## Open questions
- Which Gemini models are served in Vertex AI `europe-west2`? Check before the pilot.
- Vercel plan pricing for commercial use: verify before M3.
