import { test } from "node:test";
import assert from "node:assert/strict";
import { rangeDropping, angle, isUpright, resultText, activeAngles, DEFAULT_ANGLES, cameraErrorText, nearSide, trackingText, sagging } from "../rep-logic.js";
import { newState, run, TOP_155, GETTING_UP, GETTING_UP_FROM, MIXED_MISSES, ONE_REP, RANGE_CASES, ARM_LOST_BELOW_145 } from "./scenarios.mjs";

test("a rep topping out at 155 is missed with a 155 top line", () => {
  const S = newState(155);
  assert.equal(run(S, TOP_155).length, 2);
  assert.deepEqual(S.skipped, ["arms not straight (155°) at 3.5s"]);
});

test("a rep topping out at 155 counts with the 150 top line", () => {
  const S = newState(150);
  assert.equal(run(S, TOP_155).length, 3);
  assert.deepEqual(S.skipped, []);
});

test("getting up after two pushups is not counted", () => {
  const S = newState();
  assert.equal(run(S, GETTING_UP, GETTING_UP_FROM).length, 2);
  assert.deepEqual(S.skipped, ["body upright at 4.0s"]);
});

test("too quick, not deep enough and arms not straight are logged, not counted", () => {
  const S = newState();
  assert.equal(run(S, MIXED_MISSES).length, 2);
  assert.equal(S.skipped.length, 3);
  const quick = S.skipped[0].match(/^too quick \((\d\.\d\d)s\) at 2\.3s$/);
  assert.ok(quick && +quick[1] < 0.6, S.skipped[0]);
  assert.deepEqual(S.skipped.slice(1), ["not deep enough (120°) at 3.0s", "arms not straight (140°) at 4.2s"]);
});

test("a counted rep records lowering, lifting, depth and top", () => {
  const [r] = run(newState(), ONE_REP);
  assert.ok(Math.abs(r.lower - 0.5) < 0.05, `lower ${r.lower}`);
  assert.ok(Math.abs(r.lift - 0.27) < 0.05, `lift ${r.lift}`);
  assert.ok(Math.abs(r.depth - 65) < 1, `depth ${r.depth}`);
  assert.ok(Math.abs(r.top - 170) < 1, `top ${r.top}`);
});

for (const [label, depth, base, line, want] of RANGE_CASES) {
  test(`range cue: ${label} (${depth}°) ${want ? "speaks up" : "stays quiet"}`, () => {
    assert.equal(rangeDropping(depth, base, line), want);
  });
}

test("angle: a right angle is 90 degrees, a straight line 180", () => {
  assert.ok(Math.abs(angle({x:0,y:1}, {x:0,y:0}, {x:1,y:0}, 1) - 90) < 1e-9);
  assert.ok(Math.abs(angle({x:-1,y:0}, {x:0,y:0}, {x:1,y:0}, 1) - 180) < 1e-9);
  assert.equal(angle({x:0,y:0}, {x:0,y:0}, {x:1,y:0}, 1), null);
});

test("upright: hips well below shoulders is upright; level or above is not", () => {
  assert.equal(isUpright({x:.5,y:.3}, {x:.5,y:.6}, 0.75), true);   // standing
  assert.equal(isUpright({x:.3,y:.5}, {x:.7,y:.52}, 0.75), false); // pushup plank
  assert.equal(isUpright({x:.4,y:.6}, {x:.6,y:.3}, 0.75), false);  // pike, hips high
});

test("result text: what a user pastes into Claude after a set", () => {
  const set = { label: "Pushups", count: 2, target: 12, said: { sag: "Hips dropping" },
    reps: [{ lower: 1.0, lift: 0.6 }, { lower: 1.4, lift: 0.8 }] };
  assert.equal(resultText(set, "2026-11-27"), [
    "Rep Counter, 2026-11-27: Pushups",
    "Reps: 2 (target 12)",
    "Lowering 1.2 s avg, lifting 0.7 s avg",
    "Cues: Hips dropping",
  ].join("\n"));
});

test("result text: no reps, no target, no cues", () => {
  const set = { label: "Pike pushup", count: 0, target: 0, said: {}, reps: [] };
  assert.equal(resultText(set, "2026-11-27"), "Rep Counter, 2026-11-27: Pike pushup\nReps: 0\nCues: none");
});

test("angles: saved angles apply only in developer mode", () => {
  const saved = { down: 90, up: 165 };
  assert.deepEqual(activeAngles(true, saved), saved);
  assert.deepEqual(activeAngles(false, saved), DEFAULT_ANGLES);
  assert.deepEqual(activeAngles(true, null), DEFAULT_ANGLES);
  assert.deepEqual(DEFAULT_ANGLES, { down: 100, up: 150 });
});

test("camera errors map to plain messages", () => {
  assert.match(cameraErrorText("NotAllowedError"), /^Camera is blocked\./);
  assert.match(cameraErrorText("SecurityError"), /^Camera is blocked\./);
  assert.equal(cameraErrorText("NotFoundError"), "No camera found on this device.");
  assert.equal(cameraErrorText("NotReadableError"), "Couldn't start the camera. Close other apps that use it, then try again.");
});

test("only straight-arm angles seen: nothing counted, nothing logged", () => {
  const S = newState(155);
  assert.equal(run(S, ARM_LOST_BELOW_145).length, 0);
  assert.deepEqual(S.skipped, []);
});

/** A frame with shoulders at depths zL, zR (smaller = closer) and visibilities vL, vR. */
const frame = (zL, zR, vL = .9, vR = .9) => { const lm = []; lm[11] = { z: zL, visibility: vL }; lm[12] = { z: zR, visibility: vR }; return lm; };

test("nearSide picks the shoulder closer to the camera, whatever the visibility", () => {
  assert.equal(nearSide([frame(-.2, .1, .7, .99), frame(-.1, .2, .7, .99), frame(.1, -.1, .7, .99)]), "L");
  assert.equal(nearSide([frame(.2, -.1), frame(.3, -.2), frame(-.1, .1)]), "R");
});

test("nearSide ignores frames where a shoulder isn't seen", () => {
  assert.equal(nearSide([frame(.5, -.5, .9, .2), frame(-.1, .1), frame(-.2, .2)]), "L");
});

test("tracking line shows losses, time lost and lowest elbow angle", () => {
  assert.equal(trackingText(8, 12345, 141.6), "lost 8× (12.3 s), lowest elbow 142°");
  assert.equal(trackingText(0, 0, null), "lost 0× (0.0 s), lowest elbow –");
});

/** Side-view pushup landmarks (portrait 480x640): shoulder, hip at height hipY, knee halfway to the ankle (straight legs), ankle; mirrored flips left and right. */
function plank(hipY, mirrored = false){
  const p = (x, y) => ({ x: mirrored ? 1 - x : x, y });
  return [p(0.3, 0.5), p(0.55, hipY), p(0.675, (hipY + 0.6) / 2), p(0.8, 0.6), 480 / 640];
}

test("sagging: only hips dropped toward the floor count, facing either way", () => {
  for (const mirrored of [false, true]) {
    assert.equal(sagging(...plank(0.55, mirrored)), false, "straight plank");
    assert.equal(sagging(...plank(0.65, mirrored)), true, "hips dropped");
    assert.equal(sagging(...plank(0.40, mirrored)), false, "hips piked up, getting up");
  }
});

test("sagging: kneeling to get up is not a sag, facing either way", () => {
  for (const mirrored of [false, true]) {
    const p = (x, y) => ({ x: mirrored ? 1 - x : x, y });
    // hips below the shoulder-ankle line, knee on the floor bent to 90 degrees
    assert.equal(sagging(p(0.3, 0.5), p(0.6, 0.7), p(0.6, 0.75), p(0.8, 0.75), 480 / 640), false);
  }
});
