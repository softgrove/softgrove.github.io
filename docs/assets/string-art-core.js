(function exposeStringArtCore(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.StringArtCore = api;
}(typeof self !== "undefined" ? self : globalThis, function makeStringArtCore() {
  "use strict";

  // 2 mm per cell on the default 40 cm board, the same solver grid as the app.
  const GRID_SIZE = 200;
  const THREAD_MM = 0.2;

  function pinPoints(pinCount) {
    return Array.from({ length: pinCount }, (_, index) => {
      const angle = 2 * Math.PI * index / pinCount;
      return {
        x: 0.5 + 0.5 * Math.sin(angle),
        y: 0.5 - 0.5 * Math.cos(angle),
      };
    });
  }

  function displayPin(index) {
    return index + 1;
  }

  function ringDistance(a, b, pinCount) {
    const distance = Math.abs(a - b) % pinCount;
    return Math.min(distance, pinCount - distance);
  }

  function canJoin(a, b, pinCount) {
    return a !== b && ringDistance(a, b, pinCount) >= Math.max(2, Math.floor(pinCount / 12));
  }

  function threadLength(sequence, pinCount, diameterMM) {
    const points = pinPoints(pinCount);
    let total = 0;
    for (let step = 1; step < sequence.length; step += 1) {
      const from = points[sequence[step - 1]];
      const to = points[sequence[step]];
      total += Math.hypot(to.x - from.x, to.y - from.y);
    }
    return total * diameterMM;
  }

  function pinSpacing(pinCount, diameterMM) {
    const points = pinPoints(pinCount);
    return Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y) * diameterMM;
  }

  // Eight light petals on a dark ground, drawn from geometry.
  function sampleTarget(size) {
    const pixels = new Uint8Array(size * size);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const nx = (x + 0.5) / size - 0.5;
        const ny = (y + 0.5) / size - 0.5;
        const radius = Math.hypot(nx, ny);
        const angle = Math.atan2(ny, nx);
        const sector = Math.PI / 4;
        const offset = angle - Math.round(angle / sector) * sector;
        const along = radius * Math.cos(offset);
        const across = Math.abs(radius * Math.sin(offset));
        const reach = (along - 0.07) / 0.35;
        const half = reach > 0 && reach < 1 ? 0.085 * Math.pow(Math.sin(Math.PI * Math.pow(reach, 0.8)), 0.6) : 0;
        let gray = 26;
        if (across < half) gray = 250 - 90 * Math.pow(1 - reach, 2) - 45 * Math.exp(-across / 0.006);
        if (radius < 0.065) gray = 60 + 150 * Math.exp(-(radius * radius) / 0.0009);
        pixels[y * size + x] = Math.max(0, Math.min(255, Math.round(gray)));
      }
    }
    return pixels;
  }

  function quantile(histogram, count, q) {
    const rank = Math.floor(q * Math.max(0, count - 1));
    let seen = 0;
    for (let value = 0; value < histogram.length; value += 1) {
      seen += histogram[value];
      if (seen > rank) return value / 255;
    }
    return 1;
  }

  // Separable Gaussian with reflected edges, for the local-contrast step.
  function gaussian(input, size, sigma) {
    const radius = Math.floor(4 * sigma + 0.5);
    const kernel = [];
    let total = 0;
    for (let k = -radius; k <= radius; k += 1) {
      const value = Math.exp(-0.5 * k * k / (sigma * sigma));
      kernel.push(value);
      total += value;
    }
    const reflect = (i) => {
      while (i < 0 || i >= size) i = i < 0 ? -i - 1 : 2 * size - i - 1;
      return i;
    };
    const pass = (source, vertical) => {
      const out = new Float32Array(source.length);
      for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
          let sum = 0;
          for (let k = -radius; k <= radius; k += 1) {
            sum += kernel[k + radius] * (vertical
              ? source[reflect(y + k) * size + x]
              : source[y * size + reflect(x + k)]);
          }
          out[y * size + x] = sum / total;
        }
      }
      return out;
    };
    return pass(pass(input, true), false);
  }

  function prepareTone(pixels, size, palette) {
    const count = size * size;
    const inside = new Uint8Array(count);
    const histogram = new Uint32Array(256);
    const centre = (size - 1) / 2;
    const radius = centre - 1;
    let insideCount = 0;
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const index = y * size + x;
        const dx = x - centre;
        const dy = y - centre;
        if (dx * dx + dy * dy <= radius * radius) {
          inside[index] = 1;
          histogram[pixels[index]] += 1;
          insideCount += 1;
        }
      }
    }
    const low = quantile(histogram, insideCount, 0.01);
    const high = quantile(histogram, insideCount, 0.99);
    const span = Math.max(1 / 255, high - low);
    const target = new Float32Array(count);
    const weight = new Float32Array(count);
    const tones = new Float32Array(count);
    for (let index = 0; index < count; index += 1) {
      const normalized = Math.max(0, Math.min(1, (pixels[index] / 255 - low) / span));
      tones[index] = palette === "whiteOnBlack" ? normalized : 1 - normalized;
    }
    const soft = gaussian(tones, size, size / 50);
    const half = size / 2;
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const index = y * size + x;
        if (!inside[index]) continue;
        const tone = Math.max(0, Math.min(1, 2 * tones[index] - soft[index]));
        target[index] = 0.3 + 0.7 * tone;
        const dx = (x - centre) / half;
        const dy = (y - centre) / half;
        weight[index] = 1 + Math.exp(-(dx * dx + dy * dy) / (2 * 0.35 * 0.35));
      }
    }
    return { target, weight };
  }

  function linePixels(from, to, size, coverage) {
    const scale = size - 1;
    const x0 = from.x * scale;
    const y0 = from.y * scale;
    const x1 = to.x * scale;
    const y1 = to.y * scale;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(2, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 1.25));
    const path = [];
    let previous = -1;
    for (let step = 0; step <= steps; step += 1) {
      const ratio = step / steps;
      const x = Math.max(0, Math.min(size - 1, Math.round(x0 + dx * ratio)));
      const y = Math.max(0, Math.min(size - 1, Math.round(y0 + dy * ratio)));
      const index = y * size + x;
      if (index !== previous) path.push(index);
      previous = index;
    }
    const gridLength = Math.hypot(dx, dy);
    const share = Math.min(0.999, coverage * gridLength / Math.max(1, path.length));
    return { pixels: Int32Array.from(path), share };
  }

  function solve(options) {
    const {
      pixels, size, pinCount, lineCount, diameterMM,
      palette = "blackOnWhite", recentWindow = 8,
      shouldContinue = () => true, progress = () => {},
    } = options;
    if (!(pixels instanceof Uint8Array) || pixels.length !== size * size) {
      throw new TypeError("pixels must be a Uint8Array matching size × size");
    }
    const points = pinPoints(pinCount);
    const { target, weight } = prepareTone(pixels, size, palette);
    const bare = new Float32Array(size * size);
    bare.fill(1);
    const coverage = Math.min(1, Math.max(0, THREAD_MM * size / diameterMM));
    const cache = new Map();
    const recent = [];
    const sequence = [0];
    let current = 0;
    let hitLineLimit = true;

    function chord(a, b) {
      const low = Math.min(a, b);
      const high = Math.max(a, b);
      const key = low * pinCount + high;
      let line = cache.get(key);
      if (!line) {
        line = linePixels(points[low], points[high], size, coverage);
        cache.set(key, line);
      }
      return line;
    }

    for (let step = 0; step < lineCount; step += 1) {
      if ((step & 31) === 0) {
        if (!shouldContinue()) return { sequence, cancelled: true, hitLineLimit: false };
        if (step > 0) progress(step);
      }
      let bestScore = -Infinity;
      let bestPin = -1;
      let bestLine = null;
      for (let candidate = 0; candidate < pinCount; candidate += 1) {
        if (!canJoin(current, candidate, pinCount) || recent.includes(candidate)) continue;
        const line = chord(current, candidate);
        let score = 0;
        for (let index = 0; index < line.pixels.length; index += 1) {
          const pixel = line.pixels[index];
          const difference = bare[pixel] * line.share;
          const error = target[pixel] - (1 - bare[pixel]);
          score += weight[pixel] * (2 * error - difference) * difference;
        }
        if (score > bestScore) {
          bestScore = score;
          bestPin = candidate;
          bestLine = line;
        }
      }
      if (bestPin < 0 || !(bestScore > 0)) {
        hitLineLimit = false;
        break;
      }
      for (let index = 0; index < bestLine.pixels.length; index += 1) {
        const pixel = bestLine.pixels[index];
        bare[pixel] *= 1 - bestLine.share;
      }
      if (recentWindow > 0) {
        recent.push(current);
        if (recent.length > recentWindow) recent.shift();
      }
      current = bestPin;
      sequence.push(bestPin);
    }
    progress(sequence.length - 1);
    return { sequence, cancelled: false, hitLineLimit };
  }

  function sampleSequence(pinCount, lineCount = 900) {
    let jump = Math.max(Math.floor(pinCount * 0.37), Math.floor(pinCount / 12) + 1);
    while (ringDistance(0, jump % pinCount, pinCount) < Math.floor(pinCount / 12)) jump += 1;
    const sequence = [0];
    for (let step = 0; step < lineCount; step += 1) {
      sequence.push((sequence[sequence.length - 1] + jump) % pinCount);
    }
    return sequence;
  }

  return {
    GRID_SIZE,
    THREAD_MM,
    pinPoints,
    displayPin,
    threadLength,
    pinSpacing,
    sampleTarget,
    sampleSequence,
    solve,
  };
}));
