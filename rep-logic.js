// Pure rep-counting logic, shared by index.html and the tests. No DOM, no camera.

/** Angle at b in degrees for landmarks a-b-c, with x scaled by the frame's aspect ratio; null if degenerate. */
export function angle(a, b, c, aspect){
  const v1x = (a.x - b.x) * aspect, v1y = a.y - b.y, v2x = (c.x - b.x) * aspect, v2y = c.y - b.y;
  const d = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y); if (!d) return null;
  return Math.acos(Math.max(-1, Math.min(1, (v1x*v2x + v1y*v2y) / d))) * 180 / Math.PI;
}

/** Hips well below shoulders: kneeling or standing up, not a pushup or pike. */
export function isUpright(shoulder, hip, aspect){
  const dx = (hip.x - shoulder.x) * aspect, dy = hip.y - shoulder.y;
  return dy > Math.abs(dx);
}

function toTop(S, a, now){ S.phase = "top"; S.peak = a; S.tPeak = now; }
// lowering = last moment near the top -> first moment at the deepest point; lifting = last moment near the bottom -> top
function trackMin(S, a, now){ if (a < S.minAng) { S.minAng = a; S.tMin = now; } if (a <= S.minAng + 3) S.tMinLast = now; }
function skip(S, why, now){ S.skipped.push({ why, at: (now - S.started) / 1000 }); }

/**
 * Advance the rep state machine by one smoothed elbow angle `a` at time `now` (ms).
 * Phases: arming -> top -> lowering -> bottom -> lifting -> top. Mutates S; returns the rep when one counts, else null.
 */
export function step(S, a, now){
  switch (S.phase) {
    case "arming": if (a > S.up) toTop(S, a, now); break;
    case "top":
      // still holding: near the peak, or falling slower than 20°/s (a plank drifting), so the lowering hasn't started
      if (a >= S.peak - 3 || (S.prevA - a) / (now - S.prevT) * 1000 < 20) S.tPeak = now;
      S.peak = Math.max(S.peak, a);
      if (a < S.up - 10) { S.phase = "lowering"; S.tLower = now; S.minAng = 999; S.wasUpright = false; trackMin(S, a, now); }
      break;
    case "lowering":
      trackMin(S, a, now);
      if (a < S.down) S.phase = "bottom";
      else if (a > S.up) { skip(S, `not deep enough (${Math.round(S.minAng)}°)`, now); toTop(S, a, now); }
      break;
    case "bottom":
      trackMin(S, a, now);
      if (a > S.down + 10) { S.phase = "lifting"; S.liftPeak = a; }
      break;
    case "lifting":
      S.liftPeak = Math.max(S.liftPeak, a);
      if (a < S.down) { skip(S, `arms not straight (${Math.round(S.liftPeak)}°)`, now); S.phase = "bottom"; }
      else if (a > S.up) {
        const total = (now - S.tLower) / 1000;
        let r = null;
        if (total < .6) skip(S, `too quick (${total.toFixed(2)}s)`, now);
        else if (S.wasUpright) skip(S, "body upright", now);
        else r = { lower: (S.tMin - S.tPeak) / 1000, lift: (now - S.tMinLast) / 1000, depth: S.minAng, top: S.peak, at: (now - S.started) / 1000 };
        toTop(S, a, now);
        S.prevA = a; S.prevT = now;
        return r;
      }
      break;
  }
  S.prevA = a; S.prevT = now;
  return null;
}

/** Shallower than the first reps AND close to the bottom line, so a still-deep rep never triggers the cue. */
export function rangeDropping(depth, baseDepth, bottomLine){ return depth > baseDepth + 15 && depth > bottomLine - 10; }

export const DEFAULT_ANGLES = { down: 100, up: 150 };

/** Angles to count with: saved ones only in developer mode (where the sliders are), else the defaults. */
export function activeAngles(dev, saved){ return dev && saved ? saved : DEFAULT_ANGLES; }

/** Short result a user pastes into Claude: date, exercise, reps, average tempo, cues spoken. */
export function resultText(set, date){
  const avg = k => (set.reps.reduce((s, r) => s + r[k], 0) / set.reps.length).toFixed(1);
  return [
    `Rep Counter, ${date}: ${set.label}`,
    `Reps: ${set.count}` + (set.target ? ` (target ${set.target})` : ""),
    ...(set.reps.length ? [`Lowering ${avg("lower")} s avg, lifting ${avg("lift")} s avg`] : []),
    "Cues: " + (Object.values(set.said).join(", ") || "none"),
  ].join("\n");
}

/** Plain message for a getUserMedia error name. */
export function cameraErrorText(name){
  if (name === "NotAllowedError" || name === "SecurityError")
    return "Camera is blocked. In Safari, tap aA in the address bar, then Website Settings → Camera → Allow. Then tap Start set again.";
  if (name === "NotFoundError") return "No camera found on this device.";
  return "Couldn't start the camera. Close other apps that use it, then try again.";
}

/** Arm nearest the camera ("L" or "R"): a vote over frames by shoulder depth z (smaller = closer), using frames where both shoulders are seen. */
export function nearSide(frames){
  let left = 0, right = 0;
  for (const lm of frames) {
    const l = lm[11], r = lm[12];
    if ((l.visibility ?? 1) < .5 || (r.visibility ?? 1) < .5) continue;
    if (l.z < r.z) left++; else right++;
  }
  return left >= right ? "L" : "R";
}

/** Developer report line: how often tracking was lost for over a second, for how long, and the lowest elbow angle seen. */
export function trackingText(lost, lostMs, lowest){
  return `lost ${lost}× (${(lostMs / 1000).toFixed(1)} s), lowest elbow ${lowest == null ? "–" : Math.round(lowest) + "°"}`;
}

/** Hips sagging: bent under 160° at the hip, hip below the shoulder-ankle line (image y grows down) and legs straight (knee over 150°), so piking up or kneeling to get up doesn't count. */
export function sagging(shoulder, hip, knee, ankle, aspect){
  const bend = angle(shoulder, hip, ankle, aspect), legs = angle(hip, knee, ankle, aspect);
  if (bend == null || bend >= 160 || legs == null || legs <= 150 || ankle.x === shoulder.x) return false;
  const lineY = shoulder.y + (hip.x - shoulder.x) / (ankle.x - shoulder.x) * (ankle.y - shoulder.y);
  return hip.y > lineY;
}

/** A skipped rep as the report prints it: "too quick (0.20s) at 24.1s". */
export function skipText(s){ return `${s.why} at ${s.at.toFixed(1)}s`; }

// plain words for each kind of miss, matched on the start of `why`
const MISS_WORDS = [["not deep enough", "not low enough"], ["arms not straight", "arms not straight at the top"],
  ["too quick", "too quick"], ["body upright", "not in pushup position"]];

/**
 * One or two plain sentences about a finished set, for the result screen.
 * Misses after the last counted rep are ignored: that's getting up.
 */
export function summary(set){
  const out = [];
  if (!set.count) out.push("No reps counted. Check that your arm shows from shoulder to wrist.");
  const last = set.reps.length ? set.reps[set.reps.length - 1].at : 0;
  const misses = set.skipped.filter(m => m.at < last);
  if (misses.length) {
    const kinds = new Map();
    for (const m of misses) { const w = (MISS_WORDS.find(([k]) => m.why.startsWith(k)) || [, m.why])[1]; kinds.set(w, (kinds.get(w) || 0) + 1); }
    const list = kinds.size === 1 ? [...kinds.keys()][0] : [...kinds].map(([w, n]) => `${n} ${w}`).join(", ");
    out.push(`${misses.length} not counted: ${list}.`);
  }
  if (set.tempoT > 0 && set.count) {
    const fast = set.reps.filter(r => r.fast).length;
    out.push(fast ? `${fast} ${fast === 1 ? "rep was" : "reps were"} quick on the way down.` : "Nice steady lowering.");
  }
  if (set.said.sag) {
    const i = set.reps.findIndex(r => r.at >= set.saidAt.sag);
    out.push(i < 0 ? "Hips dropped after your last rep." : `Hips dropped during rep ${i + 1}.`);
  }
  const other = Object.entries(set.said).filter(([k]) => k !== "sag").map(([, t]) => t);
  if (other.length) out.push(`Cues: ${other.join(", ")}.`);
  if (set.reason === "hidden") out.push("The set stopped when you left the app.");
  return out.join(" ") || "Nice work.";
}

/** The exercise name after the count in the result headline: "pushups", "1 pike pushup". */
export function repWord(count, label){
  const one = label.toLowerCase().replace(/s$/, "");
  return count === 1 ? one : one + "s";
}

/** Slow-lowering reminder from a saved value: 2 or 3 seconds, else Off (0), so old free-typed values fall back. */
export function tempoChoice(saved){ return saved === 2 || saved === 3 ? saved : 0; }
