export const components = [
  "Browser",
  "Mobile client",
  "Load balancer",
  "API gateway",
  "Reverse proxy",
  "Application server",
  "Database",
  "Read replica",
  "Redis",
  "CDN",
  "Object storage",
  "Message queue",
  "Event stream",
  "Serverless function",
  "Background worker",
  "Monitoring service",
];
export const presets: Record<string, number[]> = {
  Booking: [0, 5, 8, 6],
  Store: [0, 2, 5, 6, 11, 14],
  Chat: [1, 3, 5, 12, 14],
  IoT: [1, 3, 12, 14, 6],
  Streaming: [0, 9, 10],
  Assistant: [0, 3, 13, 8, 6],
  Payments: [1, 5, 6, 11, 14],
  Storage: [0, 4, 10],
};
export function simulate(
  nodes: { id: string; data: { label: string } }[],
  edges: { source: string; target: string }[],
  values: number[],
) {
  const [load, workers, db, hit, failure, network, job, retries, pool] = values;
  const pending = new Set(nodes.map((n) => n.id)),
    output = new Map<string, number>(),
    results = [];
  while (pending.size) {
    const n = nodes.find(
      (x) =>
        pending.has(x.id) &&
        edges.every((e) => e.target !== x.id || !pending.has(e.source)),
    );
    if (!n) throw Error("Remove cycles to calculate a forward flow.");
    pending.delete(n.id);
    const role = n.data.label,
      client = ["Browser", "Mobile client"].includes(role),
      cache = ["Redis", "CDN"].includes(role),
      storage = ["Database", "Read replica"].includes(role);
    const incoming = client
      ? load
      : edges
          .filter((e) => e.target === n.id)
          .reduce((a, e) => a + (output.get(e.source) ?? 0), 0);
    const ms =
      network +
      (storage
        ? db
        : role === "Background worker"
          ? job
          : client
            ? 0
            : cache
              ? 1
              : 5);
    const capacity = client
      ? Infinity
      : ((storage ? pool : workers) * 1000) / ms;
    const p = client ? 0 : failure / 100;
    let attempts = 1;
    for (let i = 1; i <= retries; i++) attempts += p ** i;
    const demand = incoming * attempts,
      served = Math.min(demand, capacity),
      success = served * (1 - p);
    output.set(n.id, success * (cache ? 1 - hit / 100 : 1));
    results.push({
      id: n.id,
      role,
      ms,
      success,
      queue: Math.max(0, demand - capacity),
      busy: Math.min(100, (demand / capacity) * 100),
      lost: (served / attempts) * p ** (retries + 1),
    });
  }
  return results;
}
