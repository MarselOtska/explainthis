import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
test("piped --json output is complete for large projects", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "explainthis-"));
  try {
    for (let i = 0; i < 10; i++)
      fs.writeFileSync(
        path.join(dir, `f${i}.ts`),
        `// ${"x".repeat(90000)}\nexport const a${i} = 1;`,
      );
    const out = execFileSync(
      process.execPath,
      ["apps/cli/index.js", dir, "--json"],
      { encoding: "utf8", maxBuffer: 32000000 },
    );
    assert.equal(Object.keys(JSON.parse(out).files).length, 10);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
