const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { performance } = require("node:perf_hooks");
const art = require("../string_art_core.js");

const browserSource = readFileSync(join(__dirname, "../string_art.js"), "utf8");
const generatedPage = readFileSync(join(__dirname, "../docs/tools/string-art-generator/index.html"), "utf8");
assert.match(browserSource, /new Worker\("\/assets\/string-art-worker\.js"\)/,
  "conversion must run in a Web Worker");
assert.doesNotMatch(browserSource, /\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket)\b/,
  "photo handling must not contain network-sending APIs");
assert.match(browserSource, /HEIC is not supported here/,
  "HEIC must have a specific error message");
assert.match(generatedPage, /accept="image\/jpeg,image\/png,image\/webp"/);
assert.match(generatedPage, /id="sa-status" role="status" aria-live="polite"/);

function independentThreadLength(sequence, pinCount, diameterMM) {
  const points = Array.from({ length: pinCount }, (_, index) => {
    const angle = 2 * Math.PI * index / pinCount;
    return [0.5 + 0.5 * Math.sin(angle), 0.5 - 0.5 * Math.cos(angle)];
  });
  let units = 0;
  for (let step = 1; step < sequence.length; step += 1) {
    const from = points[sequence[step - 1]];
    const to = points[sequence[step]];
    units += Math.hypot(to[0] - from[0], to[1] - from[1]);
  }
  return units * diameterMM;
}

function assertValidSequence(sequence, pinCount) {
  assert.ok(sequence.length > 1, "solver must produce at least one step");
  for (let index = 0; index < sequence.length; index += 1) {
    assert.ok(sequence[index] >= 0 && sequence[index] < pinCount,
      `pin index ${sequence[index]} must be within 0..${pinCount - 1}`);
    if (index > 0) {
      assert.notEqual(sequence[index], sequence[index - 1],
        "two consecutive sequence entries must not use the same pin");
    }
  }
}

const deterministicInput = {
  pixels: art.sampleTarget(art.GRID_SIZE),
  size: art.GRID_SIZE,
  pinCount: 180,
  lineCount: 400,
  diameterMM: 400,
  palette: "blackOnWhite",
};
const first = art.solve(deterministicInput).sequence;
const second = art.solve(deterministicInput).sequence;
assert.deepEqual(second, first, "the same input must produce the same steps");
assertValidSequence(first, deterministicInput.pinCount);

const clockwise = art.pinPoints(120);
assert.equal(clockwise.length, 120);
assert.ok(Math.abs(clockwise[0].x - 0.5) < 1e-12);
assert.ok(Math.abs(clockwise[0].y) < 1e-12, "pin 1 must be at the top");
assert.ok(clockwise[1].x > clockwise[0].x,
  "pin 2 must move to the right, so numbering grows clockwise");
assert.equal(art.displayPin(0), 1);
assert.equal(art.displayPin(119), 120);

const lengthSequence = [0, 30, 60, 90, 15, 75];
const expectedLength = independentThreadLength(lengthSequence, 120, 400);
assert.ok(Math.abs(art.threadLength(lengthSequence, 120, 400) - expectedLength) < 1e-9,
  "thread length must equal an independent chord-by-chord calculation");

for (const pinCount of [120, 300]) {
  const result = art.solve({
    pixels: art.sampleTarget(64), size: 64, pinCount, lineCount: 40,
    diameterMM: 400, palette: "blackOnWhite",
  });
  assertValidSequence(result.sequence, pinCount);
  assert.equal(art.pinPoints(pinCount).length, pinCount);
}

const started = performance.now();
const defaultResult = art.solve({
  pixels: art.sampleTarget(art.GRID_SIZE), size: art.GRID_SIZE,
  pinCount: 240, lineCount: 2500, diameterMM: 400,
  palette: "blackOnWhite",
});
const elapsedMS = performance.now() - started;
assertValidSequence(defaultResult.sequence, 240);
assert.ok(defaultResult.sequence.length >= 51,
  "the default result must contain the 50 free steps and at least one Pro step");
assert.ok(elapsedMS <= 5000, `default conversion took ${elapsedMS.toFixed(1)} ms (limit: 5000 ms)`);

console.log(`string art tests passed; default 240-pin/2500-line run: ${elapsedMS.toFixed(1)} ms, ${defaultResult.sequence.length - 1} steps`);

// A run that uses every allowed line must say so; the page wording depends on it.
assert.equal(art.solve({ ...deterministicInput, lineCount: 100 }).hitLineLimit, true);
assert.match(browserSource, /message\.hitLineLimit \?/);
// Thread totals are shown in metres or feet, and the preview uses the real thread thickness.
assert.match(browserSource, /mm \/ 1000 : mm \/ 304\.8/);
assert.match(browserSource, /core\.THREAD_MM \/ diameterMM \* scale/);
console.log("string art result wording and scale checks passed");
