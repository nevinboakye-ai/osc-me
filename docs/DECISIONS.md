# Decisions

Numbered records. Each one has the decision, the reason, and who made it. Supersede a decision with a new entry rather than editing an old one.

## D-001 Validate the core before building the platform (2026-11-26, Nevin)
The first milestone is Experiment 1, "Said versus did". No platform features get built before Gate 1 is passed.
**Why:** published evidence (Kang et al., medRxiv 2026) shows multimodal models mark OSCE physical exams mostly from audio: visual-only agreement was about κ 0.20. Whether a single phone can confirm physical execution is the assumption the product rests on.

## D-002 First station: respiratory examination (2026-11-26, Nevin)
Cardiovascular is the second station.
**Why:** it's a standard, high-value station with gross bilateral manoeuvres (expansion, percussion) at the front and back. Limits accepted: auscultation can only be checked for placement (side and zone), not quality. Partners stay in a vest or sports top.

## D-003 Seen, not said (2026-11-26, Nevin)
Speech never earns marks for a physical step. A spoken step is used to point the system at the right moment, which is then examined more closely.

## D-004 Cheapest pipeline first (2026-11-26, Nevin)
Experiment 1 runs locally on Nevin's Mac. Gemini calls use the paid tier, through the Batch API where latency allows, with Flash-Lite models by default. Pro-class models are used only on a sample, or for clips the cheap model marks as unclear. The free Gemini tier is never used for recordings of people. Fixed infrastructure stays at $0 until the proof of concept (M2).
**Target:** $0.03 to $0.10 per assessment.

## D-005 Stack (2026-11-26, proposed by Claude, accepted with the plan)
Next.js on Vercel; Supabase in the London region; Python worker; Gemini behind a provider interface. Before any external user, AI calls move to Vertex AI `europe-west2`. See ARCHITECTURE.md.

## D-006 Public demonstration videos replace most filming (2026-11-26, Nevin)
Experiment 1 starts with 20 to 40 public respiratory demonstration videos. Gemini reads them from their YouTube URLs, with no download. Negative cases come from clipping windows, and from edited local copies only where the licence or the creator's permission allows. One short filming session of about 1 hour remains, for wrong technique, blocked views and real phone conditions, and it happens before any student uses OSC.ME.
**Why:** Nevin wants minimal filming involvement, and gold-standard demonstrations are widely available. **Accepted limits:** demonstrations show only correct technique and flatter accuracy, so they give an upper bound. Their copyright status restricts them to internal evaluation.

## D-007 Gemini Flash, not Flash-Lite, marks physical steps (2026-11-26, Nevin)
Partly supersedes D-004: physical-manoeuvre observation uses `gemini-3.8-flash` with the obs-v2 prompt. Flash-Lite may still be used for non-physical tasks (e.g. communication criteria) if it passes their thresholds.
**Why:** on 8 labelled public videos (93 clips each), Flash-Lite credited announced-but-not-yet-done steps 53% of the time, including 10–17 s early; Flash 22%, all 0–2 s contacts at the clip edge, and 0/32 with a 3 s minimum-contact rule. Zones 93% vs 69%. **Cost:** about $0.006 per 23 s clip; roughly $0.05 per full exam, about $0.10 from 1 Jan 2027 when Flash's price doubles; still within the D-004 target. **Open:** the 3 s rule must be confirmed on new videos, and both models credited steps hidden from view (Tier B, muted video).

## D-008 Build a working prototype before Gate 1 (2026-12-11, Nevin)
Partly supersedes D-001. Nevin asked for a fully working, premium prototype now, before the remaining Experiment 1 checks. The Gate 1 checks (new videos, muted-audio test, filming session) still decide whether OSC.ME is used with real students.
**Why:** to see and test the product end to end. **Guardrails kept:** formative only, draft rubric labelled as such, no report shown when AI output fails validation, invite-only accounts when hosted.

## D-009 Prototype hosting: Vercel + Supabase, London (2026-12-11, Nevin)
The app lives in `web/` and runs on Vercel (region `lhr1`) with Supabase (London) for Postgres and a private Storage bucket. Without Supabase settings it runs fully locally. Accounts use the app's own email and password sign-in (scrypt hashes, signed session cookie) with an invite code, instead of Supabase Auth, to keep the prototype small. Only the server talks to Supabase (service role key); RLS is enabled with no policies, so the public anon key can read nothing.
**Accepted limits:** marking runs inside the request's `after()` window (up to 300 s on Vercel); a stuck job is marked failed after 8 minutes and can be retried. Gemini runs on the Gemini API (not yet Vertex AI `europe-west2`, see D-005) — move before any external users.

## D-010 Pipeline: one survey pass, then targeted re-checks (2026-12-11, proposed by Claude)
Gemini watches the whole recording once (observations, announcements, communication items), then re-checks up to 6 moments: steps that were announced but not seen, contact under 6 s, a view that wasn't clear, or unclear sides. Speech only chooses where to look. Re-check results replace the survey observation for that step. The engine then applies D-007's 3-second minimum contact, never credits out-of-view steps, and gives partial marks for missing zones or sides.

## D-011 Location hints are display-only (2026-12-13, proposed by Claude, Nevin asked for the overlay). Withdrawn the same day: Nevin found the overlay unreliable, so the hints and the video overlay were removed. Prompt back to survey-v1.
For the video overlay, Gemini also returns approximate positions: a box around the examined region and each contact point with side and zone. These only draw the overlay. The engine never reads them, a malformed value is dropped rather than failing the report, and a unit test checks that marks are identical with and without them. The overlay is labelled approximate. If live tests show they are unreliable, we can drop or replace them (for example with on-device pose tracking) without touching marking.

## D-012 Shrink large videos in the browser (2026-12-13, Nevin)
Supabase's free plan caps uploads at 50 MB. Videos over the limit are re-encoded on the student's device (WebCodecs via mediabunny) to 540p at 24 fps, with the bitrate sized to fit, before upload. Audio is kept for communication marks. In-site recording uses 540p at about 420 kbps, so about 12 minutes fits without re-encoding. The AI watches at low resolution, so marking loses nothing. Chosen over Supabase Pro (paid).

## D-013 Live feedback = on-device framing coaching, not live marking (2026-12-13, proposed by Claude, Nevin asked for live feedback)
Live marking with Gemini's streaming API sees about one low-quality frame a second, which is too coarse for "seen, not said" and costs more. Instead the recorder runs a small pose model on the device to check that the patient, both people and hands are in frame, with enough light. Practice mode keeps showing silent visual warnings while recording (nothing spoken, so nothing gets into the recording); Exam mode shows only a countdown. Marks still come only from the full analysis after upload. Early marks are shown on the processing screen only once they are final (not waiting on a re-check).
