# Rep Counter

A phone web page that counts reps and times holds with the camera, and talks you through the set. Pose tracking runs on the phone; no video leaves it.

Why it exists: claude.ai artifacts can't use the camera. This page does the camera work outside claude.ai and gives you a text report to paste back into Claude.

Live: https://normalnick.github.io/rep-counter/

## Use it
1. Open the link in Safari on your iPhone and allow the camera.
2. Pick the exercise and your target reps, then tap **Start set**.
3. Prop the phone on the floor about 8 ft away, side view, and get into position during the 5-second countdown.
4. Tap **Done** when finished (or it ends on its own after 10 s with no rep).
5. Enter your own count and tap **Copy report** to share it for tuning.

## Files
- `index.html`: the whole app (no build step)
- `SPEC.md`: what it does and the build phases
- `CLAUDE.md`: context for Claude Code

## Dependencies
The page downloads MediaPipe from jsDelivr, the pose model from Google Cloud Storage and fonts from Google Fonts, and sends nothing back ([details](SPEC.md#external-dependencies)).
