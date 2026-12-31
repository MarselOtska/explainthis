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
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.reload();
  await page.waitForSelector(".card");
  const dialog = page.locator("dialog");
  // Where the keyboard focus is: in the dialog, on the page behind it or nowhere.
  const focus = () =>
    page.evaluate(() => {
      const at = document.activeElement;
      if (!at || at === document.body) return "none";
      return at.closest("dialog") ? "dialog" : "page";
    });
  for (const [name, title] of [
    ["Export", "Export SVG"],
    ["Open code", "Open project"],
    ["Insights", "Insights"],
    ["System design lab", "System design lab"],
  ]) {
    const opener = page.getByRole("button", { name, exact: true });
    for (const how of ["Escape", "close button"]) {
      await opener.focus();
      await page.keyboard.press("Enter");
      await dialog.getByText(title, { exact: true }).first().waitFor();
      assert.equal(await focus(), "dialog", `${name} moves the focus`);
      let inside = 0;
      for (const key of ["Tab", "Shift+Tab"])
        for (let i = 0; i < 25; i++) {
          await page.keyboard.press(key);
          const at = await focus();
          assert.notEqual(at, "page", `${key} leaves ${name}`);
          if (at === "dialog") inside++;
        }
      assert.ok(inside > 25, `${name} keeps the focus`);
      if (how === "Escape") await page.keyboard.press("Escape");
      else {
        await dialog.getByTitle("Close").focus();
        await page.keyboard.press("Enter");
      }
      await dialog.waitFor({ state: "detached" });
      assert.ok(
        await opener.evaluate((b) => b === document.activeElement),
        `${how} returns the focus to ${name}`,
      );
    }
  }
  console.log("browser passed");
} finally {
  await browser.close();
}
