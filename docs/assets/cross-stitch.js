(function runCrossStitchTool() {
  "use strict";

  const core = window.CrossStitchCore;
  const el = id => document.getElementById("xs-" + id);
  const fileInput = el("photo"), canvas = el("preview"), save = el("save");
  const cancel = el("cancel"), status = el("status"), progress = el("progress");
  const sliders = ["width", "colors", "cleanup"];
  const narrowList = window.matchMedia("(max-width: 600px)");
  let worker = null, timer, pattern = null, reading = false, selection = 0, stopped = false;
  let source = { name: el("source").textContent, image: example() };

  function pixels(c) {
    const { width, height } = c;
    return { width, height, rgba: c.getContext("2d").getImageData(0, 0, width, height).data };
  }

  function example() {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const ctx = c.getContext("2d");
    ctx.scale(8, 8);
    function draw(color, path) {
      ctx.fillStyle = color;
      ctx.fill(new Path2D(path));
    }
    const rust = "#B64A23", orange = "#EF8427", cream = "#FFF2D4", ink = "#342934";
    for (const side of [1, -1]) {
      ctx.save();
      if (side < 0) { ctx.translate(64, 0); ctx.scale(-1, 1); }
      draw("#346651", "M28 59 Q8 57 4 40 Q11 55 28 57 Z M10 51 Q3 50 2 44 Q8 44 10 51 M18 56 Q10 55 13 47 Q18 50 18 56 M24 58 Q19 54 22 51 Q25 54 24 58");
      draw("#69965F", "M7 46 Q1 43 4 36 Q9 39 7 46 M14 55 Q5 56 5 52 Q9 50 14 55 M21 58 Q16 62 11 58 Q15 55 21 58");
      draw(rust, "M10 32 Q6 18 9 5 Q19 7 26 19 Z");
      draw(ink, "M13 27 L12 10 Q20 15 22 21 Z");
      ctx.restore();
    }
    draw(orange, "M5 36 Q14 16 25 15 Q32 13 39 15 Q50 16 59 36 Q50 44 32 55 Q14 44 5 36");
    draw(rust, "M26 16 Q32 14 38 16 L32 33 Z");
    draw(cream, "M5 36 Q18 28 32 45 Q46 28 59 36 Q49 47 32 55 Q15 47 5 36");
    draw(ink, "M17 30 Q21 34 25 30 Q21 39 17 30 M39 30 Q43 34 47 30 Q43 39 39 30 M28 44 Q32 42 36 44 Q32 52 28 44");
    draw("#F1C357", "M32 3 L33 7 L37 8 L33 9 L32 13 L31 9 L27 8 L31 7 Z");
    return pixels(c);
  }

  function drawChart() {
    if (!pattern) return;
    const { width, height, cells, threads } = pattern;
    const show = el("symbols").getAttribute("aria-pressed") === "true";
    const side = Math.max(width, height);
    const step = Math.max(8, Math.ceil(1440 / side));
    canvas.width = canvas.height = side * step;
    canvas.setAttribute("aria-label", `Cross stitch chart, ${width} by ${height}, ${threads.length} colors`);
    const ctx = canvas.getContext("2d");
    ctx.translate((side - width) * step / 2, (side - height) * step / 2);
    ctx.font = `bold ${step * 0.72}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < cells.length; i++) {
      const index = cells[i];
      if (index < 0) continue;
      const x = (i % width) * step, y = Math.floor(i / width) * step;
      ctx.fillStyle = threads[index].code;
      ctx.fillRect(x, y, step, step);
      if (show) {
        ctx.fillStyle = threads[index].lab.l < 52 ? "#fff" : "#000";
        ctx.fillText(core.symbols[index], x + step / 2, y + step / 2);
      }
    }
    for (const bold of [false, true]) {
      ctx.beginPath();
      for (let i = 0; i <= side; i++) {
        if ((i % 10 === 0) !== bold) continue;
        if (i <= width) { ctx.moveTo(i * step, 0); ctx.lineTo(i * step, height * step); }
        if (i <= height) { ctx.moveTo(0, i * step); ctx.lineTo(width * step, i * step); }
      }
      if (bold) {
        ctx.strokeStyle = "rgba(255,255,255,.65)";
        ctx.lineWidth = step * 0.19;
        ctx.stroke();
      }
      ctx.lineWidth = step * (bold ? 0.1 : 0.035);
      ctx.strokeStyle = bold ? "rgba(0,0,0,.72)" : "rgba(0,0,0,.28)";
      ctx.stroke();
    }
  }

  function updateMaterials() {
    if (!pattern) return;
    const m = core.materials(pattern, Number(el("fabric").value));
    const unit = el("unit").value;
    el("finished").textContent = core.dimensions(m.widthMM, m.heightMM, unit);
    el("cloth").textContent = core.dimensions(m.clothWidthMM, m.clothHeightMM, unit);
    el("stitches").textContent = pattern.stitchCount.toLocaleString("en-US");
    el("skeins").textContent = m.totalSkeins;
    el("total").textContent = m.lines.length + (m.lines.length === 1 ? " color" : " colors");
    const rowClass = narrowList.matches ? "field wide" : "";
    el("threads").innerHTML = m.lines.map(({ thread, stitches, skeins }, i) =>
      `<li class="${rowClass}"><svg width="30" height="30" aria-hidden="true"><rect x="1" y="1" width="28" height="28" fill="${thread.code}" stroke="var(--line)"/></svg>` +
      `<strong>${thread.code}</strong><strong>${core.symbols[i]}</strong>` +
      `<span class="fine">${stitches.toLocaleString("en-US")} ${stitches === 1 ? "stitch" : "stitches"}<br>${skeins} ${skeins === 1 ? "skein" : "skeins"}</span></li>`
    ).join("");
  }

  function stop() {
    clearTimeout(timer);
    if (worker) worker.terminate();
    worker = null;
    cancel.hidden = true;
  }

  function retry(message) {
    stop();
    progress.value = 0;
    status.textContent = message;
    stopped = true;
    cancel.textContent = "Retry conversion";
    cancel.hidden = false;
  }

  function convert() {
    const settings = {
      width: Number(el("width").value),
      maxColors: Number(el("colors").value),
      cleanup: Number(el("cleanup").value),
    };
    const failed = () => retry("The pattern could not be calculated in this browser. Try reloading the page.");
    try {
      const job = new Worker("/assets/cross-stitch-worker.js");
      worker = job;
      job.onmessage = ({ data }) => {
        if (job !== worker) return;
        if (data.type !== "complete") return failed();
        stop();
        pattern = data.pattern;
        el("source").textContent = source.name;
        drawChart();
        updateMaterials();
        progress.value = 1;
        save.disabled = !pattern.stitchCount;
        const { width, height } = source.image;
        const rows = Math.round(pattern.width * height / width);
        if (!pattern.stitchCount) {
          status.textContent = "No stitches. Choose an image with less transparency.";
        } else if (rows !== pattern.height) {
          const change = rows < pattern.height ? "Increase" : "Reduce";
          status.textContent = `Height limited to ${pattern.height} rows. ${change} the width or crop the photo to keep its proportions.`;
        } else {
          status.textContent = `Pattern ready. ${pattern.width} × ${pattern.height} grid.`;
        }
      };
      job.onerror = () => { if (job === worker) failed(); };
      job.postMessage({ type: "start", image: source.image, settings });
    } catch {
      failed();
    }
  }

  function schedule() {
    stop();
    for (const name of sliders) el(name + "-value").textContent = el(name).value;
    if (reading) return;
    save.disabled = true;
    el("pdf-error").textContent = "";
    progress.removeAttribute("value");
    status.textContent = "Building the pattern…";
    stopped = false;
    cancel.textContent = "Stop conversion";
    cancel.hidden = false;
    timer = setTimeout(convert, 150);
  }

  async function choosePhoto() {
    const file = fileInput.files[0];
    if (!file) return;
    const token = ++selection;
    el("error").textContent = "";
    stop();
    reading = true;
    save.disabled = true;
    status.textContent = "Reading the photo…";
    progress.removeAttribute("value");
    try {
      if (/\.(heic|heif)$/i.test(file.name) || /image\/(heic|heif)/i.test(file.type)) {
        el("error").textContent = "HEIC is not supported here. Export the photo as JPEG or PNG, then choose it again.";
        return;
      }
      if (file.type ? !/^image\/(jpeg|png|webp)$/i.test(file.type) : !/\.(jpe?g|png|webp)$/i.test(file.name)) {
        el("error").textContent = "This image type is not supported. Choose a JPEG, PNG, or WebP file.";
        return;
      }
      const url = URL.createObjectURL(file);
      try {
        const image = new Image();
        image.src = url;
        await image.decode();
        if (token !== selection) return;
        const c = document.createElement("canvas");
        // Keep large camera files within mobile canvas and worker memory limits.
        const scale = Math.min(1, 4096 / Math.max(image.naturalWidth, image.naturalHeight));
        c.width = Math.max(1, Math.round(image.naturalWidth * scale));
        c.height = Math.max(1, Math.round(image.naturalHeight * scale));
        c.getContext("2d").drawImage(image, 0, 0, c.width, c.height);
        source = { name: file.name, image: pixels(c) };
      } finally {
        URL.revokeObjectURL(url);
      }
    } catch {
      if (token === selection) el("error").textContent = "This image could not be read. Choose a valid JPEG, PNG, or WebP file. HEIC is not supported.";
    } finally {
      if (token === selection) {
        if (el("error").textContent) fileInput.value = "";
        reading = false;
        schedule();
      }
    }
  }

  function download() {
    if (!pattern || save.disabled) return;
    el("pdf-error").textContent = "";
    try {
      const bytes = core.pdf(pattern, {
        count: Number(el("fabric").value),
        paper: el("paper").value,
        colored: el("print").value === "color",
      });
      const link = document.createElement("a");
      const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      link.href = url;
      link.download = "cross-stitch-pattern.pdf";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      el("pdf-error").textContent = "The PDF could not be made on this device. Try a smaller width.";
    }
  }

  narrowList.addEventListener("change", updateMaterials);
  fileInput.addEventListener("change", choosePhoto);
  for (const name of sliders) el(name).addEventListener("input", schedule);
  for (const name of ["fabric", "unit"]) el(name).addEventListener("change", updateMaterials);
  el("symbols").addEventListener("click", event => {
    const button = event.currentTarget;
    const show = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(show));
    button.textContent = show ? "Hide symbols" : "Show symbols";
    drawChart();
  });
  cancel.addEventListener("click", () => {
    if (stopped) schedule();
    else retry("Conversion stopped.");
  });
  save.addEventListener("click", download);
  schedule();
}());
