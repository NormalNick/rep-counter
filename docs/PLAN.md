# Rep Counter plans

All plans live in this file: the current change first, then the [roadmap](#roadmap) of later phases.

**Now: make the page ready for end users, with a developer mode.** What's been built is in the change history in [SPEC.md](SPEC.md#change-history).

Source: the design review on Nov 27, 2026 (score 23/40, saved in `.impeccable/critique/`, local only and not in git). It fixes all five priority issues. The rep-counting logic stays the same.

**Status:** steps 1–2 done and live, plus fixes from code review and phone tests (Nov 27, 2026). Steps 3, 3b, 3c, 3d, 4, 5 and 6 done and pushed. Step 7: checks done (Nov 28, 2026); waiting for the user's OK to commit and push.

## Resume in a new session
1. Read `CLAUDE.md` (rules and how to work) and `docs/SPEC.md` (what's built, change history).
2. Run `node --test tests/`: all tests should pass (37 at the end of step 6).
3. Preview: `.claude/launch.json` (local only) serves the page at http://127.0.0.1:8777. Check at 375×812, in normal mode and with `?dev=1`.
4. Work one step at a time: tests first, then code, then the browser check. After each step, mark it DONE here, add a line to the SPEC change history, and ask the user before committing and pushing.
5. Only the user can do the real check: a set on their iPhone. Ask them to paste **Copy result**, or the full report from developer mode.

## Approach
- Work in small steps. Each step gets its tests first, then the code, then a check.
- Pure logic (rep state machine, range cue, result text and summary) goes in `rep-logic.js`, a plain ES module that `index.html` imports, with no build step. The tests import the real code. The developer-mode switch lives in its own classic script, `dev-mode.js` (see step 2).
- Tests: `tests/*.test.mjs`, run with `node --test tests/`. They cover the phone reports so far (the 155° miss, getting up, the 74° range cue). New counting tests use paths from real reports in `tests/scenarios.mjs`.
- Browser checks: the page at phone size (375×812) and on desktop after each UI step.
- Nothing is committed or pushed until the user has seen it and said yes.

## Steps

### 1. Move logic into `rep-logic.js` (no behavior change) — DONE
- Move `step`, `rangeDropping` and the angle helpers into `rep-logic.js` as exports.
- Tests: turn the earlier simulations into lasting tests:
  - a rep topping out at 155° counts with a 150° top line
  - a rep while getting up is logged as "body upright"
  - a 74° rep doesn't trigger "Range is dropping"; a 92° one does
  - too-quick, not-deep-enough and arms-not-straight reps are logged correctly
- Check: the tests pass; one pushup set in the browser preview still loads with no errors.
- **Done:** `rep-logic.js` exports `angle`, `isUpright`, `step`, `rangeDropping`. 10 tests in `tests/rep-logic.test.mjs`, with shared scenarios in `tests/scenarios.mjs`.
  - Added: `node tests/build-report.mjs` writes `tests/report.html`, a self-contained visual report of the scenarios that opens straight from disk. Re-run it after changing the logic or the scenarios.

### 2. Developer mode (issue 1, P0) — DONE
- **Turn on or off:** opening the page with `?dev=1` turns it on and saves that on the phone; `?dev=0` turns it off. A tiny script in `<head>` sets a `dev` class before the page draws, so developer content never flashes.
- **How content is hidden:** anything marked `.dev-only` is hidden unless developer mode is on.
- **Developer mode only:**
  - the Phone check card
  - the fps label and the elbow-angle readout on the camera screen
  - Fine-tune the angles
  - "Your own count", the Test report and Copy report
  - phase names (Top / Lowering / Bottom / Lifting)
  - raw error text
- **Top of the page in developer mode:** a "Developer mode · Back to normal mode" line. In normal mode, a **Developer mode** link at the bottom turns it on.
- **Copy changes:**
  - Page title: "Rep Counter".
  - Subtitle: "Counts your reps out loud. Video stays on your phone."
- Tests: the dev-mode switch (`?dev=1` → on and saved; `?dev=0` → off; no parameter → keeps the saved value).
- Check in the browser: without `?dev=1` none of the developer text appears; with it, all of it does.
- **Done:**
  - The switch is `devModeOn()` in `dev-mode.js`, a classic script in `<head>` (a module would run after the page draws). The setting is saved as `rc_dev` in localStorage.
  - 4 tests in `tests/dev-mode.test.mjs`.
  - The browser check passed at phone size in both modes, with no console errors.
  - Pulled forward from step 4: Done stays bottom right, and the empty top label is hidden.
  - After code review: normal users get **Copy result** (a short text to paste into Claude); saved angle tweaks apply only in developer mode.

### 3. Loading and errors on the Start button (issue 2, P1) — DONE
- **Already done:** the "Couldn't load the tracker" line under Start (code review), and "Turn off silent mode to hear the count." under Start (phone test: the silent switch mutes the voice).
- **Voice log:** reset `voiceLog` at the start of each set in `startSet()`; the numbers add up across sets today, which makes the report misleading.
- **Start button:**
  - Shows "Loading tracker…" (disabled) until the model is ready, then "Start set".
  - If the model fails, it becomes "Try again" (reloads the page). Change the existing `goMsg` line to "Couldn't load the tracker. Check your internet connection and try again."
  - Keep `say("Ready")` in the Start click handler: iOS only allows speech after a tap.
- **Camera errors** close the camera screen and show a plain message under Start (in `goMsg`; today the camera screen stays open showing "No camera"):
  - **Blocked:** "Camera is blocked. In Safari, tap aA in the address bar, then Website Settings → Camera → Allow. Then tap Start set again."
  - **No camera found:** "No camera found on this device."
  - **Anything else:** "Couldn't start the camera. Close other apps that use it, then try again."
- Check in the browser: the button changes from loading to ready. Blocking the camera in the preview shows the blocked message.
- **Done:** `cameraErrorText()` in `rep-logic.js` picks the message from the error name (1 test). Browser check at 375 px passed in both modes: loading → ready, blocked and no-camera messages, camera screen closes, no console errors. Not checked: the "Try again" path (needs the tracker download to fail).

### 3b. Fix: the far arm gets picked (phone report, Nov 27) — DONE
- **Report:** left side to the camera, daylight, 6 pushups: 0 counted, 0 not counted, about 8 "I lost you", "right side" picked. The app followed the arm behind the body: it shows when straight and is hidden at the bottom, so no rep ever reached the bottom line.
- **Cause:** the side is locked on the first frame where one arm's visibility is ≥ 0.5. MediaPipe often gives the hidden arm high visibility too, so the far arm can win.
- **Second report (pike pushups, light on):** 6 of 6 counted, left arm picked. Both the light and the picked arm changed, so it doesn't show which one mattered. Voice was asked 30 times; the countdown, counts and "Set done" explain about 14, so the other ~16 were probably "I lost you" (or "Slow down"), even in a good set.
- **Order:** both fixes at once (user's choice).
- **Fix:** pick the arm nearest the camera by depth (`z`, smaller = closer): a pure `nearSide(frames)` in `rep-logic.js` takes the shoulders from the first 10 frames where both are seen and votes. Visibility still decides whether the chosen arm is tracked.
- **Report (developer mode):** add a line `Tracking: lost 8× (12.3 s), lowest elbow 142°`, so the next report shows whether the fix worked.
- Tests first:
  - `nearSide`: left shoulder closer in most frames → "L", even when the right arm's visibility is higher; mirrored case → "R".
  - a scenario from this report: a path that only shows angles above 145° (arm lost below) counts 0 reps and skips none, documenting the symptom.
- Check: tests pass; the preview loads with no errors at 375 px in both modes. The real check is your next set, left side to the camera.
- **Done:** `nearSide()` and `trackingText()` in `rep-logic.js` (4 tests, plus the far-arm scenario in the visual report). Counting waits for the first 10 tracked frames to pick the arm. Not checked in the preview: a real set (no person on camera); the next phone report is the check.
- **Phone check passed:** pushups, left side to the camera: left side picked, `Tracking: lost 0× (0.0 s), lowest elbow 56°`, 6 of 6 counted.

### 3c. Fix: "Squeeze glutes" while getting up (phone report, Nov 27) — DONE
- **Report:** "Squeeze glutes" fired in 3 of 4 pushup reports. In the last one the user was getting up, not sagging.
- **Cause:** the cue fires when the shoulder–hip–ankle angle is under 160° for 9 frames (about 0.15 s at 60 fps). Any bend counts: hips piking up or knees dropping to get up bend it just as much as a sag.
- **Fix:** a pure `sagging(shoulder, hip, ankle, aspect)` in `rep-logic.js`: true only when the hip is **below** the shoulder–ankle line (toward the floor in the image) and the hip angle is under 160°. The bend has to last about 0.5 s (30 frames) instead of 9.
- Tests first: straight plank → false; hips dropped → true; hips piked up (getting up) → false; the same for both facing directions.
- Check: tests pass; the preview loads with no errors at 375 px in both modes. The real check: a set that ends with getting up, and the report shows no "sag" cue.
- **Done:** `sagging()` in `rep-logic.js` (1 test, both facing directions); the cue needs 30 frames in a row. Preview loads with no errors in both modes. Not checked: a real set.

### 3d. Fix: "Squeeze glutes" while kneeling to get up (phone report, Nov 28) — DONE
- **Wording (user's choice):** the cue says "Hips dropping" instead of "Squeeze glutes": an observation, not an order. The developer report uses the same words.
- **Report:** after the 3c fix, "Squeeze glutes" still played at the end of a set. The user got up knees down first. The report shows the getting up: "body upright" twice and the elbow down to 31° after the last rep.
- **Cause:** with the knees down, the hips sink below the shoulder–ankle line, which `sagging()` reads as a sag. Shoulder, hip and ankle alone can't tell kneeling from sagging.
- **Fix:** `sagging()` also takes the knee and needs straight legs: knee angle (hip–knee–ankle) above 150°. In a real sag the legs stay straight; kneeling bends the knee to about 90°. The knee must be seen (visibility > 0.5) for the check to run.
- **Report (developer mode):** cues show when they played, e.g. `Cues: sag at 22.4s`, so the next report proves the timing.
- Tests first: hips dropped with straight legs → true; hips dropped with the knee bent to 90° (kneeling) → false; the 3c cases still pass with straight legs.
- Check: tests pass; the preview loads with no errors at 375 px in both modes. The real check: a set ending knees down, with no "sag" cue.
- **Done:** `sagging()` takes the knee (1 new test; the old 3-point rule was shown to flag the kneeling pose as a sag, in both facing directions). The page checks knee visibility too. Developer report: `Cues: Hips dropping at 22.4s`. Preview loads with no errors in both modes.
- **Phone check passed:** 6 pushups, knees down to get up: 6 of 6 counted, `Cues: none`, tracking lost 0×.

### 4. Camera screen readable from 8 ft (issue 3, P1) — DONE
- **Countdown:** the 5-4-3-2-1 goes in the big number, with "get in position" under it (today it shows in the small `msg` line).
- **Top label:** coaching words only ("Starting camera…", "Straighten your arms", "Can't see your arm"). It's larger (2rem). It clears once you're tracked again. (Hidden when empty: done in step 2.)
- **Count size:** done early after a phone test: about twice as big, sized to the screen.
- **VoiceOver:** only the cue line is read aloud, not the whole screen.
- **Done button:** stays bottom right when the developer readout is hidden. (Done in step 2.)
- Check: the camera screen in the browser preview at phone size. The real check is your next set on the phone.
- **Done:** checked at 375 px in both modes with a fake camera (a canvas stream): countdown in the big number with "Get in position" under it; the target ("of 12") appears at Go, so the countdown never reads "5 of 12"; top label 2rem with letter spacing .02em so "Straighten your arms" fits on one line (321 px of 344); `aria-live` only on the cue line. In developer mode the fps label moved to the bottom row next to the elbow readout, so the top label keeps its line. UI only, so no new unit tests (25 pass).
- **Phone check:** 6 of 6, no cues, tracking lost 0×. The top label was "a bit small" from 8 ft, so it's now 2.4rem in normal capitalization (all caps at that size wraps): "Straighten your arms" is 331 px of 344 at 375 px wide, on one line in both modes.

### 5. Result screen (issue 4, P1) — DONE
- **Placement:** the result card moves above setup, and the page scrolls to the top after a set.
- **Headline:** the count, large: "**12** pushups" (or "1 pike pushup").
- **Data needed first:**
  - Store skipped reps as `{why, at}` objects, not strings, so misses after the last rep can be dropped. The report and the tests in `tests/rep-logic.test.mjs` format them back as "why at 3.5s".
  - `endSet()` takes a reason (`auto`, `done` or `hidden`) instead of the `auto` boolean, so the summary can say the app was switched.
- **Summary:** one or two plain sentences, built by a tested `summary()` in `rep-logic.js`, next to `resultText()` (used by Copy result). Keep the two consistent; Copy result can include the summary sentence:
  - "2 not counted: not low enough." Misses after your last counted rep are ignored, because that's you getting up.
  - With the reminder on: "Nice steady lowering." or "3 reps were quick on the way down."
  - "Hips dropped during rep 4." (the words of the cue, never internal labels; record the rep number when the cue plays)
  - "The set stopped when you left the app." when you switched apps.
  - No reps: "No reps counted. Check that your arm shows from shoulder to wrist."
  - Otherwise: "Nice work."
- **First rep's lowering time:** a phone report showed 4.4 s on rep 1 against about 0.9 s on the others, probably the time held in plank before starting. Prove it with a test first (a path that holds near the top, drifting a few degrees, before lowering), then fix it in `step()` in `rep-logic.js`, where `tPeak` is set. It inflates the average in Copy result.
- **Per-rep lowering times:** shown only when the slow-lowering reminder is on, or in developer mode.
- **Next set:** a **Start next set** button under the rest reminder.
- **Done during the countdown:** goes back to setup quietly, with no empty result.
- Tests: `summary()` on real report data (the 12/12 set, the set with misses after getting up, no reps, the reminder on with fast reps, the app being switched).
- Check: in the browser, a result shown from saved test data at phone size.
- **Done:**
  - `skipText()`, `summary()` and `repWord()` in `rep-logic.js`; skipped reps are `{why, at}`. 11 new tests, from real reports where there is one. Misses are named in plain words ("not low enough", "too quick", "arms not straight at the top", "not in pushup position").
  - First rep's lowering: reproduced (a 3 s plank drifting 7° read 2.4 s for a 0.5 s lowering). Cause: `tPeak` froze once the angle drifted more than 3° below the peak. Fix: at the top, a frame falling slower than 20°/s still counts as holding. Other tempo tests unchanged.
  - Result card above setup with the headline, summary and **Start next set**; the developer stats line (`resLine`) is developer-only. Copy result is unchanged (no summary line yet).
  - Browser check at 375 px in both modes with a fake camera: Done during the countdown goes back quietly; a 0-rep set shows "0 pushups" and the no-reps sentence at the top of the page; the report says "ended with Done"; Start next set opens the camera. A set with real reps wasn't possible in the preview.

### 6. Setup labels and tap targets (issue 5, P2) — DONE
- **Slow-lowering reminder:** "Lowering target (sec)" becomes a segmented control: **Off / 2 s / 3 s**. Old saved values other than 0, 2 or 3 fall back to Off.
- **Camera:** "Front" / "Back" (today "Front (see the count)"). The tip explains that the front camera lets you see the count.
- **Layout:** Exercise and Target reps sit side by side.
- **Tap targets:** at least 44 px for the menu, the fields, and, in developer mode, "Fine-tune the angles" and the sliders.
- **Browser defaults:** the text-selection colour uses the teal accent (links already do).
- Check in the browser: nothing wraps or overflows at 375 px, and tap targets are measured at ≥ 44 px.
- **Done:** `tempoChoice()` in `rep-logic.js` (1 test: a saved 2.5 shows Off). The reminder is labelled "Slow-lowering reminder". Measured at 375 px in developer mode with the angles open: every menu, field, button, "Fine-tune the angles" and the sliders are ≥ 44 px tall (the menu was 43 px, so menus and fields now have a 44 px minimum); no sideways overflow; no segment button wraps. The selection colour wasn't measured (the browser can't read it back).

### 7. Final checks, then your OK
1. `node --test tests/` passes.
2. The Impeccable detector is clean on `index.html`.
3. Browser at 375 px and desktop, with and without `?dev=1`: screenshots for the user.
4. Docs: README notes developer mode (`?dev=1`); CLAUDE.md lists `rep-logic.js` and the tests. (Done early.)
5. **Show the user the changes and wait for their yes before committing and pushing.**
6. After the push: the user does one pushup set on the iPhone, in normal mode and with `?dev=1`.
- **Checks done (Nov 28):** 37 tests pass; `impeccable detect index.html` finds nothing (also with `--no-config`); at 375 px and 1280 px, in both modes, no console errors and no sideways overflow. Screenshots in `screenshots/step7/` (local only). Left: the user's OK (5) and the iPhone set (6).

## Not in this change
- Mute button, fixing a wrong count, hold timers (next phase).
- Self-hosting the libraries (decided against).

## Roadmap
Phases referred to in the Exercises table in [SPEC.md](SPEC.md#exercises).

0. Publish to GitHub Pages, test pushups on an iPhone, tune from the report. **Done.**
1. Pushups and pike pushups (**done**), then hold timers: crow, tuck L-sit, wall handstand, hollow body, side plank.
   - **Now:** this plan (ready for end users).
   - **Next:** hold timers, mute button, fixing a wrong count.
2. Single-leg squats with left/right switching: pistol, split squat, step-down.
3. Tempo and quality warnings everywhere.
4. Rows, RDLs, single-leg deadlifts, pull-ups.
