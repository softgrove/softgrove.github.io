// Run after python3 build.py with the same Chrome and Playwright as visit_summary_test.cjs.
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { chromium } = require("playwright");

async function test(browser, path) {
  const page = await browser.newPage();
  const requests = [];
  const origin = "https://local.test";
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    requests.push(url.href);
    if (url.origin !== origin) return route.abort();
    return route.fulfill({ path: join(__dirname, "../docs", url.pathname,
      url.pathname.endsWith("/") ? "index.html" : "") });
  });
  await page.goto(origin + path, { waitUntil: "networkidle" });
  assert.ok(requests.every(url => url.startsWith(origin + "/")));
  requests.length = 0;
  const fields = page.locator("textarea, select");
  const notes = page.locator(".note");
  const empty = Array(43).fill("");
  const values = () => fields.evaluateAll(fs => fs.map(f => f.value));
  assert.equal(await page.locator("form, [required]").count(), 0);
  assert.equal(await page.locator("tbody tr").count(), 7);
  assert.equal(await page.locator("th").count(), 6);
  assert.deepEqual(await values(), empty);
  assert.deepEqual(await notes.allTextContents(), empty);
  await page.evaluate(() => {
    window.printCount = 0;
    window.print = () => window.printCount++;
  });
  await page.locator(".tp-hero .print").click();
  assert.equal(await page.evaluate(() => window.printCount), 1);
  const options = ["", ...Array.from({ length: 11 }, (_, i) => String(i))];
  for (let day = 0; day < 7; day++) {
    const row = page.locator("tbody tr").nth(day);
    assert.equal(await row.locator("label").count(), 6);
    assert.deepEqual(await row.locator("option").evaluateAll(os => os.map(o => o.value)), options);
  }
  await page.locator("select").first().selectOption("0");
  await page.locator("select").last().selectOption("10");
  await fields.first().fill("31.12.2026");
  await fields.nth(6).fill("1月1日");
  await fields.nth(5).fill("Hände <b> & かゆみ\n2日目");
  await fields.last().fill("Notizen\n受診メモ");
  const filled = await values();
  assert.deepEqual(await notes.allTextContents(), filled);
  assert.equal(await notes.locator("*").count(), 0);
  for (const [width, height] of [[320, 640], [375, 812], [667, 375], [844, 390], [900, 720], [1280, 900]]) {
    await page.setViewportSize({ width, height });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    assert.ok(await fields.evaluateAll(fs => fs.every(f =>
      parseFloat(getComputedStyle(f).fontSize) >= 16 && f.offsetHeight >= 44)));
  }
  await page.locator(".dl .print").click();
  assert.equal(await page.evaluate(() => window.printCount), 2);
  await page.emulateMedia({ media: "print" });
  assert.equal(await page.locator("button:visible, textarea:visible, select:visible, a:visible, details:visible").count(), 0);
  assert.ok(await notes.last().isVisible());
  assert.deepEqual(await notes.allTextContents(), filled);
  await page.emulateMedia({ media: "screen" });
  assert.deepEqual(await values(), filled);
  await page.locator("#clear").click();
  assert.deepEqual(await values(), empty);
  assert.deepEqual(await notes.allTextContents(), empty);
  for (const faq of await page.locator("details").all()) {
    await faq.locator("summary").click();
    assert.ok(await faq.locator("p").isVisible());
  }
  await fields.last().fill("Temporary");
  assert.equal(page.url(), origin + path);
  assert.deepEqual(requests, []);
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie]), [0, 0, ""]);
  await page.reload();
  assert.deepEqual(await values(), empty);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const path of ["/de/neurodermitis-tagebuch-vorlage/", "/ja/atopy-kiroku-sheet/"]) {
      await test(browser, path);
      console.log(path, "passed");
    }
  } finally {
    await browser.close();
  }
})();
