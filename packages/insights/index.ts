import type { analyze } from "../analyzer/index.ts";
type Graph = ReturnType<typeof analyze>;
export function dependencies(graph: Graph, files: string[]) {
  const lookup = new Set(files);
  const deps = new Map(files.map((f) => [f, new Set<string>()]));
  for (const { file, target } of graph.imports) {
    if (!target.startsWith(".")) continue;
    const parts = file.split("/").slice(0, -1);
    for (const x of target.split("/"))
      if (x === "..") parts.pop();
      else if (x !== ".") parts.push(x);
    const base = parts.join("/"),
      stem = base.replace(/\.jsx?$/, "");
    const dest = [
      base,
      ...[".ts", ".tsx", ".js", ".jsx"].flatMap((x) => [
        stem + x,
        stem + "/index" + x,
      ]),
    ].find((f) => lookup.has(f));
    if (dest) deps.get(file)?.add(dest);
  }
  return deps;
}
export function unresolvedCalls(graph: Graph, id: string) {
  return graph.edges.filter((e) => e.from === id && e.to === null);
}
export function unresolvedCountLabel(count: number) {
  return count === 1 ? "1 unresolved call" : `${count} unresolved calls`;
}
export function health(g: Graph, files: string[]) {
  const deps = dependencies(g, files);
  const cycles: string[][] = [],
    done = new Set<string>(),
    path: string[] = [];
  function visit(f: string) {
    const at = path.indexOf(f);
    if (at >= 0) {
      cycles.push([...path.slice(at), f]);
      return;
    }
    if (done.has(f)) return;
    done.add(f);
    path.push(f);
    for (const d of deps.get(f) ?? []) visit(d);
    path.pop();
  }
  files.forEach(visit);
  const fanout = [...deps]
    .map(([file, d]) => ({ file, count: d.size }))
    .sort((a, b) => b.count - a.count);
  const hotspots = g.symbols
    .map((s) => ({ ...s, lines: s.end - s.line + 1 }))
    .sort((a, b) => b.calls.length - a.calls.length || b.lines - a.lines);
  return {
    cycles,
    fanout,
    hotspots,
    unresolved: g.edges.filter((e) => !e.to).length,
  };
}
export function affected(g: Graph, files: string[], changed: string[]) {
  const deps = dependencies(g, files),
    seen = new Set(changed);
  const layers = [changed];
  for (let i = 0; i < layers.length; i++) {
    const current = new Set(layers[i]);
    const next = files.filter(
      (f) =>
        !seen.has(f) && [...(deps.get(f) ?? [])].some((d) => current.has(d)),
    );
    if (next.length) {
      next.forEach((f) => seen.add(f));
      layers.push(next);
    }
  }
  return layers;
}
export function spans(input: any) {
  const list = input?.resourceSpans?.flatMap((r: any) =>
    r.scopeSpans.flatMap((s: any) => s.spans),
  );
  if (!Array.isArray(list) || !list.length || list.length > 2000)
    throw Error("Expected 1–2,000 OTLP JSON spans.");
  const ids = new Set<string>();
  return list
    .map((s: any) => {
      if (
        typeof s.name !== "string" ||
        !/^([a-f0-9]{16})$/i.test(s.spanId) ||
        !/^[a-f0-9]{32}$/i.test(s.traceId) ||
        !/^\d{1,20}$/.test(s.startTimeUnixNano) ||
        !/^\d{1,20}$/.test(s.endTimeUnixNano)
      )
        throw Error("Invalid OTLP span fields.");
      const key = s.traceId + s.spanId;
      if (ids.has(key)) throw Error("Duplicate span ID.");
      ids.add(key);
      const start = BigInt(s.startTimeUnixNano),
        end = BigInt(s.endTimeUnixNano);
      if (end < start) throw Error("Negative span duration.");
      return {
        name: s.name.slice(0, 200),
        traceId: String(s.traceId),
        id: String(s.spanId),
        parent: String(s.parentSpanId ?? ""),
        start,
        end,
        ms: Number(end - start) / 1e6,
        error: s.status?.code === 2 || s.status?.code === "STATUS_CODE_ERROR",
      };
    })
    .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
}
