/* Eight-page zine guide: paints the sample zine, mounts the 3D sheet, and runs the fold controls. */
(function () {
  "use strict";
  const H = 1.414, D = "Didot,'Bodoni Moda',serif", INK = "#15121A", RED = "#5A1830", PINK = "#F2C9C0";
  const MOON = ["", "new", "crescent", "quarter", "gibbous", "full", "waning"], LIT = [0, 0, 0.2, 0.5, 0.8, 1, -0.35];

  function moon(g, x, y, r, lit, fill) {
    g.fillStyle = INK; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    if (!lit) return;
    const f = Math.abs(lit), s = lit > 0 ? 1 : -1, k = r * (1 - 2 * f), i = r - 2;
    g.save(); g.translate(x, y); g.scale(s, 1); g.fillStyle = fill; g.beginPath(); g.arc(0, 0, i, -Math.PI / 2, Math.PI / 2);
    g.ellipse(0, 0, Math.abs(k), i, 0, Math.PI / 2, -Math.PI / 2, k > 0); g.fill(); g.restore();
  }
  function art() {
    const c = document.createElement("canvas"); c.width = 2048; c.height = Math.round(1024 * H);
    const g = c.getContext("2d"), w = 512, h = c.height / 2, x = w / 2, y = h * 0.42, r = w * 0.31;
    for (const cell of ZineFold.CELLS) {
      const p = ZineFold.PAGES[cell], left = (+cell[1] - 1) * w, cover = p === 0 || p === 7; g.save();
      if (cell[0] === "t") { g.translate(left + w, h); g.rotate(Math.PI); } else g.translate(left, h);
      g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.textAlign = "center";
      g.fillStyle = cover ? RED : p % 2 ? PINK : "#fff"; g.fillRect(0, 0, w, h);
      if (p === 0) {
        g.fillStyle = PINK; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        g.fillStyle = RED; g.beginPath(); g.arc(x + w * 0.13, y - w * 0.05, r * 0.92, 0, 7); g.fill();
        g.fillStyle = PINK; g.font = "104px " + D; g.fillText("Moons", x, h * 0.86);
      } else if (p === 7) {
        g.fillStyle = PINK; g.font = "italic 40px " + D; g.fillText("back cover", x, h * 0.92);
      } else {
        moon(g, x, y, r, LIT[p], p % 2 ? "#fff" : PINK);
        g.fillStyle = RED; g.font = "italic 42px " + D; g.fillText(MOON[p], x, h * 0.82);
        g.fillStyle = INK; g.font = "600 34px 'Avenir Next','Nunito Sans',sans-serif"; g.fillText(p, x, h * 0.94);
      }
      g.restore();
    }
    return c;
  }
  const LOOK = { H, back: "#fdf8f6", cut: "#c8102e", shadow: RED, shadowAlpha: 0.26 };
  const api = window.ZineGuide = { art, LOOK };
  const box = document.querySelector("[data-zine]"); if (!box) return;

  const $ = (s) => box.querySelector(s), canvas = $("canvas"), range = $("input[type=range]"), next = $("[data-next]"), back = $("[data-back]");
  const steps = JSON.parse($("[data-steps]").textContent), LAST = steps.length - 1;
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), small = matchMedia("(max-width:760px)");
  let view, step = LAST, t = 0.32, folding = false, run = 0, own = null;

  function draw() {
    if (view) { view.opt.zoom = folding ? 1 : small.matches ? 0.86 : 0.82; view.draw(step, t); }
    range.value = step + t; range.style.setProperty("--p", (step + t) / steps.length * 100 + "%");
  }
  function say() {
    box.classList.toggle("folding", folding);
    $("[data-intro]").hidden = folding; $("[data-now]").hidden = !folding;
    $("[data-count]").textContent = "Step " + (step + 1) + " of " + steps.length;
    $("[data-say]").textContent = steps[step];
    next.textContent = !folding ? "Start folding" : step === LAST ? "Start again" : "Next fold";
    back.disabled = folding && step === 0;
    range.setAttribute("aria-valuetext", "Step " + (step + 1) + " of " + steps.length + ". " + steps[step]);
  }
  function play(n) {
    const id = ++run; step = Math.min(LAST, Math.max(0, n)); folding = true; view && (view.yaw = view.pitch = 0); say();
    if (calm.matches || !view) { t = step ? 1 : 0; draw(); return; }
    const ms = step === LAST ? 3600 : 500 + 800 * (ZineFold.STEPS[step].frames.length - 1), from = performance.now();
    (function tick(now) { if (id !== run) return; t = Math.min(1, Math.max(0, (now - from) / ms)); if (step === 0) t = 0; draw(); if (t < 1 && step) requestAnimationFrame(tick); })(from);
  }
  function size() {
    if (!view) return; const r = canvas.getBoundingClientRect(), d = Math.min(2, Math.max(1, devicePixelRatio || 1));
    const w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (w && h && (w !== canvas.width || h !== canvas.height)) { canvas.width = w; canvas.height = h; } draw();
  }
  next.onclick = () => play(!folding || step === LAST ? 0 : step + 1);
  back.onclick = () => play(folding ? step - 1 : LAST - 1);
  range.oninput = () => { run++; const x = Math.min(steps.length - 0.001, +range.value), s = Math.floor(x), was = folding; t = x - s; if (s !== step || !was) { step = s; folding = true; say(); } draw(); };
  range.onkeydown = (e) => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (d) { e.preventDefault(); play(folding ? step + d : d > 0 ? 0 : LAST - 1); }
  };
  document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => { play(+b.dataset.go); box.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" }); }));
  let grab = null;
  canvas.onpointerdown = (e) => { grab = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = (e) => { if (!grab || !view) return; view.yaw -= (e.clientX - grab[0]) * 0.008; if (e.pointerType !== "touch") view.pitch += (e.clientY - grab[1]) * 0.006; grab = [e.clientX, e.clientY]; draw(); };
  canvas.onpointerup = canvas.onpointercancel = () => { grab = null; };

  function mount() {
    try { view = new ZineView(canvas, Object.assign({ art: own || art(), keep: false }, LOOK)); box.classList.add("ready"); }
    catch (e) { view = null; box.classList.add("flat"); }
    if (view) view.yaw = 0.1;
    say(); size();
  }
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", () => { const y = view && view.yaw; mount(); if (view) view.yaw = y; draw(); });
  mount();
  addEventListener("resize", size); if (window.ResizeObserver) new ResizeObserver(size).observe(canvas);
  if (document.fonts) Promise.all(["104px " + D, "italic 42px " + D, "600 34px 'Nunito Sans'"].map((f) => document.fonts.load(f, "Moons 123"))).then(() => { if (view) { view.setArt(own || art()); draw(); } });
  api.wear = (c) => { own = c; if (view) { view.setArt(c); draw(); } };
  api.play = play; api.set = (s, k) => { run++; step = s; t = k; folding = true; say(); draw(); };
})();
