import { analyze } from "../packages/analyzer/index.ts";
import { health } from "../packages/insights/index.ts";
import { cpus } from "node:os";
const files = Object.fromEntries(
  Array.from({ length: 200 }, (_, i) => [
    "file" + i + ".ts",
    `import { f${(i + 1) % 200} } from './file${(i + 1) % 200}'; export function f${i}(n:number):number{return n?f${(i + 1) % 200}(n-1):0}`,
  ]),
);
const samples = [];
for (let i = 0; i < 6; i++) {
  const start = performance.now(),
    g = analyze(files),
    h = health(g, Object.keys(files));
  const ms = performance.now() - start;
  if (
    g.symbols.length !== 200 ||
    g.edges.length !== 200 ||
    h.unresolved ||
    h.cycles.length !== 1
  )
    throw Error("Incorrect graph");
  if (i) samples.push(Number(ms.toFixed(2)));
}
console.log(
  JSON.stringify({
    node: process.version,
    cpu: cpus()[0].model,
    files: 200,
    symbols: 200,
    edges: 200,
    unresolved: 0,
    ms: samples,
    medianMs: [...samples].sort((a, b) => a - b)[2],
    maxRssKiB: process.resourceUsage().maxRSS,
  }),
);
