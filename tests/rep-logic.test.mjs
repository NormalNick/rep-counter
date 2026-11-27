import { test } from "node:test";
import assert from "node:assert/strict";
import { rangeDropping, angle, isUpright } from "../rep-logic.js";
import { newState, run, TOP_155, GETTING_UP, GETTING_UP_FROM, MIXED_MISSES, ONE_REP, RANGE_CASES } from "./scenarios.mjs";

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
