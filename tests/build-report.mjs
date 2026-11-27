// Builds tests/report.html: a self-contained visual report of the test scenarios.
// Run: node tests/build-report.mjs   (re-run after changing rep-logic.js or scenarios.mjs)
// Results come from the real rep-logic.js; the page itself imports nothing, so it opens straight from disk.
import { writeFileSync } from "node:fs";
import { rangeDropping } from "../rep-logic.js";
import { newState, run, SCENARIOS, RANGE_CASES } from "./scenarios.mjs";

const scenarios = SCENARIOS.map(sc => {
  const S = newState(sc.up);
  const reps = run(S, sc.path, sc.uprightFrom);
  const skipped = S.skipped.map(s => { const m = s.match(/^(.*) at ([\d.]+)s$/); return { why: m[1], at: +m[2] }; });
  const pass = reps.length === sc.expect.count && skipped.length === sc.expect.skipped.length
    && sc.expect.skipped.every((w, i) => skipped[i].why.startsWith(w));
  return { title: sc.title, source: sc.source, path: sc.path, up: sc.up, uprightFrom: sc.uprightFrom ?? null, expect: sc.expect, reps, skipped, pass };
});
const range = RANGE_CASES.map(([label, depth, base, line, want]) => ({ label, depth, base, want, got: rangeDropping(depth, base, line) }));
const built = new Date().toISOString().slice(0, 16).replace("T", " ");

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Rep Counter · test scenarios</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600&display=swap">
<style>
:root{color-scheme:dark;--bg:#10171A;--surface:#192327;--ink:#E4ECEE;--muted:#97A7AD;--line:#2B383D;
  --accent:#6AB3CB;--warn:#E3A04B;--good:#A9C77F;--bad:#E5806F;
  --display:"Barlow Condensed","Arial Narrow",system-ui,sans-serif;--body:"Barlow",system-ui,sans-serif}
*{box-sizing:border-box}
::selection{background:var(--accent);color:var(--bg)}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.45 var(--body)}
.wrap{max-width:760px;margin:0 auto;padding:20px 16px 48px;display:flex;flex-direction:column;gap:18px}
h1,h2{font-family:var(--display);margin:0;line-height:1.05}
h1{font-size:2.2rem}
h2{font-size:1.4rem;font-weight:600}
p{margin:0}.sub{color:var(--muted)}
.card{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:10px}
.head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.badge{font-family:var(--display);font-weight:600;font-size:1rem;padding:2px 10px;border-radius:999px;white-space:nowrap}
.badge.pass{background:var(--good);color:#10200a}.badge.fail{background:var(--bad);color:#2a0d08}
svg{width:100%;height:auto;display:block}
svg text{font-family:var(--body);font-size:12px;fill:var(--muted);paint-order:stroke;stroke:#192327;stroke-width:4px;stroke-linejoin:round}
svg .lbl-rep{fill:var(--ink);font-weight:600}
svg .lbl-skip{fill:var(--ink)}
.key{display:flex;flex-wrap:wrap;gap:14px;font-size:.9rem;color:var(--muted);align-items:center}
.key svg{width:auto;display:inline-block;vertical-align:middle;overflow:visible}
.key svg text{stroke:none}
.facts{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;font-size:.95rem}
.facts dt{color:var(--muted)}.facts dd{margin:0}
table{border-collapse:collapse;width:100%;font-size:.95rem}
th,td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--line)}
th{color:var(--muted);font-weight:500}
td.num{font-variant-numeric:tabular-nums}
.case small{display:block;color:var(--muted);font-size:.85rem}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>Rep Counter · test scenarios</h1>
    <p class="sub" id="summary"></p>
  </header>
  <div class="key" aria-label="Chart key">
    <span><svg width="26" height="10"><line x1="1" y1="5" x2="25" y2="5" stroke="#6AB3CB" stroke-width="2"/></svg> Elbow angle</span>
    <span><svg width="14" height="14"><circle cx="7" cy="7" r="5" fill="#6AB3CB" stroke="#192327" stroke-width="2"/></svg> Counted rep</span>
    <span><svg width="14" height="14"><path d="M7 1 L13 7 L7 13 L1 7 Z" fill="none" stroke="#E3A04B" stroke-width="2"/></svg> Not counted (reason shown)</span>
    <span><svg width="26" height="10"><line x1="1" y1="5" x2="25" y2="5" stroke="#97A7AD" stroke-width="1" stroke-dasharray="4 3"/></svg> Top and bottom lines</span>
  </div>
  <main id="scenarios" style="display:flex;flex-direction:column;gap:18px"></main>
  <section class="card" aria-labelledby="h-range">
    <h2 id="h-range">“Range is dropping” cue</h2>
    <p class="sub">Fires only when a rep is 15° shallower than the deepest of the first two reps and within 10° of the bottom line.</p>
    <table><thead><tr><th>Case</th><th>Depth</th><th>Result</th></tr></thead><tbody id="range"></tbody></table>
  </section>
</div>

<script>
// Results computed by rep-logic.js when this file was built (${built} UTC).
const DATA = ${JSON.stringify({ scenarios, range, built })};

// Draw at the real on-screen width so text stays 12px on a phone too (card padding + border = 30px).
const W = Math.max(320, document.getElementById("scenarios").clientWidth - 30);
const H = W < 500 ? 220 : 250, L = 40, R = 86, T = 22, B = 30;
const Y0 = 40, Y1 = 185; // angle range shown
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/** Angle on the scenario path at time t (linear between points). */
function angleAt(path, t){
  for (let i = 1; i < path.length; i++) if (t <= path[i][0]) { const [t0,a0] = path[i-1], [t1,a1] = path[i]; return a0 + (a1 - a0) * (t - t0) / (t1 - t0); }
  return path[path.length - 1][1];
}

function chart(sc){
  const tMax = sc.path[sc.path.length - 1][0];
  const x = t => L + (t / tMax) * (W - L - R), y = a => T + (Y1 - a) / (Y1 - Y0) * (H - T - B);
  const out = [\`<svg viewBox="0 0 \${W} \${H}" role="img" aria-label="\${esc(sc.title)}: elbow angle over time">\`];
  if (sc.uprightFrom != null) {
    out.push(\`<rect x="\${x(sc.uprightFrom)}" y="\${T}" width="\${x(tMax) - x(sc.uprightFrom)}" height="\${H - T - B}" fill="#97A7AD" opacity=".12"/>\`,
      \`<text x="\${x(sc.uprightFrom) + 6}" y="\${H - B - 8}">body upright</text>\`);
  }
  for (const a of [60, 90, 120, 150, 180]) out.push(\`<text x="\${L - 8}" y="\${y(a) + 4}" text-anchor="end">\${a}°</text>\`);
  for (let t = 0; t <= tMax + 1e-9; t += 1) out.push(\`<text x="\${x(t)}" y="\${H - 10}" text-anchor="middle">\${t} s</text>\`);
  for (const [a, name] of [[sc.up, \`top \${sc.up}°\`], [100, "bottom 100°"]])
    out.push(\`<line x1="\${L}" x2="\${W - R}" y1="\${y(a)}" y2="\${y(a)}" stroke="#97A7AD" stroke-width="1" stroke-dasharray="4 3"/>\`,
      \`<text x="\${W - R + 6}" y="\${y(a) + 4}">\${name}</text>\`);
  out.push(\`<polyline fill="none" stroke="#6AB3CB" stroke-width="2" stroke-linejoin="round" points="\${sc.path.map(([t, a]) => \`\${x(t).toFixed(1)},\${y(a).toFixed(1)}\`).join(" ")}"/>\`);
  const labels = []; // drawn after all markers so no marker covers a label
  sc.reps.forEach((r, i) => {
    const cx = x(r.at), cy = y(angleAt(sc.path, r.at));
    out.push(\`<g><title>Rep \${i + 1} at \${r.at.toFixed(1)} s · down \${r.lower.toFixed(2)} s · up \${r.lift.toFixed(2)} s · deepest \${Math.round(r.depth)}° · top \${Math.round(r.top)}°</title>\`,
      \`<circle cx="\${cx}" cy="\${cy}" r="6" fill="#6AB3CB" stroke="#192327" stroke-width="2"/></g>\`);
    labels.push(\`<text class="lbl-rep" x="\${cx}" y="\${cy - 11}" text-anchor="middle">Rep \${i + 1}</text>\`);
  });
  sc.skipped.forEach((s, i) => {
    const cx = x(s.at), cy = y(angleAt(sc.path, s.at));
    const ly = i % 2 ? cy + 21 : cy - 13; // alternate below / above so neighbouring labels don't collide
    out.push(\`<g><title>Not counted at \${s.at.toFixed(1)} s: \${esc(s.why)}</title>\`,
      \`<path d="M\${cx} \${cy - 7} L\${cx + 7} \${cy} L\${cx} \${cy + 7} L\${cx - 7} \${cy} Z" fill="#192327" stroke="#E3A04B" stroke-width="2"/></g>\`);
    labels.push(\`<text class="lbl-skip" x="\${cx}" y="\${ly}" text-anchor="middle">\${esc(s.why)}</text>\`);
  });
  out.push(...labels, "</svg>");
  return out.join("");
}

document.getElementById("scenarios").innerHTML = DATA.scenarios.map(sc => {
  const repFacts = sc.reps.map((r, i) => \`Rep \${i + 1}: \${r.lower.toFixed(2)} s down, \${r.lift.toFixed(2)} s up, deepest \${Math.round(r.depth)}°, top \${Math.round(r.top)}°\`).join("<br>");
  return \`<section class="card">
    <div class="head"><div><h2>\${esc(sc.title)}</h2><p class="sub">\${esc(sc.source)}</p></div>
      <span class="badge \${sc.pass ? "pass" : "fail"}">\${sc.pass ? "Pass" : "Fail"}</span></div>
    \${chart(sc)}
    <dl class="facts">
      <dt>Expected</dt><dd>\${sc.expect.count} counted\${sc.expect.skipped.length ? " · not counted: " + esc(sc.expect.skipped.join("; ")) : ""}</dd>
      <dt>Got</dt><dd>\${sc.reps.length} counted\${sc.skipped.length ? " · not counted: " + esc(sc.skipped.map(s => \`\${s.why} at \${s.at.toFixed(1)} s\`).join("; ")) : ""}</dd>
      \${sc.reps.length ? \`<dt>Reps</dt><dd>\${repFacts}</dd>\` : ""}
    </dl>
  </section>\`;
}).join("");

const word = v => v ? "Speaks up" : "Stays quiet";
document.getElementById("range").innerHTML = DATA.range.map(c =>
  \`<tr><td class="case">\${esc(c.label)}<small>First reps \${c.base}° deep · expected: \${word(c.want).toLowerCase()}</small></td><td class="num">\${c.depth}°</td>
    <td>\${word(c.got)} <span class="badge \${c.got === c.want ? "pass" : "fail"}">\${c.got === c.want ? "Pass" : "Fail"}</span></td></tr>\`).join("");

const passed = DATA.scenarios.filter(s => s.pass).length, rangeOk = DATA.range.filter(c => c.got === c.want).length;
document.getElementById("summary").textContent =
  \`\${passed} of \${DATA.scenarios.length} rep scenarios and \${rangeOk} of \${DATA.range.length} range-cue cases match what the tests expect. \` +
  \`Built \${DATA.built} UTC from rep-logic.js and the same scenarios as tests/rep-logic.test.mjs.\`;
</script>
</body>
</html>
`;

writeFileSync(new URL("./report.html", import.meta.url), html);
console.log(`Wrote tests/report.html: ${scenarios.filter(s => s.pass).length}/${scenarios.length} scenarios, ${range.filter(c => c.got === c.want).length}/${range.length} range cases pass.`);
