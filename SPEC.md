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

Angles are starting points, tunable per exercise.

## Flow
1. Pick exercise, target reps, optional lowering time.
2. Tap Start (unlocks voice on iPhone), 5-second countdown.
3. Big count on screen, voice says each rep, "Two to go" near target.
4. Set ends on Done, or 10 s with no rep.
5. Result: reps, lowering times, fast reps, cues given.

## Cues
- Lowering faster than target: "Slow down".
- Lifting 40% slower than early reps: "About two left".
- Range 15° shallower than early reps and within 10° of the bottom line: "Range is dropping".
- Pushup hips sagging: "Squeeze glutes".
- Each cue once per set. Never "one more" or "push".

## Technical
- MediaPipe Pose Landmarker lite, GPU with CPU fallback, 20–30 fps target.
- Angle smoothing, state machine with hysteresis, rep at least 0.6 s; joints lost > 1 s: "I lost you".
- Screen wake lock while counting; camera off on Done or when the tab is hidden.
- No video stored or sent. Settings in localStorage.

## Build plan
0. **Now:** publish to GitHub Pages, test one pushup set on an iPhone, tune from the report.
1. Pushups, pike pushups, hold timers.
2. Single-leg squats with left/right switching.
3. Tempo and quality warnings everywhere.
4. Rows, RDLs, pull-ups.

## Done when
- Counts within 1 rep of a hand count on 19 of 20 sets.
- Holds within 1 s of a stopwatch.
- A set needs at most 2 taps from start to result.
