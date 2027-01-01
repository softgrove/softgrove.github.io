(function exposeCrossStitchCore(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.CrossStitchCore = api;
}(typeof self !== "undefined" ? self : globalThis, function makeCrossStitchCore() {
  "use strict";

  const symbols = Array.from("●■▲◆★○□△◇☆✚✖♥♣♠▼◐◧▽♦ABCDEFGHJKLMNPRSTUVWXYZ").slice(0, 40);
  const linear = Array.from({ length: 256 }, (_, i) => {
    const v = i / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });

  function lab(r, g, b) {
    const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
    const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
    const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
    return { l: 116 * y - 16, a: 500 * (x - y), b: 200 * (y - z) };
  }

  function genericThreads() {
    const range = [];
    function add(r, g, b) {
      const rgb = [r, g, b].map(v => Math.floor(255 * v));
      const code = "#" + rgb.map(v => v.toString(16).padStart(2, "0")).join("").toUpperCase();
      range.push({ code, rgb, lab: lab(...rgb.map(v => linear[v])) });
    }
    for (let h = 0; h < 24; h++) {
      for (const s of [0.12, 0.25, 0.42, 0.65, 0.95]) {
        for (const v of [0.28, 0.5, 0.72, 0.94]) {
          function channel(n) {
            const k = (n + h / 4) % 6;
            return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
          }
          add(channel(5), channel(3), channel(1));
        }
      }
    }
    for (let i = 0; i < 12; i++) add(i / 11, i / 11, i / 11);
    return range;
  }
  const range = genericThreads();

  function spans(size, count) {
    const scale = size / count;
    return Array.from({ length: count }, (_, i) => {
      const from = i * scale, to = (i + 1) * scale, parts = [];
      for (let p = Math.floor(from); p < Math.min(size, to); p++) {
        const cover = Math.min(to, p + 1) - Math.max(from, p);
        if (cover > 1e-9) parts.push({ p, cover });
      }
      return parts;
    });
  }

  // Averaging in linear light keeps fine white detail from turning too dark.
  function shrink({ width, height, rgba }, w, h) {
    const xs = spans(width, w), ys = spans(height, h);
    const grid = new Array(w * h).fill(null);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let r = 0, g = 0, b = 0, a = 0, area = 0;
        for (const row of ys[y]) {
          for (const col of xs[x]) {
            const i = (row.p * width + col.p) * 4;
            const cover = row.cover * col.cover, alpha = cover * rgba[i + 3] / 255;
            r += linear[rgba[i]] * alpha;
            g += linear[rgba[i + 1]] * alpha;
            b += linear[rgba[i + 2]] * alpha;
            a += alpha;
            area += cover;
          }
        }
        if (area && a >= area * 0.5) grid[y * w + x] = lab(r / a, g / a, b / a);
      }
    }
    return grid;
  }

  function distance2(c, t) {
    const l = c.l - t.l, a = c.a - t.a, b = c.b - t.b;
    return l * l + a * a + b * b;
  }

  function nearest(c, threads, taken) {
    let best = -1, min = Infinity;
    for (let i = 0; i < threads.length; i++) {
      const d = distance2(c, threads[i].lab);
      if (d < min && (!taken || !taken.has(threads[i]))) {
        min = d;
        best = i;
      }
    }
    return best;
  }

  function sum() {
    return { l: 0, a: 0, b: 0, n: 0 };
  }

  function add(group, point, weight) {
    group.l += point.l * weight;
    group.a += point.a * weight;
    group.b += point.b * weight;
    group.n += weight;
  }

  function mean({ l, a, b, n }) {
    return { l: l / n, a: a / n, b: b / n, n };
  }

  function pick(grid, limit) {
    const bins = new Map();
    // Swift rounds midpoint ties away from zero, including on negative Lab axes.
    const round = v => Math.sign(v) * Math.round(Math.abs(v));
    for (const c of grid) {
      if (!c) continue;
      const key = round(c.l / 3) * 1000000 + (round(c.a / 4) + 100) * 1000 + round(c.b / 4) + 100;
      if (!bins.has(key)) bins.set(key, sum());
      add(bins.get(key), c, 1);
    }
    if (!bins.size) return [];
    const points = Array.from(bins.keys()).sort((a, b) => a - b).map(k => mean(bins.get(k)));
    const total = sum();
    const best = points.map(p => {
      add(total, p, p.n);
      const thread = range[nearest(p, range)];
      return { thread, distance: Math.sqrt(distance2(p, thread.lab)) };
    });

    function settle(chosen, rounds) {
      for (let r = 0; r < rounds; r++) {
        const groups = chosen.map(sum);
        for (const p of points) add(groups[nearest(p, chosen)], p, p.n);
        const taken = new Set();
        for (const group of groups) {
          if (group.n) taken.add(range[nearest(mean(group), range, taken)]);
        }
        const next = Array.from(taken);
        if (next.length === chosen.length && next.every((t, i) => t === chosen[i])) break;
        chosen = next;
      }
      return chosen;
    }

    let chosen = [range[nearest(mean(total), range)]], stalls = 0;
    while (chosen.length < limit && stalls < 3) {
      let worst = -1, score = 0;
      for (let i = 0; i < points.length; i++) {
        const p = points[i], current = chosen[nearest(p, chosen)];
        const gain = Math.sqrt(distance2(p, current.lab)) - best[i].distance;
        const weighted = gain * Math.sqrt(Math.min(p.n, 50));
        if (gain > 1 && weighted > score) {
          worst = i;
          score = weighted;
        }
      }
      if (worst < 0 || chosen.includes(best[worst].thread)) break;
      const before = chosen.length;
      chosen = settle([...chosen, best[worst].thread], before + 1 === limit ? 8 : 2);
      stalls = chosen.length <= before ? stalls + 1 : 0;
    }
    return chosen;
  }

  function tidy(cells, grid, chosen, w, h, level) {
    const limit = [0, 10, 18, 32][level] ** 2;
    let changed = false;
    for (let y = 0; y < h; y++) {
      nextCell: for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (cells[i] < 0) continue;
        let best = -1, min = limit;
        for (let ny = Math.max(0, y - 1); ny <= Math.min(h - 1, y + 1); ny++) {
          for (let nx = Math.max(0, x - 1); nx <= Math.min(w - 1, x + 1); nx++) {
            const j = ny * w + nx, n = cells[j];
            if (j === i || n < 0) continue;
            if (n === cells[i]) continue nextCell;
            const d = distance2(chosen[n].lab, grid[i]);
            if (d < min) { best = n; min = d; }
          }
        }
        if (best >= 0) { cells[i] = best; changed = true; }
      }
    }
    return changed;
  }

  function makePattern(image, { width = 80, maxColors = 24, cleanup = 2 } = {}) {
    const clamp = (v, min, max) => Math.max(min, Math.min(max, Math.round(v)));
    const w = clamp(width, 10, 200), h = clamp(w * image.height / image.width, 10, 400);
    const grid = shrink(image, w, h);
    const chosen = pick(grid, clamp(maxColors, 2, 40));
    const cells = Int16Array.from(grid, c => c ? nearest(c, chosen) : -1);
    const level = clamp(cleanup, 0, 3);
    for (let pass = 0; level && pass < 4; pass++) {
      if (!tidy(cells, grid, chosen, w, h, level)) break;
    }
    const usage = chosen.map(() => 0);
    for (const i of cells) if (i >= 0) usage[i]++;
    const order = chosen.map((_, i) => i).filter(i => usage[i])
      .sort((a, b) => usage[b] - usage[a] || (chosen[a].code < chosen[b].code ? -1 : 1));
    const indices = chosen.map((_, i) => order.indexOf(i));
    const counts = order.map(i => usage[i]);
    return {
      width: w, height: h, threads: order.map(i => chosen[i]), counts,
      cells: cells.map(i => i < 0 ? -1 : indices[i]),
      stitchCount: counts.reduce((a, b) => a + b, 0),
    };
  }

  function materials(pattern, count = 14) {
    const s = 25.4 / count * (count === 28 ? 2 : 1);
    const widthMM = pattern.width * s, heightMM = pattern.height * s;
    const margin = 3 * 25.4;
    const perStitch = s * (2 * Math.SQRT2 + 2);
    const lines = pattern.threads.map((thread, i) => {
      const stitches = pattern.counts[i];
      const flossMM = stitches * perStitch * 2 * 1.3 / 6;
      return { thread, stitches, flossMM, skeins: Math.max(1, Math.ceil(flossMM / 8000)) };
    });
    return {
      widthMM, heightMM, clothWidthMM: widthMM + 2 * margin, clothHeightMM: heightMM + 2 * margin,
      lines, totalSkeins: lines.reduce((n, line) => n + line.skeins, 0),
    };
  }

  function dimensions(w, h, unit, separator = " × ") {
    const divisor = unit === "cm" ? 10 : 25.4;
    return (w / divisor).toFixed(1) + separator + (h / divisor).toFixed(1) + " " + unit;
  }

  const papers = { a4: [595.276, 841.89], letter: [612, 792] };
  const cell = 9, overlap = 2, listRows = 34;

  function tiling(width, height, paper) {
    const [w, h] = papers[paper];
    function split(total, room) {
      const fits = Math.floor(room / cell);
      const step = total <= fits ? total : Math.max(10, Math.floor((fits - overlap) / 10) * 10);
      const parts = [];
      for (let start = 0; start < total; start += step) {
        parts.push({ start, from: Math.max(0, start - overlap), end: Math.min(total, start + step) });
      }
      return parts;
    }
    return { columns: split(width, w - 72 - 16), rows: split(height, h - 72 - 16 - 34) };
  }

  // Base PDF fonts lack the geometric marks. Reuse each outline as a Form XObject.
  function symbolForm(symbol) {
    const circle = "5 1 m 7.21 1 9 2.79 9 5 c 9 7.21 7.21 9 5 9 c 2.79 9 1 7.21 1 5 c 1 2.79 2.79 1 5 1 c h";
    const square = "1 1 8 8 re", triangle = "5 9 m 9 1 l 1 1 l h";
    const diamond = "5 9.5 m 9.5 5 l 5 .5 l .5 5 l h";
    const star = "5 9.5 m 6.3 6.4 l 9.5 6.4 l 7 4.2 l 8 1 l 5 3 l 2 1 l 3 4.2 l .5 6.4 l 3.7 6.4 l h";
    const down = "1 9 m 9 9 l 5 1 l h";
    const shapes = {
      "●": circle, "■": square, "▲": triangle, "◆": diamond, "★": star,
      "○": circle, "□": square, "△": triangle, "◇": diamond, "☆": star,
      "✚": "4 1 2 8 re 1 4 8 2 re",
      "✖": "1 2 m 2 1 l 5 4 l 8 1 l 9 2 l 6 5 l 9 8 l 8 9 l 5 6 l 2 9 l 1 8 l 4 5 l h",
      "♥": "5 1 m -4 8 3 11 5 7 c 7 11 14 8 5 1 c",
      "♣": "3 1 m 5 4 l 0 1 0 7 3.3 6 c 1 11 9 11 6.7 6 c 10 7 10 1 5 4 c 7 1 l h",
      "♠": "5 9.5 m -3 3 2 1 4.5 3.5 c 3 1 l 7 1 l 5.5 3.5 l 8 1 13 3 5 9.5 c",
      "▼": down, "▽": down, "♦": "5 10 m 8 5 l 5 0 l 2 5 l h",
    };
    if (symbol === "◐") return circle + " S 5 1 m 5 9 l 2.79 9 1 7.21 1 5 c 1 2.79 2.79 1 5 1 c f";
    if (symbol === "◧") return square + " S 1 1 4 8 re f";
    if (shapes[symbol]) return "1 j " + shapes[symbol] + ("○□△◇☆▽".includes(symbol) ? " S" : " f");
    const x = "MW".includes(symbol) ? 0.9 : "JT".includes(symbol) ? 2.5 : 2;
    return `BT /B 8.7 Tf ${x} 1.9 Td (${symbol}) Tj ET`;
  }

  function pdf(pattern, { paper = "a4", colored = true, count = 14 } = {}) {
    const [W, H] = papers[paper];
    const { columns, rows } = tiling(pattern.width, pattern.height, paper);
    const m = materials(pattern, count);
    const lists = Math.max(1, Math.ceil(m.lines.length / listRows));
    const pages = lists + columns.length * rows.length;
    const firstPage = 5 + pattern.threads.length;
    const enc = new TextEncoder(), parts = [], offsets = [0];
    let length = 0;
    function put(s) {
      const bytes = enc.encode(s);
      parts.push(bytes);
      length += bytes.length;
    }
    function object(body) {
      const n = offsets.length;
      offsets.push(length);
      put(`${n} 0 obj\n${body}\nendobj\n`);
    }
    function stream(body, dict = "") {
      object(`<<${dict}/Length ${enc.encode(body).length}>>\nstream\n${body}\nendstream`);
    }
    put("%PDF-1.4\n");
    object("<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</PrintScaling/None>>>>");
    const kids = Array.from({ length: pages }, (_, i) => (firstPage + 2 * i) + " 0 R");
    object(`<</Type/Pages/Kids[${kids.join(" ")}]/Count ${pages}>>`);
    object("<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>");
    object("<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold>>");
    const forms = pattern.threads.map((_, i) => {
      stream(symbolForm(symbols[i]), "/Type/XObject/Subtype/Form/BBox[0 0 10 10]/Resources<</Font<</B 4 0 R>>>>");
      return `/S${i} ${5 + i} 0 R`;
    }).join("");
    const resources = `/Resources<</Font<</F 3 0 R/B 4 0 R>>/XObject<<${forms}>>>>`;
    const num = v => Math.round(v * 1000) / 1000;
    const colors = pattern.threads.map(t => t.rgb.map(v => num(v / 255)).join(" ") + " rg");
    const faded = pattern.threads.map(t => t.rgb.map(v => num(0.65 + 0.35 * v / 255)).join(" ") + " rg");
    let page = 0, ops;
    function text(s, x, y, size = 10, bold = false) {
      const escaped = String(s).replace(/[()\\]/g, "\\$&");
      ops.push(`0 g BT /${bold ? "B" : "F"} ${size} Tf ${num(x)} ${num(H - y - size)} Td (${escaped}) Tj ET`);
    }
    function begin(title) {
      ops = [];
      text(title, 36, 26, 11, true);
      text(`Page ${++page} / ${pages}`, W - 96, 27, 9);
    }
    function end() {
      object(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]${resources}/Contents ${offsets.length + 1} 0 R>>`);
      stream(ops.join("\n"));
    }
    function mark(i, cx, cy, white) {
      const ink = white ? 1 : 0;
      ops.push(`q ${ink} g ${ink} G 1 w .7 0 0 .7 ${num(cx - 3.5)} ${num(H - cy - 3.5)} cm /S${i} Do Q`);
    }
    function sizes(w, h) {
      return dimensions(w, h, "cm", " x ") + " (" + dimensions(w, h, "in", " x ") + ")";
    }
    for (let k = 0; k < lists; k++) {
      begin("Cross stitch pattern  /  Threads");
      if (!k) {
        text(`${pattern.width} x ${pattern.height} grid    ${pattern.stitchCount} stitches    ${count} count${count === 28 ? " over two" : ""}`, 36, 44);
        text("Finished size    " + sizes(m.widthMM, m.heightMM), 36, 57);
        text("Cloth to cut      " + sizes(m.clothWidthMM, m.clothHeightMM) + "    (3 in on each side)", 36, 70);
        text("Match hex colors to your thread samples. Screen and print colors are approximate. No manufacturer numbers.", 36, 86, 8);
        text("Estimated skeins use two strands, 30% extra and 8 m of six-strand floss per skein.", 36, 98, 8);
      }
      text("Symbol", 36, 115, 8);
      text("Hex", 126, 115, 8);
      text("Stitches", W - 173, 115, 8);
      text("Skeins", W - 79, 115, 8);
      for (let i = k * listRows; i < Math.min(m.lines.length, (k + 1) * listRows); i++) {
        const y = 130 + i % listRows * 18;
        const line = m.lines[i];
        mark(i, 46, y + 7, false);
        if (colored) ops.push(`${colors[i]} .6 G .5 w 70 ${num(H - y - 14)} 44 14 re B`);
        text(line.thread.code, 126, y + 1, 10, true);
        text(line.stitches, W - 173, y + 1);
        text(line.skeins, W - 79, y + 1, 10, true);
      }
      end();
    }

    rows.forEach((row, ri) => columns.forEach((col, ci) => {
      begin(`Cross stitch pattern  /  ${String.fromCharCode(65 + ci)}${ri + 1}`);
      if (ri || ci) text("Pale overlap repeats 2 stitches. Stitch each square only once.", 36, 40, 8);
      const px = x => 52 + (x - col.from) * cell;
      const py = y => 70 + (y - row.from) * cell;
      for (let y = row.from; y < row.end; y++) {
        for (let x = col.from; x < col.end; x++) {
          const i = pattern.cells[y * pattern.width + x];
          if (i < 0) continue;
          const repeated = x < col.start || y < row.start;
          if (colored || repeated) {
            const fill = colored ? (repeated ? faded[i] : colors[i]) : ".88 g";
            ops.push(`${fill} ${px(x)} ${num(H - py(y + 1))} ${cell} ${cell} re f`);
          }
          mark(i, px(x) + cell / 2, py(y) + cell / 2, colored && !repeated && pattern.threads[i].lab.l < 52);
        }
      }
      const bold = [], thin = [];
      for (let x = col.from; x <= col.end; x++) {
        (x % 10 ? thin : bold).push(`${px(x)} ${num(H - py(row.from))} m ${px(x)} ${num(H - py(row.end))} l`);
        if (x && x % 10 === 0) text(x, px(x) - 2 - String(x).length * 4, 60, 7);
      }
      for (let y = row.from; y <= row.end; y++) {
        (y % 10 ? thin : bold).push(`52 ${num(H - py(y))} m ${px(col.end)} ${num(H - py(y))} l`);
        if (y && y % 10 === 0) text(y, 49 - String(y).length * 4, py(y) - 9, 7);
      }
      if (colored) ops.push("1 G 2.4 w", ...bold, "S");
      ops.push(".6 G .3 w", ...thin, "S", "0 G 1.1 w", ...bold, "S");
      const cx = pattern.width / 2, cy = pattern.height / 2;
      if (!ri && col.start <= cx && cx < col.end) {
        const x = px(cx);
        ops.push(`0 g ${x} ${num(H - 59)} m ${x - 4} ${num(H - 52)} l ${x + 4} ${num(H - 52)} l f`);
      }
      if (!ci && row.start <= cy && cy < row.end) {
        const y = H - py(cy);
        ops.push(`0 g 34 ${num(y)} m 27 ${num(y - 4)} l 27 ${num(y + 4)} l f`);
      }
      end();
    }));
    const xref = length;
    put(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
    for (const offset of offsets.slice(1)) put(String(offset).padStart(10, "0") + " 00000 n \n");
    put(`trailer\n<</Size ${offsets.length}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`);
    const out = new Uint8Array(length);
    let cursor = 0;
    for (const part of parts) { out.set(part, cursor); cursor += part.length; }
    return out;
  }

  return { symbols, makePattern, materials, dimensions, tiling, pdf };
}));
