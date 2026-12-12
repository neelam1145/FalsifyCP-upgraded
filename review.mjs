import { mkdirSync } from "node:fs";
mkdirSync("test-results", { recursive: true });
import { chromium } from "playwright";
import assert from "node:assert/strict";
import JSZip from "jszip";
import { readFile } from "node:fs/promises";
const b = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
const page = await b.newPage({ viewport: { width: 1440, height: 960 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.setDefaultTimeout(9000);
const click = (name) => page.getByText(name, { exact: true }).first().click();
const see = (name) => page.getByText(name).first().waitFor();
const shot = (name) =>
  page.screenshot({ path: "test-results/" + name + ".png", fullPage: true });
try {
  await page.goto(process.env.BASE_URL || "http://127.0.0.1:4199/");
  await page.waitForFunction(() => !!navigator.serviceWorker?.controller);
  await page.context().setOffline(true);
  await page.reload();
  await see("Pyodide ready");
  await page.evaluate(() => document.fonts.ready);
  await shot("desktop");
  await page.keyboard.press("Control+k");
  await page.getByLabel("Search commands").fill("workbench settings");
  await page.keyboard.press("Enter");
  await page.getByLabel("Editor font size").selectOption("14");
  await page.getByLabel("Wrap long lines").check();
  await click("Done");
  await click("Check samples");
  await see("All sample answers verified");
  await page.locator(".ports").getByText("Actual").waitFor();
  await shot("samples");
  await page.reload();
  await see("Pyodide ready");
  assert.equal(
    await page
      .locator(".cm-scroller")
      .first()
      .evaluate((el) => getComputedStyle(el).fontSize),
    "14px",
  );
  console.log("PASS command menu, sample console and stored editor settings");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: "test-results/narrow.png" });
  await page.getByLabel("Open menu").click();
  await page.getByLabel("Hide menu").click();
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(200);
  await page.screenshot({ path: "test-results/mobile-editor.png" });
  await page.evaluate(() => scrollTo(0, 0));
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.locator(".project").nth(1).click();
  await page.locator("nav button").nth(1).click();
  await page.getByLabel("Sample input").fill("3\n1 2 3\n---\n1\n2");
  await page.getByLabel("Expected output").fill("6\n---\n3");
  await click("Check samples");
  await see("disagrees");
  await page.getByLabel("Expected output").fill("6\n---\n2");
  await click("Check samples");
  await see("All sample answers verified");
  await click("Analyze problem");
  await click("Signed overflow");
  await click("Changes only");
  await shot("diff");
  await click("Add generator");
  await click("New generator");
  await page.locator("details[open] textarea").last().fill('print("2\\n1")');
  await click("Run audit");
  await see("View report");
  await see("Rejected · AssertionError");
  await see("Trivial");
  await see("Exposed flaws");
  await page
    .getByRole("button", { name: "Large sum / Signed overflow / WA" })
    .click();
  await see("Token 1");
  await see("MISCONCEPTION TARGETED");
  await shot("lab");
  await page.getByLabel("Filter tests").fill("Large");
  assert.equal(await page.locator("tbody tr").count(), 1);
  await click("View report");
  await see("1 of 1 eligible candidates");
  await see("NEXT RECOMMENDED TESTS");
  await shot("report");
  const dl = page.waitForEvent("download");
  await click("Export ZIP");
  const zip = await JSZip.loadAsync(await readFile(await (await dl).path()));
  assert(!zip.file("tests/5.in"));
  assert(zip.file("tests/4.in"));
  assert(zip.file("verdicts.json"));
  await page.locator(".links button").first().click();
  await see("Token 1");
  await page.reload();
  await see("Pyodide ready");
  await page.locator(".project").nth(1).click();
  await page.getByLabel("Problem title").fill("Edited array");
  await click("Run history");
  await page.locator("dialog>button").first().click();
  await see("Saved specification");
  await click("Run again");
  await see("View report");
  await click("Return to draft");
  assert.equal(
    await page.getByLabel("Problem title").inputValue(),
    "Edited array",
  );
  console.log(
    "PASS sample validation, diff, filtering, rejection, archive, history, replay, draft isolation",
  );
  await page.locator(".project").nth(2).click();
  await click("Analyze problem");
  await click("Run audit");
  await see("Unique stress");
  await click("Cancel");
  await see("Audit canceled");
  await page.locator("aside button").filter({hasText:"Report"}).click();
  await see("Audit incomplete");
  assert(await page.locator(".primary").isDisabled());
  await page.locator(".project").first().click();
  await click("Analyze problem");
  await click("Run audit");
  await see("View report");
  await see("Minimized");
  await page.locator(".project").nth(1).click();
  await page.getByRole("checkbox").check();
  await click("Analyze problem");
  await click("Add candidate");
  await click("New candidate");
  await page
    .locator("details[open] textarea")
    .first()
    .fill(
      "n=int(input())\na=list(map(int,input().split()))\nassert sum(a)<100\nprint(sum(a))",
    );
  await click("Run audit");
  await see("View report");
  await page
    .getByRole("button", { name: "Large sum / New candidate / RE" })
    .click();
  await see("Minimized");
  await see("AssertionError");
  console.log("PASS checker, manual candidate, RE reduction");
  assert.deepEqual(errors, []);
  console.log("PASS cancel, incomplete gating and recovery");
} catch (e) {
  console.error(errors, (await page.locator("body").innerText()).slice(-650));
  throw e;
} finally {
  await b.close();
}
