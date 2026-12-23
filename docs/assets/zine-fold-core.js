/* One sheet of paper folded into an eight-page zine. Geometry only: no DOM, no drawing.
   Units: a page is 1 wide and `H` tall. x runs right, y up, z toward the reader. The printed side faces +z.
   Cells: b1..b4 are the bottom row, t1..t4 the top row, left to right. Every cell is a rigid quad. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ZineFold = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const PI = Math.PI;
  /* Printed layout, matched to Foldzine's Imposition.swift: 0 front cover, 1-6 inside, 7 back cover. */
  const PAGES = { t1: 4, t2: 3, t3: 2, t4: 1, b1: 5, b2: 6, b3: 7, b4: 0 };
  const CELLS = ["b1", "b2", "b3", "b4", "t1", "t2", "t3", "t4"];
  /* Pressed-flat layers keep this small angle, so paper never passes through paper. */
  const GAP = 0.02;

  const REST = { half: 0, long: 0, quarter: 0, push: 0, wrap: 0, read: 0, cut: 0 };
  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const mix = (a, b, t) => a + (b - a) * t;

  /* Each step runs its keyframes evenly over 0..1. Later steps start where the one before ended. */
  const STEPS = [
    { id: "start", frames: [{}] },
    { id: "long", frames: [{}, { long: 1 }, { long: 1 }, { long: 0 }] },
    { id: "half", frames: [{}, { half: 1 }] },
    { id: "quarter", frames: [{ half: 1 }, { half: 1, quarter: 1 }, { half: 1, quarter: 1 }, { half: 1, quarter: 0 }] },
    { id: "cut", frames: [{ half: 1 }, { half: 1, cut: 1 }, { half: 1, cut: 1 }] },
    { id: "refold", frames: [{ half: 1, cut: 1 }, { cut: 1 }, { cut: 1, long: 1 }] },
    { id: "push", frames: [{ cut: 1, long: 1 }, { cut: 1, long: 1, push: 1 }] },
    { id: "wrap", frames: [{ cut: 1, long: 1, push: 1 }, { cut: 1, long: 1, push: 1, wrap: 1 }] },
    { id: "read", frames: [{ cut: 1, long: 1, push: 1, wrap: 1 }, { cut: 1, long: 1, push: 1, wrap: 1, read: 1 }] },
  ];

  function stateAt(step, t) {
    const f = STEPS[step].frames;
    if (f.length === 1) return Object.assign({}, REST, f[0]);
    const s = Math.min(Math.max(t, 0), 1) * (f.length - 1);
    const i = Math.min(Math.floor(s), f.length - 2), k = ease(s - i), out = {};
    for (const key in REST) out[key] = mix(f[i][key] || 0, f[i + 1][key] || 0, k);
    return out;
  }

  /* Rotates (u, z) about (u0, z0). A positive angle turns +u toward -z (behind the sheet). */
  const spin = (u, z, u0, z0, a) => {
    const c = Math.cos(a), s = Math.sin(a), du = u - u0, dz = z - z0;
    return [u0 + du * c + dz * s, z0 - du * s + dz * c];
  };

  /* Where the end of each half-sheet lands while the ends are pushed together, seen from above.
     Leaves sit at an angle: 0 right, 90 behind, 180 left, 270 in front. */
  function leafAngles(p) {
    const k = mix(1, 0, p.wrap), g = GAP * 1.6;
    const a = { right: 0, back: PI / 2 * k, left: PI * k, front: 1.5 * PI * k };
    a.back = Math.max(a.back, g); a.left = Math.max(a.left, 2 * g); a.front = Math.max(a.front, 3 * g);
    if (p.read > 0) {
      /* Leaves turn one after another: cover leaf, 2|3 leaf, 4|5 leaf. The last one stays. */
      const turn = (i) => ease(Math.min(Math.max(p.read * 3 - i, 0), 1)) * (PI - 4 * g);
      a.right -= turn(0); a.back -= turn(1); a.left -= turn(2);
    }
    return a;
  }

  /* Corner order for every cell, as printed: lower left, lower right, upper right, upper left. */
  function pose(p, H) {
    const out = {};
    if (p.push === 0 && p.wrap === 0) {
      for (const c of CELLS) {
        const col = +c[1] - 1, top = c[0] === "t", y0 = top ? H : 0;
        out[c] = [[col, y0], [col + 1, y0], [col + 1, y0 + H], [col, y0 + H]].map(([x, y]) => {
          let z = 0, X = x, Y = y;
          if (p.long > 0 && top) { const a = p.long * (PI - GAP); Y = H + (y - H) * Math.cos(a); z = -(y - H) * Math.sin(a); }
          if (p.half > 0) {
            const a = p.half * (PI - GAP);
            if (x > 2) [X, z] = spin(x, z, 2, 0, a);
            if (p.quarter > 0) {
              const q = p.quarter * (PI - GAP), lead = 0.09 * Math.sin(p.quarter * PI);
              if (col === 0) [X, z] = spin(X, z, 1, 0, -q);
              if (col === 3) { const h = spin(3, 0, 2, 0, a); [X, z] = spin(X, z, h[0], h[1], -q - lead); }
            }
          }
          return [X, Y, z];
        });
      }
      return out;
    }
    /* Standing on its long edge. Front layer is the b row, rear layer the t row upside down. */
    const th = Math.max(0, (p.push - 0.05) / 0.95) * PI / 2, c = Math.cos(th), s = Math.sin(th);
    let P1, P2, P3, Q2, P0, P4;
    const O = 2; /* the middle of the sheet stays put */
    if (p.wrap === 0 && p.read === 0) {
      P1 = [O - c, 0]; P3 = [O + c, 0]; P2 = [O, s]; Q2 = [O, -s]; P0 = [O - c - 1, 0]; P4 = [O + c + 1, 0];
    } else {
      const a = leafAngles(p), at = (r) => [O + Math.cos(r), -Math.sin(r)];
      P1 = P3 = [O, 0]; P4 = at(a.right); Q2 = at(a.back); P0 = at(a.left); P2 = at(a.front);
    }
    /* The rear layer starts at the small angle it had when the sheet was folded, and closes just before the push begins.
       Its bottom edge swings on the long fold, so the page keeps its height. */
    const lean = GAP * (1 - Math.min(1, p.push * 20));
    const quad = (A, B, down) => {
      if (!down) return [[A[0], 0, A[1]], [B[0], 0, B[1]], [B[0], H, B[1]], [A[0], H, A[1]]];
      const y = H - H * Math.cos(lean), dz = -H * Math.sin(lean);
      return [[A[0], H, A[1]], [B[0], H, B[1]], [B[0], y, B[1] + dz], [A[0], y, A[1] + dz]];
    };
    out.b1 = quad(P0, P1); out.b2 = quad(P1, P2); out.b3 = quad(P2, P3); out.b4 = quad(P3, P4);
    out.t1 = quad(P0, P1, true); out.t2 = quad(P1, Q2, true); out.t3 = quad(Q2, P3, true); out.t4 = quad(P3, P4, true);
    return out;
  }

  /* What a reader finds in the finished booklet: [front of leaf, back of leaf] from the cover on. */
  function bookOrder() {
    return ["b4", "t4", "t3", "t2", "t1", "b1", "b2", "b3"].map((c) => PAGES[c]);
  }
  return { PAGES, CELLS, STEPS, REST, GAP, stateAt, pose, leafAngles, bookOrder, ease };
});
