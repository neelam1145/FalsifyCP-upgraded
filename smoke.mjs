import assert from "node:assert/strict";
import JSZip from "jszip";
import { readFile } from "node:fs/promises";
import { mkdirSync } from "node:fs";
mkdirSync("test-results", { recursive: true });
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") console.log(e.text().slice(0, 250));
  });
  await page.goto(process.env.BASE_URL || "http://127.0.0.1:4199/");
  await page.waitForFunction(
    () => !!navigator.serviceWorker?.controller,
    null,
    { timeout: 12000 },
  );
  await page.context().setOffline(true);
  await page.reload();
  let click = (x) =>
    page.getByText(x, { exact: true }).first().click({ timeout: 6000 });
  await page.waitForTimeout(3000);
  console.log((await page.locator("body").innerText()).slice(0, 450));
  await page.screenshot({ path: "test-results/ui.png" });
  for (let i = 0; i < 3; i++) {
    await page.locator(".project").nth(i).click();
    await click("Analyze problem");
    await click("Run audit");
    await page.getByText("View report").waitFor({ timeout: 90000 });
    console.log(await page.locator("table").innerText());
    await click("View report");
    const dl = page.waitForEvent("download");
    await click("Export ZIP");
    const file = "test-results/" + i + ".zip";
    await (await dl).saveAs(file);
    const zip = await JSZip.loadAsync(await readFile(file), {
      checkCRC32: true,
    });
    const { tests, trivial, recommendations } = JSON.parse(
      await zip.file("verdicts.json").async("string"),
    );
    assert.deepEqual(trivial, []);
    assert.ok(Array.isArray(recommendations));
    assert.equal(tests.length, [5, 4, 3][i]);
    for (const test of tests) {
      assert(!test.error);
      assert.equal(test.sha256?.length, 64);
      for (const suffix of ["in", "out"])
        assert(zip.file("tests/" + test.id + "." + suffix));
    }
    const report = await zip.file("AUDIT_REPORT.md").async("string");
    assert(
      report.includes("Existing " + (i === 0 ? 33 : 0) + "% → Combined 100%"),
    );
    assert.equal(
      tests.at(-1).results[i === 0 ? 1 : i === 1 ? 1 : 0].v,
      i === 2 ? "TLE" : "WA",
    );
    assert.deepEqual(errors, []);
  }
} finally {
  await browser.close();
}
