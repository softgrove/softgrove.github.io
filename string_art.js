(function runStringArtTool() {
  "use strict";

  const core = window.StringArtCore;
  const gridSize = core.GRID_SIZE;
  // Localized pages set window.StringArtText before this file runs.
  const text = Object.assign({
    locale: "en-US",
    pin1: "PIN 1",
    preparing: "Preparing the line paths…",
    building: "Building the pattern: {c} of up to {t} lines",
    done: "Pattern ready: {n} steps.",
    hitLimit: "This uses every line you allowed.",
    early: "The solver stopped when another line no longer improved the match.",
    calcError: "The pattern could not be calculated.",
    stopped: "Conversion stopped.",
    workerError: "The pattern could not be calculated in this browser. Try reloading the page.",
    heic: "HEIC is not supported here. Export the photo as JPEG or PNG, then choose it again.",
    badType: "This image type is not supported. Choose a JPEG, PNG, or WebP file.",
    crop: "{f} — centered square crop",
    unreadable: "This image could not be read. Choose a valid JPEG, PNG, or WebP file. HEIC is not supported.",
    stoppedKeep: "Conversion stopped. The current preview is still available.",
  }, window.StringArtText);
  const fill = (template, values) => template.replace(/\{(\w)\}/g, (match, key) => values[key]);
  const elements = {
    file: document.querySelector("#sa-photo"),
    pins: document.querySelector("#sa-pins"),
    pinsValue: document.querySelector("#sa-pins-value"),
    lines: document.querySelector("#sa-lines"),
    linesValue: document.querySelector("#sa-lines-value"),
    size: document.querySelector("#sa-size"),
    sizeValue: document.querySelector("#sa-size-value"),
    unit: document.querySelector("#sa-unit"),
    palette: document.querySelector("#sa-palette"),
    cancel: document.querySelector("#sa-cancel"),
    status: document.querySelector("#sa-status"),
    progress: document.querySelector("#sa-progress"),
    error: document.querySelector("#sa-error"),
    canvas: document.querySelector("#sa-preview"),
    sourceName: document.querySelector("#sa-source-name"),
    steps: document.querySelector("#sa-steps"),
    shownSteps: document.querySelector("#sa-shown-steps"),
    totalSteps: document.querySelector("#sa-total-steps"),
    materialPins: document.querySelector("#sa-material-pins"),
    spacing: document.querySelector("#sa-spacing"),
    thread: document.querySelector("#sa-thread"),
    threadAllowance: document.querySelector("#sa-thread-allowance"),
  };
  const sourceCanvas = document.createElement("canvas");
  sourceCanvas.width = gridSize;
  sourceCanvas.height = gridSize;
  let sourcePixels = core.sampleTarget(gridSize);
  let worker = null;
  let scheduled = 0;
  let currentSequence = core.sampleSequence(Number(elements.pins.value), 900);

  function settings() {
    const unit = elements.unit.value;
    const sizeValue = Number(elements.size.value);
    return {
      pinCount: Number(elements.pins.value),
      lineCount: Number(elements.lines.value),
      diameterMM: sizeValue * (unit === "cm" ? 10 : 25.4),
      palette: elements.palette.value,
      unit,
      sizeValue,
    };
  }

  function updateLabels() {
    elements.pinsValue.textContent = Number(elements.pins.value).toLocaleString(text.locale);
    elements.linesValue.textContent = Number(elements.lines.value).toLocaleString(text.locale);
    elements.sizeValue.textContent = `${Number(elements.size.value).toLocaleString(text.locale)} ${elements.unit.value}`;
  }

  function formatLength(mm, unit, digits = 1) {
    const value = unit === "cm" ? mm / 10 : mm / 25.4;
    return `${value.toLocaleString(text.locale, { maximumFractionDigits: digits })} ${unit}`;
  }

  function formatThread(mm, unit) {
    const value = unit === "cm" ? mm / 1000 : mm / 304.8;
    return `${value.toLocaleString(text.locale, { maximumFractionDigits: 0 })} ${unit === "cm" ? "m" : "ft"}`;
  }

  function render(sequence) {
    const canvas = elements.canvas;
    const context = canvas.getContext("2d");
    const { pinCount, palette, diameterMM } = settings();
    const points = core.pinPoints(pinCount);
    const side = canvas.width;
    const pad = 24;
    const scale = side - pad * 2;
    const board = palette === "blackOnWhite" ? "#f4f1ea" : "#141414";
    const thread = palette === "blackOnWhite" ? "#141414" : "#f7f7f7";
    const edge = palette === "blackOnWhite" ? "#aaa49a" : "#777";
    context.fillStyle = board;
    context.fillRect(0, 0, side, side);
    context.save();
    context.translate(pad, pad);
    context.strokeStyle = edge;
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(scale / 2, scale / 2, scale / 2, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = thread;
    // Real thread thickness: overlapping passes build up tone as they do on the board.
    context.lineWidth = core.THREAD_MM / diameterMM * scale;
    for (let step = 1; step < sequence.length; step += 1) {
      const from = points[sequence[step - 1]];
      const to = points[sequence[step]];
      context.beginPath();
      context.moveTo(from.x * scale, from.y * scale);
      context.lineTo(to.x * scale, to.y * scale);
      context.stroke();
    }
    context.fillStyle = "#c34727";
    context.beginPath();
    context.arc(points[0].x * scale, points[0].y * scale, 5, 0, Math.PI * 2);
    context.fill();
    context.restore();
    context.fillStyle = palette === "blackOnWhite" ? "#2c282c" : "#f7f7f7";
    context.font = "600 16px -apple-system, BlinkMacSystemFont, sans-serif";
    context.textAlign = "center";
    context.fillText(text.pin1, side / 2, 18);
  }

  function updateResults(sequence) {
    const config = settings();
    const visible = Math.min(50, Math.max(0, sequence.length - 1));
    const rows = [];
    for (let step = 1; step <= visible; step += 1) {
      rows.push(`<li><span>${step}</span><strong>${core.displayPin(sequence[step - 1])}</strong><span aria-hidden="true">→</span><strong>${core.displayPin(sequence[step])}</strong></li>`);
    }
    elements.steps.innerHTML = rows.join("");
    elements.shownSteps.textContent = visible.toLocaleString(text.locale);
    elements.totalSteps.textContent = Math.max(0, sequence.length - 1).toLocaleString(text.locale);
    elements.materialPins.textContent = config.pinCount.toLocaleString(text.locale);
    elements.spacing.textContent = formatLength(core.pinSpacing(config.pinCount, config.diameterMM), config.unit, 2);
    const lengthMM = core.threadLength(sequence, config.pinCount, config.diameterMM);
    elements.thread.textContent = formatThread(lengthMM, config.unit);
    elements.threadAllowance.textContent = formatThread(lengthMM * 1.2, config.unit);
  }

  function stopWorker(message) {
    if (worker) worker.terminate();
    worker = null;
    elements.cancel.disabled = true;
    if (message) elements.status.textContent = message;
  }

  function convert() {
    stopWorker();
    const config = settings();
    elements.error.textContent = "";
    elements.status.textContent = text.preparing;
    elements.progress.value = 0;
    elements.progress.max = config.lineCount;
    elements.cancel.disabled = false;
    worker = new Worker("/assets/string-art-worker.js");
    worker.onmessage = (event) => {
      const message = event.data;
      if (message.type === "progress") {
        elements.progress.value = message.completed;
        elements.status.textContent = fill(text.building, { c: message.completed.toLocaleString(text.locale), t: message.total.toLocaleString(text.locale) });
      } else if (message.type === "complete") {
        currentSequence = message.sequence;
        render(currentSequence);
        updateResults(currentSequence);
        elements.progress.value = config.lineCount;
        const steps = Math.max(0, currentSequence.length - 1);
        elements.status.textContent = `${fill(text.done, { n: steps.toLocaleString(text.locale) })} ${message.hitLineLimit ? text.hitLimit : text.early}`;
        stopWorker();
      } else if (message.type === "error") {
        elements.error.textContent = window.StringArtText ? text.calcError : `${text.calcError} ${message.message}`;
        stopWorker(text.stopped);
      }
    };
    worker.onerror = () => {
      elements.error.textContent = text.workerError;
      stopWorker(text.stopped);
    };
    const copy = sourcePixels.slice();
    worker.postMessage({
      type: "start",
      pixels: copy.buffer,
      size: gridSize,
      pinCount: config.pinCount,
      lineCount: config.lineCount,
      diameterMM: config.diameterMM,
      palette: config.palette,
    }, [copy.buffer]);
  }

  function scheduleConvert() {
    window.clearTimeout(scheduled);
    scheduled = window.setTimeout(convert, 180);
  }

  function pixelsFromImage(image) {
    const context = sourceCanvas.getContext("2d", { willReadFrequently: true });
    const width = image.width || image.naturalWidth;
    const height = image.height || image.naturalHeight;
    const crop = Math.min(width, height);
    const sourceX = (width - crop) / 2;
    const sourceY = (height - crop) / 2;
    context.clearRect(0, 0, gridSize, gridSize);
    context.drawImage(image, sourceX, sourceY, crop, crop, 0, 0, gridSize, gridSize);
    const rgba = context.getImageData(0, 0, gridSize, gridSize).data;
    const gray = new Uint8Array(gridSize * gridSize);
    for (let index = 0; index < gray.length; index += 1) {
      const offset = index * 4;
      gray[index] = Math.round(0.2126 * rgba[offset] + 0.7152 * rgba[offset + 1] + 0.0722 * rgba[offset + 2]);
    }
    return gray;
  }

  function loadWithImageElement(file) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      const url = URL.createObjectURL(file);
      image.onload = () => {
        URL.revokeObjectURL(url);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("unreadable"));
      };
      image.src = url;
    });
  }

  async function choosePhoto() {
    const file = elements.file.files && elements.file.files[0];
    if (!file) return;
    elements.error.textContent = "";
    if (/\.(heic|heif)$/i.test(file.name) || /image\/(heic|heif)/i.test(file.type)) {
      elements.error.textContent = text.heic;
      elements.file.value = "";
      return;
    }
    if (file.type && !/^image\/(jpeg|png|webp)$/i.test(file.type)) {
      elements.error.textContent = text.badType;
      elements.file.value = "";
      return;
    }
    try {
      let image;
      if ("createImageBitmap" in window) {
        try {
          image = await createImageBitmap(file, { imageOrientation: "from-image" });
        } catch (error) {
          image = await loadWithImageElement(file);
        }
      } else {
        image = await loadWithImageElement(file);
      }
      sourcePixels = pixelsFromImage(image);
      if (typeof image.close === "function") image.close();
      elements.sourceName.textContent = fill(text.crop, { f: file.name });
      scheduleConvert();
    } catch (error) {
      elements.error.textContent = text.unreadable;
      elements.file.value = "";
    }
  }

  function switchUnit() {
    const oldUnit = elements.unit.dataset.previous || "cm";
    const newUnit = elements.unit.value;
    if (oldUnit === newUnit) return;
    const oldMM = Number(elements.size.value) * (oldUnit === "cm" ? 10 : 25.4);
    if (newUnit === "inch") {
      elements.size.min = "8";
      elements.size.max = "48";
      elements.size.step = "0.5";
      elements.size.value = String(Math.max(8, Math.min(48, Math.round(oldMM / 12.7) / 2)));
    } else {
      elements.size.min = "20";
      elements.size.max = "120";
      elements.size.step = "1";
      elements.size.value = String(Math.max(20, Math.min(120, Math.round(oldMM / 10))));
    }
    elements.unit.dataset.previous = newUnit;
    updateLabels();
    scheduleConvert();
  }

  elements.file.addEventListener("change", choosePhoto);
  elements.cancel.addEventListener("click", () => stopWorker(text.stoppedKeep));
  elements.unit.addEventListener("change", switchUnit);
  [elements.pins, elements.lines, elements.size, elements.palette].forEach((control) => {
    control.addEventListener("input", () => {
      updateLabels();
      scheduleConvert();
    });
  });
  elements.unit.dataset.previous = elements.unit.value;
  updateLabels();
  render(currentSequence);
  updateResults(currentSequence);
  window.setTimeout(convert, 0);
}());
