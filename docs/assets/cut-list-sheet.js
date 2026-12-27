(() => {
  const $ = id => document.getElementById(id);
  const KEY = "softgrove.cutlist";
  const FIELDS = ["name", "length", "width", "thickness", "qty", "grain", "notes"];
  const PAPER_ROWS = 14;
  const rows = $("cl-rows");
  const status = $("cl-status");
  const unit = () => document.querySelector("input[name=cl-unit]:checked").value;

  // Accepts 23.75, 23,75, 3/4, 23 3/4 and 23-3/4. Returns NaN for anything else.
  function size(text) {
    const s = text.trim().replace(/["″]$/, "").trim();
    const m = s.match(/^(?:(\d+)[\s-]+)?(\d+)\/(\d+)$/);
    if (m) return Number(m[3]) ? Number(m[1] || 0) + Number(m[2]) / Number(m[3]) : NaN;
    return /^(\d+([.,]\d*)?|[.,]\d+)$/.test(s) ? Number(s.replace(",", ".")) : NaN;
  }

  function addRow(part = {}) {
    const row = document.createElement("div");
    row.className = "cl-row";
    row.setAttribute("role", "group");
    row.innerHTML =
      '<label class="cl-name">Part<input data-f="name" autocomplete="off"></label>' +
      '<label>Length<input data-f="length" inputmode="text" autocomplete="off"></label>' +
      '<label>Width<input data-f="width" inputmode="text" autocomplete="off"></label>' +
      '<label>Thickness<input data-f="thickness" inputmode="text" autocomplete="off"></label>' +
      '<label>Qty<input data-f="qty" inputmode="numeric" autocomplete="off"></label>' +
      '<label>Grain<select data-f="grain"><option value="">Any</option><option value="Length">Along length</option><option value="Width">Along width</option></select></label>' +
      '<label class="cl-notes">Notes<input data-f="notes" autocomplete="off"></label>' +
      '<button type="button" class="cl-remove">Remove</button>';
    for (const f of FIELDS) row.querySelector(`[data-f=${f}]`).value = part[f] || (f === "qty" ? "1" : "");
    row.querySelector(".cl-remove").addEventListener("click", () => {
      const next = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      if (!rows.children.length) addRow();
      (next || rows.firstElementChild).querySelector("input").focus();
      changed();
    });
    rows.append(row);
    label();
    return row;
  }

  function label() {
    [...rows.children].forEach((row, i) => {
      row.setAttribute("aria-label", `Part ${i + 1}`);
      row.querySelector(".cl-remove").setAttribute("aria-label", `Remove part ${i + 1}`);
    });
  }

  const read = () => [...rows.children].map(row =>
    Object.fromEntries(FIELDS.map(f => [f, row.querySelector(`[data-f=${f}]`).value.trim()])));
  const filled = () => read().filter(p => p.name || p.length || p.width || p.thickness || p.notes);
  const count = p => /^\d+$/.test(p.qty) && Number(p.qty) > 0 ? Number(p.qty) : NaN;

  function changed() {
    label();
    status.textContent = "";
    try {
      localStorage.setItem(KEY, JSON.stringify({ project: $("cl-project").value, unit: unit(), parts: filled() }));
    } catch { /* storage is off: the page still works, the list just isn't kept */ }
  }

  function fillPaper() {
    const parts = filled();
    const pieces = parts.reduce((n, p) => n + (count(p) || 0), 0);
    $("cl-title").textContent = $("cl-project").value.trim() || "Cut list";
    $("cl-meta").textContent = `Sizes in ${unit() === "mm" ? "mm" : "inches"}` + (pieces ? ` · ${pieces} pieces` : "");
    const body = $("cl-paper").querySelector("tbody");
    body.replaceChildren();
    for (let i = 0; i < Math.max(PAPER_ROWS, parts.length); i++) {
      const tr = body.insertRow();
      for (const f of FIELDS) tr.insertCell().textContent = parts[i] ? parts[i][f] : "";
      tr.insertCell().textContent = "☐";
    }
  }

  // Marks the fields that stop a layout and returns the parts when there are none.
  function partsForLayout() {
    const out = [];
    let bad = null;
    for (const row of rows.children) {
      const get = f => row.querySelector(`[data-f=${f}]`);
      const used = ["name", "length", "width", "thickness", "notes"].some(f => get(f).value.trim());
      for (const f of ["length", "width", "qty"]) {
        const v = f === "qty" ? count({ qty: get(f).value.trim() }) : size(get(f).value);
        const wrong = used && !(v > 0);
        get(f).setAttribute("aria-invalid", String(wrong));
        if (wrong && !bad) bad = get(f);
      }
      if (used) out.push({ name: get("name").value.trim(), length: size(get("length").value), width: size(get("width").value), qty: count({ qty: get("qty").value.trim() }) });
    }
    if (bad || !out.length) {
      status.textContent = out.length ? "Add a length, width and quantity for the marked parts." : "Add at least one part first.";
      (bad || rows.querySelector("input")).focus();
      return null;
    }
    return out;
  }

  $("cl-add").addEventListener("click", () => addRow().querySelector("input").focus());
  $("cl-tool").addEventListener("input", changed);
  window.addEventListener("beforeprint", fillPaper);
  $("cl-print").addEventListener("click", () => { fillPaper(); window.print(); });
  $("cl-layout").addEventListener("click", () => {
    const parts = partsForLayout();
    if (!parts) return;
    try {
      sessionStorage.setItem("softgrove.layout", JSON.stringify({ unit: unit(), parts }));
    } catch {
      status.textContent = "This browser blocks storage, so the list can’t be passed on. Enter the parts in the optimizer instead.";
      return;
    }
    location.href = "/tools/cut-list-optimizer/";
  });
  $("cl-csv").addEventListener("click", () => {
    const parts = filled();
    if (!parts.length) { status.textContent = "Add at least one part first."; return; }
    const cell = v => `"${(/^[=+\-@]/.test(v) ? "'" + v : v).replace(/"/g, '""')}"`;
    const head = ["Part", `Length (${unit()})`, `Width (${unit()})`, `Thickness (${unit()})`, "Qty", "Grain", "Notes"];
    const text = [head, ...parts.map(p => FIELDS.map(f => p[f]))].map(r => r.map(cell).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + text], { type: "text/csv" }));
    a.download = "cut-list.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $("cl-clear").addEventListener("click", () => {
    if (filled().length && !confirm("Clear the whole list?")) return;
    $("cl-project").value = "";
    rows.replaceChildren();
    for (let i = 0; i < 3; i++) addRow();
    changed();
    $("cl-project").focus();
  });

  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* unreadable: start empty */ }
  if (saved && Array.isArray(saved.parts)) {
    $("cl-project").value = saved.project || "";
    if (saved.unit === "mm") document.querySelector("input[name=cl-unit][value=mm]").checked = true;
    saved.parts.forEach(addRow);
  }
  while (rows.children.length < 3) addRow();
  $("cl-tool").hidden = false;
})();
