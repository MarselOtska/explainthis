import { chromium } from "playwright";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
const dir = mkdtempSync(tmpdir() + "/explain-");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  await page.goto("http://127.0.0.1:4728");
  await page.waitForSelector(".card");
  await page.waitForTimeout(600);
  for (let i = 0; i < 8; i++) {
    await page.getByLabel("Step " + (i + 1), { exact: true }).click();
    await page.waitForTimeout(250);
    await page.screenshot({ path: dir + "/" + i + ".png" });
  }
  execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-y",
    "-framerate",
    "4/15",
    "-i",
    dir + "/%d.png",
    "-vf",
    "scale=1080:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse",
    "-final_delay",
    "375",
    "docs/booking.gif",
  ]);
} finally {
  await browser.close();
}
