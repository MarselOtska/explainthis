import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  page.setDefaultTimeout(5000);
  page.on("pageerror", console.error);
  await page.goto("http://127.0.0.1:4728");
  await page.waitForSelector(".card");
  await page.waitForTimeout(650);
  await page.screenshot({ path: "docs/explorer.png" });
  for (const [id, n] of [
    [1, 2],
    [2, 4],
    [0, 7],
  ]) {
    await page.getByLabel("Scenario").selectOption(String(id));
    for (let j = 0; j < n; j++)
      await page.getByTitle("Next", { exact: true }).click();
    assert.equal(await page.locator(".failed").count(), id ? 1 : 0);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.waitForTimeout(700);
  await page.screenshot({ path: "/tmp/et-mobile.png" });
  await page.getByTitle("Toggle explorer").click();
  await page.getByText("Open code").click();
  await page.fill(
    "textarea",
    "function hello(){ return world() } function world(){return 1}",
  );
  await page.getByText("Analyze code").click();
  await page.locator(".card").filter({ hasText: "hello" }).waitFor();
  console.log("browser passed");
} finally {
  await browser.close();
}
