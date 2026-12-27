// Run after python3 build.py with Playwright on NODE_PATH and Chrome installed.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { chromium } = require("playwright");

const docs = join(__dirname, "../docs");
const url = "https://local.test/templates/woodworking-cut-list/";
const SHOTS = process.env.SHOTS;

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [375, 1280]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      page.on("dialog", d => d.accept());
      await page.route("**/*", route => {
        const { origin, pathname } = new URL(route.request().url());
        if (origin !== "https://local.test") return route.abort();
        return route.fulfill({ path: join(docs, pathname, pathname.endsWith("/") ? "index.html" : "") });
      });
      await page.goto(url);
      const field = (row, f) => page.locator(".cl-row").nth(row).locator(`[data-f=${f}]`);
      const click = name => page.getByRole("button", { name, exact: true }).click({ timeout: 2000 });
      const fill = async (row, part) => { for (const [f, v] of Object.entries(part)) await field(row, f).fill(v); };
      const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.equal(await page.locator(".cl-row").count(), 3);
      assert.ok(await overflow() <= 0);

      // An empty list goes nowhere; a part without a size is marked.
      await click("Lay out on sheets");
      assert.equal(await page.locator("#cl-status").innerText(), "Add at least one part first.");
      await fill(0, { name: "<b>Side</b>", length: "abc", width: "11 1/4", thickness: "3/4", qty: "2", notes: '=1+"2"' });
      await click("Lay out on sheets");
      assert.equal(page.url(), url);
      assert.equal(await field(0, "length").getAttribute("aria-invalid"), "true");
      assert.equal(await field(0, "width").getAttribute("aria-invalid"), "false");
      await fill(0, { length: "23-3/4" });
      await field(0, "grain").selectOption("Length");
      await fill(1, { name: "Shelf", length: "30", width: "11,5", qty: "3" });
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/cutlist-${width}.png`, fullPage: true });

      // CSV
      const [download] = await Promise.all([page.waitForEvent("download"), click("Download CSV")]);
      const csv = readFileSync(await download.path(), "utf8").replace("\ufeff", "").split("\r\n");
      assert.equal(csv.length, 3);
      assert.equal(csv[1], '"<b>Side</b>","23-3/4","11 1/4","3/4","2","Length","\'=1+""2"""');

      // Kept over a reload
      await page.reload();
      assert.equal(await field(0, "length").inputValue(), "23-3/4");
      assert.equal(await page.locator(".cl-row").count(), 3);

      // Paper: only the list, long lists included
      await page.evaluate(() => { window.print = () => { window.printed = true; }; });
      await click("Print or save as PDF");
      assert.equal(await page.evaluate(() => window.printed), true);
      await page.emulateMedia({ media: "print" });
      assert.ok(await page.locator("#cl-paper").isVisible());
      assert.equal(await page.locator("#cl-paper tbody tr").count(), 14);
      assert.equal(await page.locator("#cl-paper tbody td").first().innerText(), "<b>Side</b>");
      assert.match(await page.locator("#cl-meta").innerText(), /inches · 5 pieces/);
      assert.equal(await page.locator("button:visible, a:visible, input:visible, details:visible").count(), 0);
      if (SHOTS && width === 1280) await page.pdf({ path: `${SHOTS}/cutlist.pdf`, format: "Letter" });
      await page.emulateMedia({ media: "screen" });

      // Optimizer receives the list once
      await click("Lay out on sheets");
      await page.waitForURL("**/tools/cut-list-optimizer/");
      const got = () => page.locator(".part-row").evaluateAll(rs => rs.map(r => [".c-name", ".c-l", ".c-w", ".c-qty"].map(s => r.querySelector(s).value)));
      assert.deepEqual(await got(), [["<b>Side</b>", "23.75", "11.25", "2"], ["Shelf", "30", "11.5", "3"]]);
      assert.equal(await page.locator("#parts-placed").innerText(), "5");
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/optimizer-${width}.png` });
      await page.reload();
      assert.equal((await got()).length, 3);

      // Millimetres
      await page.goto(url);
      await page.getByLabel("mm", { exact: true }).check();
      await fill(0, { length: "600", width: "300" });
      await fill(1, { length: "760", width: "290" });
      await click("Lay out on sheets");
      await page.waitForURL("**/tools/cut-list-optimizer/");
      assert.equal(await page.locator("#sheet-l").inputValue(), "2440");
      assert.equal(await page.locator("input[name=unit]:checked").inputValue(), "mm");
      assert.equal(await page.locator("#sheets-used").innerText(), "1");

      // Remove and clear
      await page.goto(url);
      await page.getByRole("button", { name: "Remove part 1", exact: true }).click();
      assert.equal(await field(0, "name").inputValue(), "Shelf");
      await click("Clear list");
      assert.equal(await field(0, "name").inputValue(), "");
      await page.reload();
      assert.equal(await field(0, "name").inputValue(), "");
      assert.deepEqual(errors, []);
      await context.close();
    }
    console.log("cut list: ok");
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
