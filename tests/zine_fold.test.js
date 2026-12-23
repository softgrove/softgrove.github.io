const Z = require("../zine_fold_core.js"), assert = require("assert");
const H = 1.41; let worst = 0, worstLen = 0, where = "";
const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/* Corner index: 0 lower left, 1 lower right, 2 upper right, 3 upper left (as printed). */
const joins = [];
for (const r of "bt") for (let i = 1; i < 4; i++) joins.push([r + i, 1, r + (i + 1), 0], [r + i, 2, r + (i + 1), 3]);
const fold = [[1, "b1", 3, "t1", 0], [1, "b1", 2, "t1", 1], [1, "b4", 3, "t4", 0], [1, "b4", 2, "t4", 1],
  [0, "b2", 2, "t2", 1], [0, "b3", 3, "t3", 0]];
let prev = null, jump = 0;
Z.STEPS.forEach((s, i) => { for (let n = 0; n <= 200; n++) {
  const st = Z.stateAt(i, n / 200), p = Z.pose(st, H);
  const see = (v, w) => { if (v > worst) { worst = v; where = s.id + "@" + n / 200 + " " + w; } };
  for (const [a, ai, b, bi] of joins) see(d(p[a][ai], p[b][bi]), a + b);
  for (const [always, a, ai, b, bi] of fold) if (always || st.cut === 0) see(d(p[a][ai], p[b][bi]), a + b);
  for (const c of Z.CELLS) { const q = p[c]; for (const [i1, i2, L] of [[0, 1, 1], [1, 2, H], [2, 3, 1], [3, 0, H], [0, 2, Math.hypot(1, H)], [1, 3, Math.hypot(1, H)]])
    worstLen = Math.max(worstLen, Math.abs(d(q[i1], q[i2]) - L)); }
  if (prev) for (const c of Z.CELLS) for (let k = 0; k < 4; k++) jump = Math.max(jump, d(prev[c][k], p[c][k]));
  prev = p;
} });
console.log({ worst, where, worstLen, jump });
assert(worst < 1e-9, "paper tears"); assert(worstLen < 1e-9, "a page stretches"); assert(jump < 0.12, "a step jumps");
/* Closed book, from the front: order by depth of the outer edge, which side faces the reader, upright or not. */
const p = Z.pose(Z.stateAt(7, 1), H);
const mid = (q) => [0, 1, 2].map((k) => (q[0][k] + q[1][k] + q[2][k] + q[3][k]) / 4);
const nz = (q) => { const u = q[1].map((v, k) => v - q[0][k]), w = q[3].map((v, k) => v - q[0][k]); return u[0] * w[1] - u[1] * w[0]; };
const list = Z.CELLS.map((c) => ({ page: Z.PAGES[c], z: mid(p[c])[2], front: nz(p[c]) > 0, up: (c[0] === "t" ? -1 : 1) * (p[c][3][1] - p[c][0][1]) > 0, spine: Math.min(...p[c].map((v) => v[0])) }));
list.sort((a, b) => b.z - a.z || (b.front ? 1 : 0) - (a.front ? 1 : 0));
console.log(list.map((l) => l.page + (l.front ? "F" : "B") + (l.up ? "" : "!")).join(" "));
assert.deepStrictEqual(list.map((l) => l.page), [0, 1, 2, 3, 4, 5, 6, 7]);
assert.deepStrictEqual(Z.bookOrder(), [0, 1, 2, 3, 4, 5, 6, 7]);
assert(list.every((l, i) => l.up && l.front === (i % 2 === 0)), "page upside down or facing the wrong way");
assert(list.every((l) => Math.abs(l.spine - 2) < 1e-6), "spine on the left");
console.log("ok");
