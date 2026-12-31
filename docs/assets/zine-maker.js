/* Zine maker: eight photos or lines of text in, one print-ready PDF out. Everything stays in the browser. */
(function (root) {
  "use strict";
  const PAPER = { a4: { mm: [297, 210], pt: [841.89, 595.276] }, letter: { mm: [279.4, 215.9], pt: [792, 612] } };
  const D = "Didot,'Bodoni Moda',serif", INK = "#15121A", RED = "#5A1830", MARGIN = 5;

  /* Where each page sits on the sheet (from ZineFold). The top row is turned over. */
  function slots(w, h) {
    return ZineFold.CELLS.map((c) => ({ page: ZineFold.PAGES[c], x: (+c[1] - 1) * w / 4, y: c[0] === "t" ? 0 : h / 2, w: w / 4, h: h / 2, turned: c[0] === "t" }));
  }
  /* Breaks text to a width. Words that are too long, and scripts without spaces, break between characters. */
  function lines(text, width, measure) {
    const out = [];
    for (const para of text.split("\n")) {
      let line = "";
      for (const word of para.split(/(\s+)/)) {
        if (measure(line + word) <= width) { line += word; continue; }
        if (line.trim()) { out.push(line.trim()); line = ""; }
        for (const ch of word.trim()) { if (line && measure(line + ch) > width) { out.push(line); line = ""; } line += ch; }
      }
      out.push(line.trim());
    }
    return out;
  }
  function fitText(g, text, w, h, big, small) {
    for (let s = big; ; s *= 0.92) {
      const size = Math.max(s, small); g.font = size + "px " + D;
      const l = lines(text, w, (t) => g.measureText(t).width);
      if (l.length * size * 1.2 <= h || size === small) return { l: l.slice(0, Math.max(1, Math.floor(h / (size * 1.2)))), size };
    }
  }
  /* Draws one upright page at the origin. `mm` is the number of pixels in a millimetre. */
  function drawPage(g, p, w, h, mm, cover) {
    g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
    const m = MARGIN * mm, iw = w - 2 * m, ih = h - 2 * m, text = p.text.trim(), band = p.img && text ? ih * 0.24 : 0;
    if (p.img) {
      const bh = ih - band, k = Math.max(iw / p.img.width, bh / p.img.height), sw = iw / k, sh = bh / k;
      g.drawImage(p.img, (p.img.width - sw) / 2, (p.img.height - sh) / 2, sw, sh, m, m, iw, bh);
    }
    if (!text) return;
    const gap = band ? 2 * mm : 0, top = m + (band ? ih - band + gap : 0), th = band ? band - gap : ih;
    const f = fitText(g, text, iw, th, (band ? 6.5 : cover ? 15 : 9) * mm, 2.6 * mm);
    g.fillStyle = cover ? RED : INK; g.textAlign = "center"; g.textBaseline = "middle";
    f.l.forEach((t, i) => g.fillText(t, w / 2, top + th / 2 + (i - (f.l.length - 1) / 2) * f.size * 1.2));
  }
  function drawSheet(g, pages, W, H, mm, guides) {
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
    for (const s of slots(W, H)) {
      g.save();
      if (s.turned) { g.translate(s.x + s.w, s.y + s.h); g.rotate(Math.PI); } else g.translate(s.x, s.y);
      drawPage(g, pages[s.page], s.w, s.h, mm, s.page === 0); g.restore();
    }
    if (!guides) return;
    const seg = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
    g.lineWidth = 0.25 * mm; g.strokeStyle = "#8d868f"; g.setLineDash([2 * mm, 1.6 * mm]);
    for (let i = 1; i < 4; i++) seg(W * i / 4, 0, W * i / 4, H);
    seg(0, H / 2, W / 4, H / 2); seg(W * 3 / 4, H / 2, W, H / 2);
    g.setLineDash([]); g.lineWidth = 0.4 * mm; g.strokeStyle = "#c8102e"; seg(W / 4, H / 2, W * 3 / 4, H / 2);
  }
  /* A one-page PDF around one JPEG. */
  function pdf(jpeg, iw, ih, pt) {
    const enc = new TextEncoder(), parts = [], at = []; let n = 0;
    const put = (x) => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); n += b.length; };
    const obj = (i, x) => { at[i] = n; put(i + " 0 obj\n" + x + "\nendobj\n"); };
    const draw = `q ${pt[0]} 0 0 ${pt[1]} 0 0 cm /I Do Q`;
    put("%PDF-1.4\n");
    obj(1, "<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</PrintScaling/None>>>>"); obj(2, "<</Type/Pages/Kids[3 0 R]/Count 1>>");
    obj(3, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pt[0]} ${pt[1]}]/Resources<</XObject<</I 5 0 R>>>>/Contents 4 0 R>>`);
    obj(4, `<</Length ${draw.length}>>\nstream\n${draw}\nendstream`);
    at[5] = n; put(`5 0 obj\n<</Type/XObject/Subtype/Image/Width ${iw}/Height ${ih}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.length}>>\nstream\n`); put(jpeg); put("\nendstream\nendobj\n");
    const x = n; put("xref\n0 6\n0000000000 65535 f \n" + at.slice(1).map((o) => String(o).padStart(10, "0") + " 00000 n \n").join(""));
    put(`trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF\n`);
    const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
  }
  root.ZineMaker = { PAPER, slots, lines, pdf };
  if (typeof document === "undefined") return;
  const box = document.querySelector("[data-maker]"); if (!box) return;

  const $ = (s) => box.querySelector(s), cells = [...box.querySelectorAll("[data-page]")], note = $("[data-note]"), save = $("[data-save]"), fold = $("[data-fold]");
  const pages = cells.map(() => ({ img: null, text: "" }));
  const paper = () => PAPER[$("input[name=paper]:checked").value];
  const filled = () => pages.some((p) => p.img || p.text.trim());
  function show(i) {
    const c = cells[i].querySelector("canvas"), g = c.getContext("2d"), [W, H] = paper().mm, w = 360, h = Math.round(w * (H / 2) / (W / 4));
    c.width = w; c.height = h; drawPage(g, pages[i], w, h, w / (W / 4), i === 0);
    const has = !!pages[i].img; cells[i].classList.toggle("has", has || !!pages[i].text.trim());
    cells[i].querySelector("[data-remove]").hidden = !has;
    save.disabled = fold.disabled = !filled();
  }
  const showAll = () => cells.forEach((_, i) => show(i));
  async function load(file) {
    const url = URL.createObjectURL(file);
    try {
      const im = new Image(); im.src = url; await im.decode();
      const k = Math.min(1, 1500 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
      const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); return c;
    } finally { URL.revokeObjectURL(url); }
  }
  /* One photo goes on the page you tapped. Several fill that page and the empty ones after it. */
  async function add(files, from) {
    let i = from, bad = 0, left = 0, first = true;
    for (const f of files) {
      if (!first) while (i < 8 && pages[i].img) i++;
      if (i > 7) { left++; continue; }
      try { pages[i].img = await load(f); show(i); i++; first = false; } catch (e) { bad++; }
    }
    note.textContent = [bad && (bad === 1 ? "One photo could not be opened. Try a JPEG or PNG." : bad + " photos could not be opened. Try JPEG or PNG."),
      left && (left === 1 ? "One photo did not fit. A zine has eight pages." : left + " photos did not fit. A zine has eight pages.")].filter(Boolean).join(" ");
  }
  cells.forEach((el, i) => {
    const input = el.querySelector("input[type=file]"), text = el.querySelector("textarea");
    input.onchange = async () => { const f = [...input.files]; input.value = ""; await add(f, i); };
    text.oninput = () => { pages[i].text = text.value; show(i); }; pages[i].text = text.value;
    el.querySelector("[data-remove]").onclick = () => { pages[i].img = null; show(i); input.focus(); };
  });
  box.querySelectorAll("input[name=paper]").forEach((r) => { r.onchange = showAll; });
  const sheet = (W, mm, guides) => { const [w, h] = paper().mm, c = document.createElement("canvas"); c.width = W; c.height = Math.round(W * h / w); drawSheet(c.getContext("2d"), pages, c.width, c.height, mm || W / w, guides); return c; };
  save.onclick = async () => {
    save.disabled = true; note.textContent = "Making the PDF…";
    try {
      const p = paper(), c = sheet(Math.round(p.mm[0] / 25.4 * 300), 0, $("[data-guides]").checked);
      const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.92)); if (!blob) throw new Error("no image");
      const file = new Blob([pdf(new Uint8Array(await blob.arrayBuffer()), c.width, c.height, p.pt)], { type: "application/pdf" });
      const a = document.createElement("a"), url = URL.createObjectURL(file); a.href = url; a.download = "my-zine.pdf"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
      note.textContent = "Your PDF is ready. Print it on one side, at 100%, then fold along with the steps below.";
    } catch (e) { note.textContent = "The PDF could not be made on this device. Try again with fewer photos."; }
    save.disabled = !filled();
  };
  fold.onclick = () => { if (window.ZineGuide && ZineGuide.wear) { ZineGuide.wear(sheet(2048)); document.querySelector("[data-zine]").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); ZineGuide.play(0); } };
  showAll(); if (document.fonts) document.fonts.load("40px " + D, "Aa").then(showAll);
})(typeof self !== "undefined" ? self : globalThis);
