import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { dependencies, health } from "../packages/insights/index.ts";
const [, , root, out] = process.argv;
const g = JSON.parse(
  execFileSync(
    process.execPath,
    [
      fileURLToPath(new URL("../apps/cli/index.js", import.meta.url)),
      resolve(root),
      "--json",
    ],
    { encoding: "utf8", maxBuffer: 32000000 },
  ),
);
const files = Object.keys(g.files),
  deps = dependencies(g, files);
const { cycles, fanout, unresolved } = health(g, files);
const links = [...deps].flatMap(([file, set]) =>
  [...set].map((target) => ({ file, target })),
);
mkdirSync(out, { recursive: true });
writeFileSync(
  resolve(out, "architecture.json"),
  JSON.stringify(
    { files, links, cycles, fanout, unresolved, symbols: g.symbols.length },
    null,
    2,
  ),
);
const safe = (s) =>
  s
    .replace(/[\x00-\x1f]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const rows = links.slice(0, 60);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1060" height="${100 + rows.length * 54}"><rect width="100%" height="100%" fill="#0b0d10"/><g font-family="monospace" font-size="15" fill="#edf0f5"><text x="28" y="42" fill="#a3e635">ExplainThis · ${files.length} files · ${rows.length} of ${links.length} local imports · ${cycles.length} cycle paths</text>${rows.map(({ file, target }, i) => `<g transform="translate(24 ${70 + i * 54})"><rect width="450" height="42" rx="6" fill="#191d24"/><text x="12" y="26">${safe(file.slice(-46))}</text><path d="M462 21h82l-9-7m9 7-9 7" fill="none" stroke="#38bdf8" stroke-width="2"/><rect x="560" width="450" height="42" rx="6" fill="#191d24"/><text x="572" y="26">${safe(target.slice(-46))}</text></g>`).join("")}</g></svg>`;
writeFileSync(resolve(out, "architecture.svg"), svg);
