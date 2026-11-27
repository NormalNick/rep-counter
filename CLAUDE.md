# Rep Counter: notes for Claude Code

## What this is
A phone web page that uses the camera to count reps and time holds live, with voice cues, for home bodyweight training. Anyone can open it. Spec and change history: `docs/SPEC.md`. Current work: `docs/plan-end-user-ready.md`.

## Files
- `index.html`: the page. `rep-logic.js`: pure rep logic (ES module). `dev-mode.js`: `?dev=1` switch, classic script in `<head>`.
- Tests: `node --test tests/`. Visual report: `node tests/build-report.mjs` (re-run after logic changes).

## The problem it solves
A claude.ai artifact can't use the camera: the artifact frame blocks camera access and no artifact capability provides it. So camera-based rep counting can't live inside an artifact. This app fills that gap as a separate page; results go back to Claude as a copied text report.

## Hard constraints
- **Static page on GitHub Pages**, not an artifact. HTTPS is required for the camera. No build step: plain files served as they are (`index.html`, `rep-logic.js`, `dev-mode.js`).
- **Must work in iOS Safari.** speechSynthesis only works after a tap, so speak in the Start button's click handler. Use `playsinline muted` on the video. Hold a screen wake lock while counting.
- **Privacy:** pose tracking runs on the phone; never upload or store video or frames. Save only numbers, in localStorage.

## Safety rules
- Cues only slow the user down, shorten or end a set. Never "one more" or "push".
- Voice-only feedback during holds on the hands or upside down (crow, L-sit, handstand).
- Keep simple rest and stop rules visible (e.g. stop if dizzy or in pain).
- If tracking is unsure, leave the count blank rather than guess.

## Tech
- MediaPipe Tasks Vision (`@mediapipe/tasks-vision`, pinned) from jsdelivr; `pose_landmarker_lite` model; GPU delegate with CPU fallback.
- Rep counting: smoothed joint angle + state machine with hysteresis (arming, top, lowering, bottom, lifting, top = one rep); a rep takes at least 0.6 s.
- Pushups use elbow angle; default bottom < 100°, top > 150°, tunable per exercise. Reps while the hips are well below the shoulders (kneeling, standing up) don't count.
- Side view: uses the arm the camera sees best.

## Style
Barlow Condensed / Barlow, teal accent (#255F73 light, #6AB3CB dark). Phone-first, 44px+ tap targets, big numbers readable from 8 ft. Plain, kind wording.
