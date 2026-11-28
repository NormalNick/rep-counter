# Rep Counter: spec

## Problem
The camera can't run inside a claude.ai artifact, so a training tracker built as an artifact can't count reps from video. This page runs outside claude.ai, does the camera work, and hands back a text report to paste into Claude.

## Goal
Count reps and time holds live from a phone propped on the floor, with voice cues that keep sets safe, and show tempo and left vs right differences.

## Exercises
| Exercise | Mode | One rep / clock runs when | Phase |
| --- | --- | --- | --- |
| Pushup, pike pushup | Reps | Elbow < ~100°, then > ~150°, body not upright | 0–1 |
| Crow, tuck L-sit, wall handstand, hollow body, side plank | Hold | Position held (feet up, hips up, body in line) | 1 |
| Pistol, split squat, step-down | Reps, L then R | Knee bends and straightens | 2 |
| Row, RDL, single-leg deadlift, pull-up | Reps | Hinge or pull and back | 4 |

Angles are starting points, tunable per exercise in developer mode. Phases and all other plans: [PLAN.md](PLAN.md).

## Flow
1. Pick exercise, target reps, optional lowering time.
2. Tap Start (unlocks voice on iPhone), 5-second countdown.
3. Big count on screen, voice says each rep, "Two to go" near target.
4. Set ends on Done, or 10 s with no rep.
5. Result: reps, lowering times, fast reps, cues given. **Copy result** copies a short text to paste into Claude.

## Developer mode
- Open the page with `?dev=1` to turn it on; it's saved on the device. A **Developer mode** link at the bottom of the page turns it on; **Back to normal mode** at the top, or `?dev=0`, turns it off.
- Only in developer mode: Phone check card, fps and elbow-angle readout, angle sliders, phase names, your own count, test report and Copy report.
- Anything marked `.dev-only` is hidden unless `<html>` has the `dev` class.

## Cues
- Lowering faster than target: "Slow down".
- Lifting 40% slower than early reps: "About two left".
- Range 15° shallower than early reps and within 10° of the bottom line: "Range is dropping".
- Pushup hips sagging: "Hips dropping" (says what it saw, not an order).
- Each cue once per set. Never "one more" or "push".

## Technical
- MediaPipe Pose Landmarker lite, GPU with CPU fallback, 20–30 fps target.
- Angle smoothing, state machine with hysteresis, rep at least 0.6 s; joints lost > 1 s: "I lost you".
- Screen wake lock while counting; camera off on Done or when the tab is hidden.
- No video stored or sent. Settings in localStorage.

## Code and tests
| File | What it holds |
| --- | --- |
| `index.html` | The page: layout, camera, voice, set flow |
| `rep-logic.js` | Pure logic (ES module): `angle`, `isUpright`, rep state machine `step`, range cue `rangeDropping` |
| `dev-mode.js` | Developer-mode switch, a classic script in `<head>` so dev content never flashes |
| `tests/*.test.mjs` | Run with `node --test tests/` |
| `tests/scenarios.mjs` | Elbow-angle paths from real phone reports, shared by tests and report |
| `tests/build-report.mjs` | `node tests/build-report.mjs` writes `tests/report.html`, a visual report that opens from disk (not committed; build it when you need it) |

## External dependencies
The page downloads these at load time and never sends anything back. Each host sees the visitor's IP address and browser, as with any website.

| Dependency | Host | Size | Used for | If it's down |
| --- | --- | --- | --- | --- |
| The page (`index.html`) | GitHub Pages (normalnick.github.io) | ~25 KB | Everything | Nothing loads |
| MediaPipe Tasks Vision 1.2.2 (`vision_bundle.mjs`, WASM) | cdn.jsdelivr.net | ~3.3 MB | Pose tracking engine | No counting |
| Pose Landmarker lite model (float16) | storage.googleapis.com | ~5.8 MB | Pose model | No counting |
| Barlow, Barlow Condensed fonts | fonts.googleapis.com, fonts.gstatic.com | ~150 KB | Look only | Falls back to system fonts |
| Voices (speechSynthesis) | Built into the phone | none | Spoken cues | n/a |

## Done when
- Counts within 1 rep of a hand count on 19 of 20 sets.
- Holds within 1 s of a stopwatch.
- A set needs at most 2 taps from start to result.

## Change history
Newest first. Plans: [PLAN.md](PLAN.md).

### Ready for end users ([plan](PLAN.md))
- **2026-11-28, step 7:** final checks: 37 tests pass, the Impeccable detector finds nothing in `index.html`, and the page shows no console errors or sideways overflow at 375 px and on desktop, in both modes.
- **2026-11-28, step 6:** setup: the slow-lowering reminder is **Off / 2 s / 3 s** (old saved values fall back to Off); camera buttons say Front / Back; Exercise and Target reps sit side by side; every control is at least 44 px tall; selected text uses the teal accent.
- **2026-11-28, step 5:** result screen: the count as a large headline ("12 pushups") with a plain summary (misses during the set, quick lowering, hips dropping, leaving the app; misses after the last rep are ignored), above setup, with **Start next set**. Per-rep lowering times only with the reminder on or in developer mode. Done during the countdown goes back to setup quietly. The first rep's lowering time no longer includes a plank hold.
- **2026-11-28, phone test feedback:** the camera screen's top label is 20% larger (2.4rem) in normal capitalization instead of all caps, so it still fits on one line.
- **2026-11-28, step 4:** camera screen readable from 8 ft: the 5-4-3-2-1 countdown fills the big number with "Get in position" under it; the top label shows only coaching words, larger (2rem); VoiceOver reads only the cue line. Developer mode: the fps label sits in the bottom row.
- **2026-11-28:** the hip cue says "Hips dropping" (was "Squeeze glutes"): what the app saw, not an order. The developer report lists cues in the spoken words, e.g. `Hips dropping at 22.4s`.
- **2026-11-28, phone test feedback:** "Squeeze glutes" also needs straight legs (knee over 150°), so kneeling to get up no longer triggers it. The developer report shows when each cue played.
- **2026-11-27, phone test feedback:** "Squeeze glutes" only when the hips drop below the shoulder–ankle line for about 0.5 s; getting up (hips going up) no longer triggers it.
- **2026-11-27, phone test feedback:** the app picks the arm nearest the camera (by shoulder depth over the first 10 tracked frames), not the one rated most visible: it had followed the far arm, which hides at the bottom, and counted 0 of 6. The developer report adds a Tracking line: losses, time lost, lowest elbow angle.
- **2026-11-27, step 3:** Start shows "Loading tracker…" (disabled) until the tracker is ready; if it fails, it becomes "Try again" (reloads). Camera errors close the camera screen and explain the fix under Start (blocked, no camera, in use). The voice log in the report resets each set.
- **2026-11-27:** all plans moved into `PLAN.md`, including the phase roadmap that was in this file.
- **2026-11-27:** links to switch modes: **Developer mode** at the bottom of the page, **Back to normal mode** at the top in developer mode; README links straight to `?dev=1`.
- **2026-11-27, phone test feedback:** a line under Start says to turn off silent mode (the iPhone silent switch mutes the spoken count, and a web page can't detect it).
- **2026-11-27, phone test feedback:** the count on the camera screen is about twice as big (62% of the screen width, at most 45% of its height).
- **2026-11-27, code review fixes.**
  - **Copy result** for everyone: date, exercise, reps, average tempo, spoken cues. Developer mode copies the full report.
  - If the tracker fails to load, a line under Start says so.
  - Saved angle tweaks apply only in developer mode; everyone else counts with the defaults (100°/150°).
  - Developer mode still works by URL when storage is blocked.
  - The result line shows the spoken cue words, not internal names.
  - `tests/report.html` is no longer committed.
- **2026-11-27, step 2: developer mode.**
  - `?dev=1` / `?dev=0` switch in `dev-mode.js`; developer content marked `.dev-only`.
  - New title "Rep Counter" and subtitle "Counts your reps out loud. Video stays on your phone."
  - Phase names show in developer mode only.
  - Done stays bottom right.
  - 4 tests.
- **2026-11-27, step 1: logic moved to `rep-logic.js`, no behaviour change.**
  - 10 tests built from the phone reports.
  - Self-contained visual test report (`tests/build-report.mjs`).
- **2026-11-27: design review.** Score 23/40; five issues, all taken into the plan.

### Earlier
- **2026-11-27:** external dependencies documented.
- **2026-11-26:** range cue only near the bottom line (deep reps no longer trigger it).
- **2026-11-26:** default top line 150° (a 155° rep was missed); reps while getting up are ignored; rep times in the report.
- **2026-11-26:** the report logs uncounted reps with reasons, top angles and voice events.
- **2026-11-25:** Phase 0 page published on GitHub Pages.
