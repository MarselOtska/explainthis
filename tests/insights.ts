import test from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../packages/analyzer/index.ts";
import {
  health,
  affected,
  spans,
  unresolvedCalls,
  unresolvedCountLabel,
} from "../packages/insights/index.ts";
import { simulate } from "../packages/insights/simulation.ts";
import recording from "../apps/web/recording.json";
test("relative import cycles and breadth-first PR impact", () => {
  const files = {
    "a.ts": "import './b'",
    "b.ts": "import './a'",
    "ui.ts": "import './a'",
    "unused.ts": "",
  };
  const g = analyze(files),
    keys = Object.keys(files);
  assert.deepEqual(health(g, keys).cycles, [["a.ts", "b.ts", "a.ts"]]);
  assert.deepEqual(affected(g, keys, ["b.ts"]), [
    ["b.ts"],
    ["a.ts"],
    ["ui.ts"],
  ]);
});
test("real OTLP capture shows request roots, failure and correct parent order", () => {
  const rows = spans(recording);
  assert.equal(rows.length, 20);
  assert.equal(rows.filter((r) => !r.parent).length, 3);
  assert.equal(rows.filter((r) => !r.parent && r.error).length, 2);
  for (const s of rows.filter((r) => r.parent)) {
    const parent = rows.find(
      (p) => p.traceId === s.traceId && p.id === s.parent,
    )!;
    assert.ok(parent.start < s.start);
  }
  assert.throws(() => spans({ resourceSpans: [] }));
  const invalid = structuredClone(recording);
  invalid.resourceSpans[0].scopeSpans[0].spans[0].endTimeUnixNano = "0";
  assert.throws(() => spans(invalid));
});
test("lab respects topology, cache misses and cycles", () => {
  const nodes = ["Browser", "Redis", "Database"].map((label, i) => ({
    id: String(i),
    data: { label },
  }));
  const values = [100, 4, 50, 80, 0, 1, 1, 0, 2];
  const edges = [
    { source: "0", target: "1" },
    { source: "1", target: "2" },
  ];
  assert.equal(simulate(nodes, [], values)[2].success, 0);
  assert.equal(Math.round(simulate(nodes, edges, values)[2].success), 20);
  assert.throws(() =>
    simulate(nodes, [...edges, { source: "2", target: "1" }], values),
  );
});

test("a selected function counts its unresolved outgoing calls", () => {
  const graph = analyze({
    "a.ts": "function f(){ g(); missing(); missing() } function g(){}",
  });
  const f = graph.symbols.find((s) => s.name === "f")!;
  const edges = graph.edges.filter((e) => e.from === f.id);
  assert.equal(edges.length, 3);
  assert.ok(edges[0].to);
  const unresolved = unresolvedCalls(graph, f.id);
  assert.equal(unresolved.length, 2);
  assert.deepEqual(
    unresolved.map((e) => e.call),
    ["missing", "missing"],
  );
  assert.equal(unresolvedCountLabel(0), "0 unresolved calls");
  assert.equal(unresolvedCountLabel(1), "1 unresolved call");
  assert.equal(unresolvedCountLabel(2), "2 unresolved calls");
});
