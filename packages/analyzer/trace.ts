import type { analyze } from "./index.ts";
export function trace(graph: ReturnType<typeof analyze>, root: string) {
  const visited = new Set<string>(),
    byId = new Map(graph.symbols.map((s) => [s.id, s]));
  const next = new Map<string, string[]>();
  for (const e of graph.edges)
    if (e.to) {
      if (!next.has(e.from)) next.set(e.from, []);
      next.get(e.from)!.push(e.to);
    }
  const stack = [root],
    result = [];
  while (stack.length) {
    const id = stack.pop()!,
      s = byId.get(id);
    if (!s || visited.has(id)) continue;
    visited.add(id);
    result.push(s);
    stack.push(...[...(next.get(id) ?? [])].reverse());
  }
  return result;
}
