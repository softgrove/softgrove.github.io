// Run: node tests/pieces_per_sheet_test.mjs   (after python3 build.py)
// Tests the pieces-per-sheet logic exactly as shipped in the built guide page.
// Expected values are hand-derived from the kerf rule n*p + (n-1)*kerf <= space
// (see comments), not taken from the implementation's own output.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../docs/guides/plywood-cut-calculator/index.html", import.meta.url), "utf8");
const m = html.match(/<script id="pps-logic">([\s\S]*?)<\/script>/);
assert.ok(m, "pps-logic script is present in the built guide page");
const ctx = {}; vm.createContext(ctx); vm.runInContext(m[1], ctx);
const { piecesPerSheet, sheetsNeeded } = ctx.PiecesPerSheet;
const count = (sw, sl, pw, pl, kerf, rot = true) =>
  piecesPerSheet({ sheetWidth: sw, sheetLength: sl, pieceWidth: pw, pieceLength: pl, kerf, allowRotation: rot }).count;

// 48/24 = 2 across, 96/24 = 4 along, zero kerf -> 8
assert.equal(count(48, 96, 24, 24, 0), 8);
// with 1/8 kerf: 2*24 + 0.125 = 48.125 > 48 -> 1 across; 4*24 + 3*0.125 > 96 -> 3 along -> 3
// (the page FAQ already states eight 24x24 panels cannot come from 48x96 with a kerf)
assert.equal(count(48, 96, 24, 24, 0.125), 3);
// 12x12: 4 x 8 = 32 with no kerf; 3 x 7 = 21 with 1/8 kerf
assert.equal(count(48, 96, 12, 12, 0), 32);
assert.equal(count(48, 96, 12, 12, 0.125), 21);
// Guide's own worked example: 49x20 parts on 48x96 -> two per sheet
assert.equal(count(48, 96, 49, 20, 0), 2);
// Mixed layout beats either single grid: one 28-wide column of four 20-long pieces (80 <= 96)
// plus one 20-wide column of three 28-long pieces (84 <= 96); 28 + 20 = 48 -> 7. Single grids give 6 and 4.
assert.equal(count(48, 96, 20, 28, 0), 7);
// Fewer rows of one orientation can beat a full block: one row of six 7-wide pieces (42 <= 48, 12 long),
// then 4 x 12 pieces turned 90 degrees on the remaining 84 (4*12 = 48 across, 12*7 = 84 along) -> 6 + 48 = 54,
// which equals the area limit floor(4608 / 84) = 54. Full blocks only reach 52.
assert.equal(count(48, 96, 7, 12, 0), 54);
// Two rows of five 9-wide pieces (45 <= 48, 24 long), then 4 x 8 turned pieces on the remaining 72 -> 10 + 32 = 42.
assert.equal(count(48, 96, 9, 12, 0), 42);
// Rotation off: 2 across (40 <= 48) x 3 along (84 <= 96) -> 6
assert.equal(count(48, 96, 20, 28, 0, false), 6);
// Query seen in Search Console: 1.25 ft x 3 ft pieces from a 3 ft x 9 ft sheet.
// 36 in wide piece across the 36 in sheet, 108 / 15 = 7.2 -> 7 (area limit 3888 / 540 = 7.2 -> 7)
assert.equal(count(36, 108, 15, 36, 0), 7);
// Metric: 1220 x 2440 sheet, 600 x 400 parts, 3 mm kerf.
// 600 across: 2 (1203 <= 1220); 400 along: 6 (2415 <= 2440) -> 12.
// 400 across: 3 (1206 <= 1220); 600 along: 4 (2409 <= 2440) -> 12. Area limit 12 -> 12.
assert.equal(count(1220, 2440, 600, 400, 3), 12);
// Piece exactly the sheet size fits once even with a kerf (no cut needed at the edge)
assert.equal(count(48, 96, 48, 96, 0.125), 1);
// Only fits when rotated
assert.equal(count(48, 96, 96, 48, 0.125, true), 1);

// Boundaries: does not fit / invalid input must throw, not return 0
assert.throws(() => count(48, 96, 96, 48, 0, false), /does not fit/);
assert.throws(() => count(48, 96, 50, 100, 0), /does not fit/);
assert.throws(() => count(48, 96, 0, 24, 0), /greater than zero/);
assert.throws(() => count(48, 96, 24, 24, -1), /negative/);
assert.throws(() => count("", 96, 24, 24, 0), /greater than zero/);

// Sheets for a quantity: 20 pieces at 3 per sheet -> 7 sheets; 21 at 21 -> 1; 22 at 21 -> 2
assert.equal(sheetsNeeded(20, 3), 7);
assert.equal(sheetsNeeded(21, 21), 1);
assert.equal(sheetsNeeded(22, 21), 2);
assert.throws(() => sheetsNeeded(0, 3), /greater than zero/);

// Every layout must be physically valid: inside the sheet, no overlap, kerf between neighbours.
function assertValid(sw, sl, pw, pl, kerf, rot) {
  const r = piecesPerSheet({ sheetWidth: sw, sheetLength: sl, pieceWidth: pw, pieceLength: pl, kerf, allowRotation: rot });
  assert.equal(r.placements.length, r.count);
  assert.ok(r.count <= r.areaLimit, `count ${r.count} within area limit ${r.areaLimit}`);
  r.placements.forEach((p, i) => {
    assert.ok(p.x >= -1e-6 && p.y >= -1e-6 && p.x + p.width <= sw + 1e-6 && p.y + p.height <= sl + 1e-6, `piece ${i} inside sheet`);
    const dimsOk = (Math.abs(p.width - pw) < 1e-9 && Math.abs(p.height - pl) < 1e-9) || (rot && Math.abs(p.width - pl) < 1e-9 && Math.abs(p.height - pw) < 1e-9);
    assert.ok(dimsOk, `piece ${i} has the requested size`);
    r.placements.slice(i + 1).forEach(q => {
      const gapX = Math.max(q.x - (p.x + p.width), p.x - (q.x + q.width));
      const gapY = Math.max(q.y - (p.y + p.height), p.y - (q.y + q.height));
      assert.ok(gapX >= kerf - 1e-6 || gapY >= kerf - 1e-6, `pieces ${i} and neighbour separated by the kerf`);
    });
  });
  return r.count;
}
let checked = 0;
for (const [sw, sl] of [[48, 96], [60, 60], [1220, 2440], [36, 108]]) {
  for (const pw of [5, 11.75, 15, 20, 23.5, 28, 400]) for (const pl of [7, 12, 24, 28, 36, 600]) {
    for (const kerf of [0, 0.125, 3]) for (const rot of [true, false]) {
      const fits = (pw <= sw && pl <= sl) || (rot && pl <= sw && pw <= sl);
      if (!fits || (sw * sl) / (pw * pl) > 400) continue; // pairwise check is O(n^2); keep n small
      assertValid(sw, sl, pw, pl, kerf, rot); checked += 1;
    }
  }
}
assert.ok(checked > 200, `validated ${checked} layouts`);

// Small parts on a metric sheet must stay instant in the browser (search counts only, builds once).
// Lower bound: the plain grid 244 x 348 = 84912 (floor(1220/5), floor(2440/7)).
// Upper bound: area limit floor(1220 * 2440 / 35) = 85051. A mixed layout may land between the two.
const t0 = performance.now();
const big = count(1220, 2440, 5, 7, 0);
assert.ok(big >= 84912 && big <= 85051, `large count ${big} within hand-derived bounds`);
assert.ok(performance.now() - t0 < 500, "large count stays fast");

// Static table in the page must equal what the shipped JS computes (Python mirror cannot drift).
const rows = [...html.matchAll(/<tr data-w="([\d.]+)" data-l="([\d.]+)">.*?<td data-kerf="0">(\d+)<\/td><td data-kerf="0.125">(\d+)<\/td><\/tr>/g)];
assert.equal(rows.length, 12, "table has 12 rows");
for (const [, w, l, k0, k125] of rows) {
  assert.equal(count(48, 96, Number(w), Number(l), 0), Number(k0), `${w}x${l} no kerf`);
  assert.equal(count(48, 96, Number(w), Number(l), 0.125), Number(k125), `${w}x${l} 1/8 kerf`);
}
// Two table cells pinned to hand-derived literals so an empty/zero table cannot pass.
const cell = (w, l) => rows.find(r => r[1] === String(w) && r[2] === String(l));
assert.deepEqual(cell(24, 24).slice(3, 5), ["8", "3"]);
assert.deepEqual(cell(20, 28).slice(3, 5), ["7", "6"]); // kerf: 28+20+0.125 > 48 -> single grid 2 x 3
console.log(`OK pieces_per_sheet: literals + ${checked} layout validations + ${rows.length} table rows`);
