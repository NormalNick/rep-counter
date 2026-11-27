# Rep Counter: notes for Claude Code

## What this is
A phone web page that uses the camera to count reps and time holds live, with voice cues, for home bodyweight training. Anyone can open it. Spec and change history: `docs/SPEC.md`. All plans (current work and roadmap): `docs/PLAN.md`.

## Files
- `index.html`: the page. `rep-logic.js`: pure rep logic (ES module). `dev-mode.js`: `?dev=1` switch, classic script in `<head>`.
- Tests: `node --test tests/`. Visual report: `node tests/build-report.mjs` (re-run after logic changes).

## How to work here
- **Plan first** for anything beyond a small fix: add the steps and tests to `docs/PLAN.md`, review it with the user, and don't start until they approve. Ask before every commit and push.
- **Ask, don't guess:** if a request is unclear or conflicts with this file or SPEC, say so before coding.
- **Surgical changes:** touch only what the task needs. Keep the compact style of `index.html`; don't reformat, rename or tidy nearby code. Remove only what your change made unused.
- **Done means:** `node --test tests/` passes; counting changes get a scenario from a real phone report in `tests/scenarios.mjs`; UI changes are checked at 375 px in normal mode and with `?dev=1`; `docs/SPEC.md` change history is updated.
- **Developer-only UI** gets the `.dev-only` class.

## The problem it solves
A claude.ai artifact can't use the camera: the artifact frame blocks camera access and no artifact capability provides it. So camera-based rep counting can't live inside an artifact. This app fills that gap as a separate page; results go back to Claude with **Copy result** (a short text to paste).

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
- Pushups use elbow angle; bottom < 100°, top > 150°. Angles can be tuned only in developer mode (`?dev=1`); everyone else uses the defaults. Reps while the hips are well below the shoulders (kneeling, standing up) don't count.
- Side view: uses the arm nearest the camera (shoulder depth, voted over the first 10 tracked frames).

## Style
Barlow Condensed / Barlow, teal accent (#255F73 light, #6AB3CB dark). Phone-first, 44px+ tap targets, big numbers readable from 8 ft. Plain, kind wording.
