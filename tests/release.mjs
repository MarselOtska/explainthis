import { chromium } from "playwright";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  p.setDefaultTimeout(12000);
  await p.goto(process.argv[2] || "http://127.0.0.1:4730");
  await p
    .getByLabel("Graph", { exact: true })
    .selectOption({ label: "POST /bookings · Static" });
  await p.locator(".card").filter({ hasText: "insert" }).waitFor();
  await p.getByTitle("Next", { exact: true }).click();
  await p.waitForTimeout(500);
  await p.screenshot({ path: "/tmp/graph.png" });
  await p.getByText("Export", { exact: true }).click();
  const dl = p.waitForEvent("download");
  await p.getByText("Download interactive HTML").click();
  const f = await dl;
  const offline = await browser.newPage();
  await f.saveAs((await f.path()) + ".html");
  await offline.goto(pathToFileURL((await f.path()) + ".html").href);
  await offline.getByText("Next").click();
  assert.equal(await offline.locator("h1").innerText(), "validateBooking");
  await offline.getByText("Play",{exact:true}).click(); await offline.getByText("Pause",{exact:true}).click();
  await p.keyboard.press("Escape");
  await p.getByText("System design lab").click();
  await p.locator("input[type=range]").first().fill("999");
  assert.equal(await p.getByText(/100.0% busy/).count(),2);
  await p.keyboard.press("Escape");
  await p.route("http://127.0.0.1:11434/**", (r) =>
    r.fulfill({
      json: { response: "Test response" },
      headers: { "Access-Control-Allow-Origin": "*" },
    }),
  );
  await p.getByText(/Ask Ollama/).click();
  await p.getByText("Send to local Ollama").click();
  await p.getByText(/Test response/).waitFor();
  await p.keyboard.press("Escape");
  await p.getByText("Open code").click();
  await p.getByLabel("GitHub repository").fill("MarselOtska/explainthis");
  await p.getByText("Import GitHub").click();
  try {
    await p
      .locator(".project")
      .filter({ hasText: "MarselOtska" })
      .waitFor({ timeout: 30000 });
  } catch (e) {
    console.error(await p.locator("[role=status]").allTextContents());
    throw e;
  }
  assert.deepEqual(errors, []);
  console.log("Route, standalone HTML, lab, mock tutor and live GitHub passed");
} finally {
  await browser.close();
}
