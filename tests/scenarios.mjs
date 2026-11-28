// Elbow-angle scenarios shared by the tests (rep-logic.test.mjs) and the visual report (report.html).
import { step } from "../rep-logic.js";

/** Fresh set state with the fields the state machine uses. */
export function newState(up = 150, down = 100){
  return { phase: "arming", down, up, minAng: 999, tMin: 0, tMinLast: 0, peak: 0, tPeak: 0, liftPeak: 0,
    wasUpright: false, tLower: 0, skipped: [], started: 0 };
}

/** Feed an elbow-angle path ([seconds, degrees] points, linear between) at 60 fps; returns counted reps. */
export function run(S, path, uprightFrom = Infinity){
  const reps = [];
  for (let i = 1; i < path.length; i++) {
    const [t0, a0] = path[i - 1], [t1, a1] = path[i];
    for (let t = t0; t < t1; t += 1 / 60) {
      if (t >= uprightFrom) S.wasUpright = true;
      const r = step(S, a0 + (a1 - a0) * (t - t0) / (t1 - t0), t * 1000);
      if (r) reps.push(r);
    }
  }
  return reps;
}

// Three reps; the middle one tops out at exactly 155 degrees (the miss in the second pushup report).
export const TOP_155 = [[0,165],[0.3,165],[1.0,65],[1.6,162],[2.4,65],[3.0,155],[3.8,65],[4.4,162],[4.8,162]];
// Two pushups, then getting up (body upright from 3.25 s).
export const GETTING_UP = [[0,165],[0.3,165],[1.0,65],[1.6,162],[2.4,65],[3.2,165],[3.4,90],[4.2,170]];
export const GETTING_UP_FROM = 3.25;
// One normal rep, then a too-quick rep, a shallow rep, and a rep that doesn't straighten before going down again.
export const MIXED_MISSES = [[0,170],[0.5,170],[1.0,65],[1.3,65],[1.6,170],
  [1.8,170],[2.05,65],[2.3,170],
  [2.5,170],[2.8,120],[3.1,170],
  [3.4,170],[3.8,65],[4.0,140],[4.3,65],[4.7,170]];
// Six pushups seen only above 145 degrees: the far arm hides on the way down (fourth pushup report).
export const ARM_LOST_BELOW_145 = [[0,170],[0.5,170],[1.0,146],[1.4,170],[2.4,146],[2.8,170],[3.8,146],[4.2,170],
  [5.2,146],[5.6,170],[6.6,146],[7.0,170],[8.0,146],[8.4,170]];
// Plank held 3 s, drifting 170 -> 163 degrees, then one rep with 0.5 s down (first rep read 4.4 s in a phone report).
export const HOLD_THEN_REP = [[0,170],[0.5,170],[3.0,163],[3.5,163],[4.0,65],[4.3,65],[4.6,170]];
// One rep: 0.5 s down, 0.3 s pause at the bottom, 0.3 s up.
export const ONE_REP = [[0,170],[0.5,170],[1.0,65],[1.3,65],[1.6,170]];

/** The charted scenarios, with what each test expects. */
export const SCENARIOS = [
  { title: "Rep topping out at 155°, old 155° top line", source: "Second pushup report: one rep missed", path: TOP_155, up: 155,
    expect: { count: 2, skipped: ["arms not straight (155°)"] } },
  { title: "Same reps, new 150° top line", source: "Fix for the miss above", path: TOP_155, up: 150,
    expect: { count: 3, skipped: [] } },
  { title: "Getting up after two pushups", source: "Second pushup report: rep 13 was getting up", path: GETTING_UP, up: 150, uprightFrom: GETTING_UP_FROM,
    expect: { count: 2, skipped: ["body upright"] } },
  { title: "Too quick, not deep enough, arms not straight", source: "Each kind of miss the report logs", path: MIXED_MISSES, up: 150,
    expect: { count: 2, skipped: ["too quick", "not deep enough (120°)", "arms not straight (140°)"] } },
  { title: "One rep: lowering and lifting times", source: "0.5 s down, 0.3 s pause, 0.3 s up", path: ONE_REP, up: 150,
    expect: { count: 1, skipped: [] } },
  { title: "Far arm: only straight-arm angles seen", source: "Fourth pushup report: 0 of 6, nothing logged", path: ARM_LOST_BELOW_145, up: 155,
    expect: { count: 0, skipped: [] } },
];

/** Range-cue cases: [label, depth, deepest of first two reps, bottom line, expected cue]. */
export const RANGE_CASES = [
  ["Rep 6 from your 12-rep set", 74.4, 59, 100, false],
  ["Shallow rep near the bottom line", 92, 59, 100, true],
  ["Deep rep", 55, 59, 100, false],
];
