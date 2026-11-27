# Rep Counter

A phone web page that counts reps and times holds with the camera, and talks you through the set. Pose tracking runs on the phone; no video leaves it.

Why it exists: claude.ai artifacts can't use the camera. This page does the camera work outside claude.ai and gives you a text report to paste back into Claude.

Live: https://normalnick.github.io/rep-counter/

## Use it
1. Open the link in Safari on your iPhone and allow the camera.
2. Pick the exercise and your target reps, then tap **Start set**.
3. Prop the phone on the floor about 8 ft away, side view, and get into position during the 5-second countdown.
4. Tap **Done** when finished (or it ends on its own after 10 s with no rep).
5. Tap **Copy result** and paste it into Claude to log the set.

## Developer mode
Open https://normalnick.github.io/rep-counter/?dev=1 to see tracking details, tune the angles, and copy a test report. The page remembers it; tap **Back to normal mode** at the top to turn it off.

## Files
- `index.html`: the page (no build step)
- `rep-logic.js`: rep counting logic, shared by the page and the tests
- `dev-mode.js`: developer mode switch
- `tests/`: run `node --test tests/`; `node tests/build-report.mjs` writes a visual report
- `docs/SPEC.md`: what it does and change history
- `docs/PLAN.md`: all plans, including the phase roadmap
- `CLAUDE.md`: context for Claude Code

## Dependencies
The page downloads MediaPipe from jsDelivr, the pose model from Google Cloud Storage and fonts from Google Fonts, and sends nothing back ([details](docs/SPEC.md#external-dependencies)).
