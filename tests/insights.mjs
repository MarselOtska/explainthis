import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 840 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  p.setDefaultTimeout(18000);
  const url = process.argv[2] || "http://127.0.0.1:4732/";
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.goto(url + "?repo=sindresorhus/p-limit");
  await p.locator(".project").filter({ hasText: "sindresorhus" }).waitFor();
  console.log("repo link passed");
  await click("Insights");
  await p.getByText("Architecture health").waitFor();
  await click("Tour");
  await p.getByText(/Static reachability/).waitFor();
  await click("Traces");
  assert.equal(await p.locator(".spanrow").count(), 9);
  await p.getByLabel("Recorded request").selectOption("1");
  assert.equal(await p.locator(".spanrow").count(), 4);
  await p.screenshot({ path: "/tmp/etspans.png" });
  await click("History");
  await click("Load recent commits");
  await p.locator("dialog>button").nth(1).waitFor();
  await click("Review PR");
  await p
    .getByLabel("Pull request URL")
    .fill("https://github.com/sindresorhus/p-limit/pull/109");
  await click("Compare revisions");
  try {
    await p.getByText("Files · 5 of 5").waitFor();
  } catch (e) {
    console.error(await p.locator("dialog [role=status]").innerText());
    throw e;
  }
  console.log("health, tour, trace, history and live PR passed");
  await p.keyboard.press("Escape");
  await click("System design lab");
  await p.getByLabel("System preset").selectOption("Payments");
  await click("Add component");
  assert.equal(await p.locator("dialog .react-flow__node").count(), 6);
  await p.screenshot({ path: "/tmp/etlab.png" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.keyboard.press("Escape");
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  assert.deepEqual(errors, []);
  console.log("lab + mobile passed");
} finally {
  await browser.close();
}
