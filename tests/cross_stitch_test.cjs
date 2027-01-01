const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { performance } = require("node:perf_hooks");
const core = require("../cross_stitch_core.js");

function image(width, height, pixel) {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) rgba.set(pixel(i % width, Math.floor(i / width)), i * 4);
  return { width, height, rgba };
}

const black = [0, 0, 0, 255], white = [255, 255, 255, 255];
const photo = image(120, 80, (x, y) => [x * 2, y * 3, (x * y) % 256, 255]);
const settings = { width: 73, maxColors: 9, cleanup: 2 };
const first = core.makePattern(photo, settings);
assert.deepEqual(first, core.makePattern(photo, settings));
assert.equal(first.width, 73);
assert.equal(first.height, 49);
assert.equal(first.stitchCount, 73 * 49);
assert.ok(first.threads.length > 1 && first.threads.length <= 9);
assert.deepEqual(first.counts, first.counts.slice().sort((a, b) => b - a));
assert.equal(core.makePattern(photo, { width: 0, maxColors: 1 }).width, 10);
assert.equal(core.makePattern(photo, { maxColors: 1 }).threads.length, 2);
assert.equal(core.makePattern(image(2, 3, () => black), { width: 200 }).height, 300);

const half = core.makePattern(image(20, 20, x => [200, 0, 0, x < 10 ? 128 : 127]), { width: 20 });
assert.equal(half.stitchCount, 200);
assert.equal(half.cells[15], -1);
assert.equal(half.cells[5], 0);
const empty = core.makePattern(image(2, 2, () => [0, 0, 0, 0]), { width: 10 });
assert.equal(empty.stitchCount, 0);
assert.ok(empty.cells.every(v => v === -1));
assert.deepEqual(empty.threads, []);
assert.equal(core.materials(empty).totalSkeins, 0);

const solid = core.makePattern(image(1, 1, () => black), { width: 100, maxColors: 40 });
assert.deepEqual(solid.counts, [10000]);
assert.equal(solid.threads[0].code, "#000000");
const mixed = core.makePattern(image(40, 40, x => x % 2 ? white : black), { width: 10 });
assert.equal(mixed.threads[0].code, "#B9B9B9", "linear-light average nearest gray");
const enlarged = core.makePattern(image(2, 2, (x, y) => x === y ? white : black), { width: 40 });
assert.deepEqual(enlarged.counts, [800, 800]);
assert.deepEqual(enlarged.threads.map(t => t.code), ["#000000", "#FFFFFF"]);
assert.equal(enlarged.cells[0], 1);

function loneStitches({ width, height, cells }) {
  let lone = 0;
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] < 0) continue;
    let twin = false;
    const x = i % width, y = Math.floor(i / width);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        if (x + dx < 0 || x + dx >= width || y + dy < 0 || y + dy >= height) continue;
        if ((dx || dy) && cells[i] === cells[i + dx + dy * width]) twin = true;
      }
    }
    if (!twin) lone++;
  }
  return lone;
}
const dots = image(21, 21, (x, y) => {
  const v = y === 10 ? ({ 3: 116, 8: 132, 13: 162, 18: 255 }[x] ?? 92) : 92;
  return [v, v, v, 255];
});
const lone = [0, 1, 2, 3].map(cleanup => loneStitches(core.makePattern(dots, { width: 21, cleanup })));
assert.deepEqual(lone, [4, 3, 2, 1], "cleanup keeps the high contrast highlight");

for (const count of [11, 14, 16, 18, 28]) {
  const s = 25.4 / (count === 28 ? 14 : count);
  const per = (2 * Math.hypot(s, s) + 2 * s) * 2 * 1.3 / 6;
  const threshold = Math.floor(8000 / per);
  for (const n of [1, threshold, threshold + 1, 10000, 80000]) {
    const m = core.materials({ ...solid, counts: [n] }, count);
    assert.ok(Math.abs(m.lines[0].flossMM - n * per) < 1e-8);
    assert.equal(m.totalSkeins, Math.ceil(n * per / 8000));
    assert.equal(m.widthMM, 100 * s);
    assert.ok(Math.abs(m.clothWidthMM - m.widthMM - 152.4) < 1e-9);
    assert.ok(Math.abs(m.clothHeightMM - m.heightMM - 152.4) < 1e-9);
  }
}
assert.deepEqual(core.materials(solid, 14), core.materials(solid, 28));
assert.equal(core.materials(solid, 14).totalSkeins, 5);
assert.equal(core.materials(enlarged).totalSkeins, 2);
assert.equal(core.dimensions(254, 127, "in"), "10.0 × 5.0 in");
assert.equal(core.dimensions(254, 127, "cm"), "25.4 × 12.7 cm");

let seed = 12345;
function sample() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed >>> 24;
}
const noise = image(200, 200, () => [sample(), sample(), sample(), 255]);
const start = performance.now();
const large = core.makePattern(noise, { width: 201, maxColors: 41, cleanup: 3 });
const elapsed = performance.now() - start;
assert.ok(elapsed < 3000, `conversion took ${elapsed} ms`);
assert.equal(large.width, 200);
assert.equal(large.height, 200);
assert.equal(large.threads.length, 40);
assert.equal(new Set(core.symbols).size, 40);
assert.equal(new Set(large.threads.map(t => t.code)).size, 40);
large.threads.forEach((t, i) => {
  assert.match(t.code, /^#[0-9A-F]{6}$/);
  assert.equal(large.counts[i], large.cells.filter(v => v === i).length);
});

function checkPDF(pattern, options, pageCount) {
  const text = Buffer.from(core.pdf(pattern, options)).toString("latin1");
  assert.ok(text.startsWith("%PDF-1.4"));
  assert.equal(text.match(/\/Type\/Page\b/g).length, pageCount);
  assert.equal(Number(text.match(/\/Count (\d+)/)[1]), pageCount);
  const start = Number(text.match(/startxref\n(\d+)\n%%EOF\n$/)[1]);
  assert.equal(text.slice(start, start + 4), "xref");
  const lines = text.slice(start).split("\n");
  const size = Number(lines[1].split(" ")[1]);
  assert.equal(size, Number(text.match(/\/Size (\d+)/)[1]));
  for (let id = 1; id < size; id++) {
    const offset = Number(lines[id + 2].slice(0, 10));
    assert.ok(text.startsWith(id + " 0 obj\n", offset), "xref " + id);
  }
  for (const m of text.matchAll(/\/Length (\d+)>>\nstream\n/g)) {
    assert.ok(text.startsWith("\nendstream", m.index + m[0].length + Number(m[1])));
  }
  return text;
}
checkPDF(empty, {}, 2);
const color = checkPDF(large, { paper: "a4" }, 14);
assert.match(color, /MediaBox\[0 0 595.276 841.89\]/);
assert.match(color, /\/S39 Do/);
assert.match(color, / rg /);
assert.match(color, /pattern  \/  D3/);
assert.match(color, /0 g 70 782\.89 m 66 789\.89 l 74 789\.89 l f/);
assert.match(color, /0 g 34 483\.89 m 27 479\.89 l 27 487\.89 l f/);
const mono = checkPDF(solid, { paper: "letter", colored: false }, 5);
assert.match(mono, /MediaBox\[0 0 612 792\]/);
assert.doesNotMatch(mono, / rg\b/);
assert.equal(mono.match(/\/S0 Do/g).length, 1 + 102 * 102);
assert.equal(mono.match(/\.88 g /g).length, 102 * 102 - 10000);
for (const [paper, w, h] of [["a4", 56, 79], ["letter", 58, 74]]) {
  const fit = core.tiling(w, h, paper);
  assert.equal(fit.columns.length * fit.rows.length, 1);
  const split = core.tiling(w + 1, h + 1, paper);
  for (const parts of [split.columns, split.rows]) {
    assert.equal(parts.length, 2);
    assert.equal(parts[1].start % 10, 0);
    assert.equal(parts[0].end - parts[1].from, 2);
  }
}

const read = file => readFileSync(join(__dirname, "..", file), "utf8");
const browser = read("cross_stitch.js");
assert.match(browser, /new Worker\("\/assets\/cross-stitch-worker.js"\)/);
assert.match(browser, /worker\.terminate\(\)/);
assert.match(browser, /HEIC is not supported here/);
for (const suffix of ["", "_worker", "_core"]) {
  const file = "cross_stitch" + suffix + ".js";
  assert.doesNotMatch(read(file), /\b(fetch|XMLHttpRequest|sendBeacon|WebSocket)\b/);
  assert.equal(read(file), read("docs/assets/" + file.replaceAll("_", "-")));
}
const page = read("docs/tools/cross-stitch-pattern-generator/index.html");
assert.ok(page.match(/<title>(.*?)<\/title>/)[1].length <= 60);
assert.match(page, /ct=web_cross_stitch/);
assert.match(page, /accept="image\/jpeg,image\/png,image\/webp"/);
console.log(`Cross stitch tests passed. 200 x 200, 40 colors in ${elapsed.toFixed(1)} ms. Lone stitches: ${lone.join(", ")}.`);
