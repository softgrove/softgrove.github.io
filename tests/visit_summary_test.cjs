// Run after python3 build.py with Playwright on NODE_PATH and Chrome installed.
// Expected fields, actions and campaign come from the visit summary brief, section 3.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { chromium } = require("playwright");

const docs = join(__dirname, "../docs");
const path = "/templates/dermatologist-visit-summary-sheet/";
const url = "https://local.test" + path;

async function test(browser) {
  const page = await browser.newPage();
  const requests = [];
  await page.route("**/*", route => {
    const { origin, pathname } = new URL(route.request().url());
    requests.push(route.request().url());
    if (origin !== "https://local.test") return route.abort();
    return route.fulfill({ path: join(docs, pathname, pathname.endsWith("/") ? "index.html" : "") });
  });
  await page.goto(url);
  const inputs = page.locator("textarea");
  const notes = page.locator("#visit-summary dd");
  const values = ["Since June", "Itch <b>at night</b> & redness\nDay 2", "Cream", "What changed?"];
  const click = name => page.getByRole("button", { name, exact: true }).click({ timeout: 2000 });
  const blank = ["", "", "", ""];
  const entries = () => inputs.evaluateAll(fields => fields.map(f => f.value));
  assert.equal(await inputs.count(), 4);
  assert.deepEqual(await page.locator("label").allTextContents(),
    ["Time period", "Symptoms and changes", "What I’m using", "Questions for my dermatologist"]);
  assert.equal(await page.locator("form, [required]").count(), 0);
  assert.equal(await page.locator("a[download]").getAttribute("href"), path + "dermatologist-visit-summary-sheet.pdf");
  assert.equal(await page.locator(".badge-store").getAttribute("href"),
    "https://apps.apple.com/app/id6782466803?pt=129050699&ct=sk1825_visit_summary&mt=8");
  await page.evaluate(() => { window.print = () => { window.printCalled = true; }; });
  requests.length = 0;
  await click("Preview summary");
  assert.deepEqual(await notes.allTextContents(), blank);
  await click("Print or save as PDF");
  assert.equal(await page.evaluate(() => window.printCalled), true);
  await click("Edit entries");
  for (let i = 0; i < values.length; i++) await inputs.nth(i).fill(values[i]);
  await click("Preview summary");
  assert.ok(await notes.first().isVisible());
  assert.deepEqual(await notes.allTextContents(), values);
  assert.equal(await notes.locator("*").count(), 0);
  await click("Edit entries");
  assert.deepEqual(await entries(), values);
  await inputs.first().fill("Updated");
  await page.emulateMedia({ media: "print" });
  assert.equal(await notes.first().innerText(), "Updated");
  assert.ok(await notes.first().isVisible());
  assert.equal(await page.locator("textarea:visible, button:visible, a:visible, .app-cta:visible, details:visible").count(), 0);
  await page.emulateMedia({ media: "screen" });
  await click("Preview summary");
  await click("Clear entries");
  assert.deepEqual(await entries(), blank);
  assert.deepEqual(await notes.allTextContents(), blank);
  assert.ok(await inputs.first().isVisible());
  assert.deepEqual(requests, []);
  assert.equal(page.url(), url);
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie]), [0, 0, ""]);
  await inputs.first().fill("Temporary");
  await page.reload();
  assert.deepEqual(await entries(), blank);
  for (const source of ["apps/skinote", "templates/eczema-itch-diary",
    "templates/eczema-food-trigger-diary", "templates/eczema-tracker-printable"]) {
    const html = readFileSync(join(docs, source, "index.html"), "utf8");
    const links = html.match(/<a [^>]*href="\/templates\/dermatologist-visit-summary-sheet\/"[^>]*>.*?<\/a>/g);
    assert.equal(links?.length, 1, source);
    assert.match(links[0], /Fill in and print/);
  }
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    await test(browser);
    console.log("Visit summary browser checks passed");
  } finally {
    await browser.close();
  }
})();
