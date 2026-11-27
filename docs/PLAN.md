# Rep Counter plans

All plans live in this file: the current change first, then the [roadmap](#roadmap) of later phases.

**Now: make the page ready for end users, with a developer mode.** What's been built is in the change history in [SPEC.md](SPEC.md#change-history).

Source: the design review on Nov 27, 2026 (score 23/40, saved in `.impeccable/critique/`). It fixes all five priority issues. The rep-counting logic stays the same.

**Status:** steps 1–2 done and live, plus fixes from code review and phone tests (Nov 27, 2026). Next: step 3.

## Approach
- Work in small steps. Each step gets its tests first, then the code, then a check.
- Move the pure logic (rep state machine, range cue, result summary) into `rep-logic.js`. It's a plain ES module that `index.html` imports; there's still no build step. This lets the tests import the real code instead of copying it. The developer-mode switch lives in its own classic script, `dev-mode.js` (see step 2).
- Tests: `tests/*.test.mjs`, run with `node --test tests/`. They cover the reports you've already sent (the 155° miss, getting up, the 74° range cue) plus the new summary text.
- Browser checks: I check the page in the built-in browser at phone size (375×812) and on desktop after each UI step.
- Nothing is pushed until you've seen it and said yes.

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

### 3. Loading and errors on the Start button (issue 2, P1)
- **Already done:** the "Couldn't load the tracker" line under Start (code review), and "Turn off silent mode to hear the count." under Start (phone test: the silent switch mutes the voice).
- **Voice log:** reset the voice numbers at the start of each set; they add up across sets today, which makes the report misleading.
- **Start button:**
  - Shows "Loading tracker…" (disabled) until the model is ready, then "Start set".
  - If the model fails, it becomes "Try again" (reloads the page), with the line "Couldn't load the tracker. Check your internet connection and try again."
- **Camera errors** close the camera screen and show a plain message under Start:
  - **Blocked:** "Camera is blocked. In Safari, tap aA in the address bar, then Website Settings → Camera → Allow. Then tap Start set again."
  - **No camera found:** "No camera found on this device."
  - **Anything else:** "Couldn't start the camera. Close other apps that use it, then try again."
- Check in the browser: the button changes from loading to ready. Blocking the camera in the preview shows the blocked message.

### 4. Camera screen readable from 8 ft (issue 3, P1)
- **Countdown:** the 5-4-3-2-1 goes in the big number, with "get in position" under it.
- **Top label:** coaching words only ("Starting camera…", "Straighten your arms", "Can't see your arm"). It's larger (2rem) and hidden when empty. It clears once you're tracked again.
- **Count size:** done early after a phone test: about twice as big, sized to the screen.
- **VoiceOver:** only the cue line is read aloud, not the whole screen.
- **Done:** stays bottom right when the developer readout is hidden.
- Check: the camera screen in the browser preview at phone size. The real check is your next set on the phone.

### 5. Result screen (issue 4, P1)
- **Placement:** the result card moves above setup, and the page scrolls to the top after a set.
- **Headline:** the count, large: "**12** pushups" (or "1 pike pushup").
- **Summary:** one or two plain sentences, built by a tested `summary()` function:
  - "2 not counted: not low enough." Misses after your last counted rep are ignored, because that's you getting up.
  - With the reminder on: "Nice steady lowering." or "3 reps were quick on the way down."
  - "Cues: Squeeze glutes." (the words spoken, never internal labels)
  - "The set stopped when you left the app." when you switched apps.
  - No reps: "No reps counted. Check that your arm shows from shoulder to wrist."
  - Otherwise: "Nice work."
- **First rep's lowering time:** a phone report showed 4.4 s on rep 1 against about 0.9 s on the others, probably the time held in plank before starting. Prove it with a test first, then fix it, since it inflates the average in Copy result.
- **Per-rep lowering times:** shown only when the slow-lowering reminder is on, or in developer mode.
- **Next set:** a **Start next set** button under the rest reminder.
- **Done during the countdown:** goes back to setup quietly, with no empty result.
- Tests: `summary()` on real report data (the 12/12 set, the set with misses after getting up, no reps, the reminder on with fast reps, the app being switched).
- Check: in the browser, a result shown from saved test data at phone size.

### 6. Setup labels and tap targets (issue 5, P2)
- **Slow-lowering reminder:** "Lowering target (sec)" becomes a segmented control: **Off / 2 s / 3 s**. Old saved values other than 0, 2 or 3 fall back to Off.
- **Camera:** "Front" / "Back". The tip explains that the front camera lets you see the count.
- **Layout:** Exercise and Target reps sit side by side.
- **Tap targets:** at least 44 px for the menu, the fields, "Fine-tune the angles" and the sliders.
- **Browser defaults:** the text-selection colour uses the teal accent (links already do).
- Check in the browser: nothing wraps or overflows at 375 px, and tap targets are measured at ≥ 44 px.

### 7. Final checks, then your OK
1. `node --test tests/` passes.
2. The Impeccable detector is clean on `index.html`.
3. Browser at 375 px and desktop, with and without `?dev=1`: screenshots for you.
4. Docs: README notes developer mode (`?dev=1`); CLAUDE.md lists `rep-logic.js` and the tests. (Done early.)
5. **I show you the changes and wait for your yes before committing and pushing.**
6. After the push: you do one pushup set on the iPhone, in normal mode and in `?dev=1`.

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
