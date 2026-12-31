import { Insights } from "./insights";
import { trace } from "../../packages/analyzer/trace";
import { github, story, Tutor, Lab } from "./extras";
import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  ReactFlow,
  Background,
  Handle,
  Position,
  MarkerType,
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import "@fontsource-variable/inter/index.css";
import "@fontsource/jetbrains-mono/400.css";
import {
  Workflow,
  Folder,
  ChevronDown,
  ChevronRight,
  Search,
  CodeXml,
  GraduationCap,
  Download,
  PanelLeft,
  PanelRight,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Plus,
  Minus,
  Maximize,
  Globe,
  ShieldCheck,
  CalendarCheck,
  Calculator,
  Database,
  Radio,
  Bell,
  CornerDownLeft,
  Box,
  FileCode2,
  Route,
  X,
  Braces,
  Activity,
  ClipboardPaste,
  ArrowRight,
} from "lucide-react";
import type { analyze, Files } from "../../packages/analyzer/index";
import demoData from "./demo.json";
import "./style.css";
type Data = ReturnType<typeof analyze> & {
  files: Files;
  name: string;
  demo: boolean;
};
const demo: Data = demoData;
const steps = [
  [
    "createBooking",
    "BookingController",
    "Controller",
    "Receives the booking request and hands the input to the validator before calling the booking service.",
    "A receptionist takes your reservation form.",
    "Keep HTTP details at the boundary. Test the response separately from room allocation.",
    "A retry could create two bookings. Introduce an idempotency key before scaling.",
    "What should happen if the client submits twice?",
    "Invalid input can cause a 400 response.",
  ],
  [
    "validateBooking",
    "Validate input",
    "Validation",
    "Checks the room and number of nights before any database work.",
    "Check that the form is filled in.",
    "Reject invalid values at the boundary. Type annotations disappear at runtime.",
    "Apply the same contract across all entry points.",
    "Why is a TypeScript type insufficient here?",
    "Missing room or invalid nights returns 400.",
  ],
  [
    "checkAvailability",
    "AvailabilityService",
    "Service",
    "Checks whether the requested room can be booked. Room 204 is reserved in this example.",
    "Look at the calendar for a free room.",
    "A preflight check cannot prevent concurrent writes.",
    "Enforce uniqueness atomically at the database.",
    "How would you prevent a double booking?",
    "Room 204 returns 409.",
  ],
  [
    "calculatePrice",
    "PricingService",
    "Service",
    "Multiplies the number of nights by the nightly rate of $120.",
    "Add up the cost of each night.",
    "The pure calculation is easy to unit test.",
    "Version pricing rules so quotes are reproducible.",
    "How would you handle seasonal rates?",
    "Invalid nights would produce a bad total.",
  ],
  [
    "save",
    "BookingRepository",
    "Persistence",
    "Passes the priced reservation to the database adapter for storage.",
    "Write the booking in a guest book.",
    "The adapter isolates storage changes.",
    "Coordinate persistence with event publication using an outbox.",
    "What happens if publishing fails after saving?",
    "Room 503 simulates a database outage.",
  ],
  [
    "publish",
    "NotificationService",
    "Event",
    "Queues a microtask to deliver the booking notification.",
    "Leave a note for the messenger.",
    "A microtask shares the process and has no durable retries.",
    "Use a durable queue when delivery must survive restarts.",
    "When does the microtask run?",
    "A crash can lose queued work.",
  ],
  [
    "notify",
    "BookingHandler",
    "Handler",
    "Adds the room to the in-memory delivery log.",
    "The messenger records delivery.",
    "Use an idempotent consumer for repeat deliveries.",
    "Track lag and dead letters independently of request latency.",
    "How would you deduplicate messages?",
    "A handler exception can disrupt the process.",
  ],
  [
    "respond",
    "HTTP response",
    "Response",
    "Returns a confirmation and the saved booking. Nest sends HTTP 201 for this POST.",
    "Hand the guest a receipt.",
    "Map internal fields to an explicit response shape.",
    "A client timeout can occur after persistence.",
    "What should a retry return?",
    "The connection might close before receipt.",
  ],
];
const icons = [
  Globe,
  ShieldCheck,
  CalendarCheck,
  Calculator,
  Database,
  Radio,
  Bell,
  CornerDownLeft,
];
const colors = [
  "#a3e635",
  "#38bdf8",
  "#38bdf8",
  "#38bdf8",
  "#c084fc",
  "#fbbf24",
  "#fbbf24",
  "#34d399",
];
const modes = [
  "Junior Developer",
  "ELI5",
  "Senior Engineer",
  "Principal Architect",
  "Interview Mode",
  "Reverse Learning",
];
const scenarios = [
  "Successful booking",
  "Unavailable reservation",
  "Database failure",
];
function Card({ data: d }: { data: any }) {
  const Icon = d.icon;
  return (
    <div
      className={"card " + d.state}
      style={{ "--tone": d.color } as React.CSSProperties}
    >
      <Handle type="target" position={d.target} />
      <i>
        <Icon size={21} />
      </i>
      <div>
        <small>{d.kind}</small>
        <strong>{d.title}</strong>
      </div>
      <b>{d.num}</b>
      <Handle type="source" position={d.source} />
    </div>
  );
}
const nodeTypes = { card: Card };
function code(line: string) {
  return line
    .split(
      /("[^"]*"|'[^']*'|\b(?:return|class|async|await|function|const|export|private|new|throw|if|this)\b|@\w+|\b\w+(?=\())/g,
    )
    .map((w, i) => (
      <span
        key={i}
        style={{
          color:
            i % 2
              ? w.startsWith("@")
                ? "#fbbf24"
                : /^['"]/.test(w)
                  ? "#bef264"
                  : /^(return|class|async|await|function|const|export|private|new|throw|if|this)$/.test(
                        w,
                      )
                    ? "#c084fc"
                    : "#67d5ff"
              : undefined,
        }}
      >
        {w}
      </span>
    ));
}
function App({ initial }: { initial: Data }) {
  const [p, setP] = useState(initial),
    [index, select] = useState(0),
    [scenario, scenarioSet] = useState(0),
    [mode, level] = useState(0),
    [playing, play] = useState(false),
    [speed, rate] = useState(1),
    [query, search] = useState(""),
    [left, L] = useState(innerWidth > 1000),
    [right, R] = useState(innerWidth > 700),
    [modal, show] = useState(""),
    [paste, edit] = useState(""),
    [view, setView] = useState(p.demo ? "Request flow" : "Calls"),
    [flow, init] = useState<ReactFlowInstance>(),
    [folder, toggle] = useState(true),
    [full, expand] = useState(false);
  const [repo, setRepo] = useState(""),
    [status, message] = useState("");
  const routes = p.symbols.filter((s) => s.route);
  const route = routes.find((s) => s.id === view);
  const sim = view === "Request flow",
    imports = view === "Imports",
    files = Object.keys(p.files);
  const items = route
    ? trace(p, route.id)
    : sim
      ? steps.map((s) => p.symbols.find((t) => t.name === s[0])!)
      : imports
        ? files.map((file) => ({
            name: file.split("/").pop()!,
            file,
            line: 1,
            end: p.files[file].split("\n").length,
            id: file,
            owner: "",
            calls: [] as string[],
          }))
        : p.symbols;
  const item = items[index],
    last = sim ? [7, 2, 4][scenario] : items.length - 1,
    failed = sim && scenario > 0 && index === last;
  const room = ["101", "204", "503"][scenario],
    input = { room, nights: 2 },
    saved = { ...input, total: 240 };
  const ins = [
    input,
    input,
    { room },
    { nights: 2 },
    saved,
    { room },
    { room },
    saved,
  ];
  const outs = [
    input,
    "Valid",
    true,
    240,
    saved,
    "Queued",
    "Delivered",
    { status: "confirmed", booking: saved },
  ];
  function go(i: number) {
    play(false);
    select(i);
    expand(false);
  }
  function change(v: string) {
    search("");
    setView(v);
    go(0);
  }
  async function load(name: string, sha?: string) {
    const files = await github(name, sha);
    const { analyze } = await import("../../packages/analyzer/index");
    const result = analyze(files);
    setP({
      ...result,
      files,
      demo: false,
      name: sha ? name + " @ " + sha.slice(0, 7) : name,
    });
    change(
      result.symbols.find((s) => s.route)?.id ??
        (result.symbols.length ? "Calls" : "Imports"),
    );
    message("");
    show("");
  }
  useEffect(() => {
    const name = new URLSearchParams(location.search).get("repo");
    if (!name) return;
    setRepo(name);
    show("Open project");
    message("Loading…");
    load(name).catch((e) => message(String(e)));
  }, []);
  function fit() {
    flow?.fitView({
      padding: 0.13,
      maxZoom: 1.15,
      duration: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : 360,
    });
  }
  useEffect(() => {
    const t = setTimeout(fit, 250);
    return () => clearTimeout(t);
  }, [left, right, view, p, flow]);
  useEffect(() => {
    if (!playing) return;
    const dir = mode === 5 ? -1 : 1;
    const timer = setTimeout(() => {
      if (index + dir > last || index + dir < 0) play(false);
      else select(index + dir);
    }, 3500 / speed);
    return () => clearTimeout(timer);
  }, [playing, index, speed, mode, last]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") show("");
      if (
        modal ||
        /INPUT|TEXTAREA|SELECT|BUTTON/.test((e.target as HTMLElement).tagName)
      )
        return;
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        L(true);
        setTimeout(() => document.querySelector("input")?.focus(), 50);
      }
      if ((sim || route) && e.key === "ArrowRight")
        go(Math.min(last, index + 1));
      if ((sim || route) && e.key === "ArrowLeft") go(Math.max(0, index - 1));
      if ((sim || route) && e.code === "Space") {
        e.preventDefault();
        run();
      }
    }
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });
  function run() {
    if (!playing && index === (mode === 5 ? 0 : last))
      select(mode === 5 ? last : 0);
    play(!playing);
  }
  const page = sim ? 0 : Math.floor(index / 24) * 24;
  const nodes = items.slice(page, page + 24).map((s, k) => {
    const row = Math.floor(k / 2),
      col = row % 2 ? 1 - (k % 2) : k % 2;
    return {
      id: s.id,
      type: "card",
      position: { x: col * 312, y: row * 148 },
      ariaLabel: s.name,
      data: {
        title: sim ? steps[k][1] : s.name,
        kind: sim ? steps[k][2] : imports ? "Module" : s.owner || "Function",
        num: String(page + k + 1).padStart(2, "0"),
        color: sim ? colors[k] : colors[1],
        icon: sim ? icons[k] : imports ? FileCode2 : Braces,
        state:
          page + k === index
            ? failed
              ? "failed"
              : "active"
            : sim && k > last
              ? "muted"
              : sim && k < index
                ? "done"
                : "",
        target: k % 2 ? (col ? Position.Left : Position.Right) : Position.Top,
        source: k % 2 ? Position.Bottom : col ? Position.Left : Position.Right,
      },
    };
  });
  const links = sim
    ? items.slice(1).map((s, i) => [items[i].id, s.id])
    : imports
      ? p.imports.map((e) => {
          const parts = e.file.split("/").slice(0, -1);
          for (const t of e.target.split("/")) {
            if (t === "..") parts.pop();
            else if (t !== ".") parts.push(t);
          }
          return [
            e.file,
            files.find(
              (f) =>
                [f, f.replace(/\.[jt]sx?$/, "")].includes(parts.join("/")) &&
                e.target.startsWith("."),
            ),
          ];
        })
      : p.edges.map((e) => [e.from, e.to]);
  const edges = links.flatMap(([a, b], k) => {
    if (!a || !b || ![a, b].every((id) => nodes.some((n) => n.id === id)))
      return [];
    const lit = sim ? k < index : a === item?.id || b === item?.id;
    const stroke = lit ? "#a3e635" : "#535f70";
    return [
      {
        id: String(k),
        source: a,
        target: b,
        type: sim ? "straight" : "smoothstep",
        animated: sim && k === index && k < last,
        style: {
          stroke: sim && k === index && k < last ? "#38bdf8" : stroke,
          strokeWidth: 1.8,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: stroke,
          width: 16,
          height: 16,
        },
      },
    ];
  });
  function download() {
    const safe = (s: string) =>
      s
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="650" height="' +
      (100 + Math.ceil(nodes.length / 2) * 148) +
      '"><rect width="100%" height="100%" fill="#101318"/><g fill="white" font-family="monospace"><text x="20" y="30">' +
      (sim ? "SIMULATION · " + scenarios[scenario] : "STATIC · " + view) +
      "</text>" +
      edges
        .map((e) => {
          const [a, b] = [e.source, e.target].map(
            (id) => nodes.find((n) => n.id === id)!.position,
          );
          return (
            '<path stroke="#8193a6" d="M' +
            (a.x + 140) +
            " " +
            (a.y + 92) +
            " L" +
            (b.x + 140) +
            " " +
            (b.y + 92) +
            '"/>'
          );
        })
        .join("") +
      nodes
        .map(
          (n) =>
            '<g transform="translate(' +
            (20 + n.position.x) +
            " " +
            (60 + n.position.y) +
            ')"><rect width="260" height="66" rx="8" fill="#202630"/><text x="10" y="38">' +
            n.data.num +
            " " +
            safe(n.data.title.slice(0, 26)) +
            "</text></g>",
        )
        .join("") +
      "</g></svg>";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    a.download = "explainthis.svg";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    show("");
  }
  const start = item && !full ? Math.max(1, item.line - 1) : 1;
  function openFile(f: string) {
    const i = items.findIndex((s, k) => s.file === f && k <= last);
    if (i >= 0) go(i);
    else {
      change("Imports");
      select(files.indexOf(f));
    }
    expand(true);
    R(true);
    if (innerWidth < 701) L(false);
  }
  return (
    <main>
      <header>
        <button title="Toggle explorer" onClick={() => L(!left)}>
          <PanelLeft />
        </button>
        <span className="brand">
          <Workflow />
          ExplainThis
        </span>
        <span className="crumb">/</span>
        <button className="project" onClick={() => show("Open project")}>
          <Folder />
          {p.name}
          <ChevronDown />
        </button>
        <div className="space" />
        <button className="insightButton" onClick={() => show("Insights")}>
          Insights
        </button>
        <label>
          <GraduationCap />
          <select
            aria-label="Learning mode"
            value={mode}
            onChange={(e) => {
              level(+e.target.value);
              play(false);
            }}
          >
            {modes.map((m, i) => (
              <option key={m} value={i}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <button className="export" onClick={() => show("Export SVG")}>
          <Download />
          Export
        </button>
        <button title="Toggle inspector" onClick={() => R(!right)}>
          <PanelRight />
        </button>
      </header>
      <section className="workspace">
        {left && (
          <aside>
            <h4>
              Explorer
              <button title="Paste source" onClick={() => show("Open project")}>
                <ClipboardPaste />
              </button>
            </h4>
            <div className="search">
              <Search />
              <input
                placeholder="Search files or symbols"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <kbd>⌘K</kbd>
            </div>
            <button className="tree" onClick={() => toggle(!folder)}>
              {folder ? <ChevronDown /> : <ChevronRight />}
              <Folder /> {p.demo ? "src" : p.name}
            </button>
            {folder &&
              files
                .filter((f) => f.toLowerCase().includes(query.toLowerCase()))
                .map((f) => (
                  <button
                    key={f}
                    title={f}
                    className={"file " + (item?.file === f ? "chosen" : "")}
                    onClick={() => openFile(f)}
                  >
                    <em>{f.endsWith("ts") ? "TS" : "JS"}</em>
                    {f}
                  </button>
                ))}
            <h4 className="divider">
              {sim ? "Request steps" : "Symbols"}
              <small>{items.length}</small>
            </h4>
            {items
              .map((s, k) => ({ s, k }))
              .filter(({ s }) =>
                s.name.toLowerCase().includes(query.toLowerCase()),
              )
              .slice(0, 200)
              .map(({ s, k }) => (
                <button
                  className={"symbol " + (index === k ? "chosen" : "")}
                  key={s.id}
                  disabled={k > last}
                  onClick={() => {
                    go(k);
                    R(true);
                    if (innerWidth < 701) L(false);
                  }}
                >
                  <Braces />
                  {s.name}
                </button>
              ))}
            <button className="paste" onClick={() => show("System design lab")}>
              System design lab
            </button>
            <button className="paste" onClick={() => show("Open project")}>
              <Plus />
              Open code
            </button>
          </aside>
        )}
        <article>
          <div className="toolbar">
            <label>
              <Route />
              <select
                style={{ maxWidth: "215px" }}
                aria-label="Graph"
                value={view}
                onChange={(e) => change(e.target.value)}
              >
                {p.demo && <option>Request flow</option>}
                {routes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.route} · Static
                  </option>
                ))}
                <option>Calls</option>
                <option>Imports</option>
              </select>
            </label>
            {sim && (
              <label className="scenario">
                <span className="dot" />
                <select
                  aria-label="Scenario"
                  value={scenario}
                  onChange={(e) => {
                    scenarioSet(+e.target.value);
                    go(0);
                  }}
                >
                  {scenarios.map((s, i) => (
                    <option value={i} key={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div className="canvas">
            <div className="endpoint">
              {sim ? (
                <>
                  <b>POST</b> /bookings
                </>
              ) : (
                <>
                  {route?.route} Static · {items.length}{" "}
                  {imports ? "files" : "symbols"}
                </>
              )}
              <small>
                {sim
                  ? "Simulated"
                  : route
                    ? "Reachable calls"
                    : p.errors.length + " parse warnings"}
              </small>
            </div>
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              onInit={init}
              nodesDraggable={false}
              nodesConnectable={false}
              onNodeClick={(_, n) => {
                const i = items.findIndex((s) => s.id === n.id);
                if (i <= last) {
                  go(i);
                  R(true);
                }
              }}
              fitView
              fitViewOptions={{ padding: 0.13, maxZoom: 1.15 }}
              minZoom={0.12}
            >
              <Background gap={20} size={1.1} color="#303540" />
            </ReactFlow>
            <div className="zoom">
              <button title="Zoom out" onClick={() => flow?.zoomOut()}>
                <Minus />
              </button>
              <button title="Zoom in" onClick={() => flow?.zoomIn()}>
                <Plus />
              </button>
              <button title="Fit graph" onClick={fit}>
                <Maximize />
              </button>
            </div>
          </div>
        </article>
        {right && (
          <aside className="inspector">
            <h4>
              Inspector
              <button title="Close inspector" onClick={() => R(false)}>
                <X />
              </button>
            </h4>
            {item ? (
              <>
                <div className="intro">
                  <small className="type">
                    <Box />
                    {sim ? steps[index][2] : item.owner || route?.route || view}
                  </small>
                  <h2>
                    {item.name}
                    {!imports && "()"}
                  </h2>
                  <p>
                    {sim
                      ? failed
                        ? steps[index][8]
                        : mode === 5
                          ? index
                            ? "Trace this value back to " +
                              steps[index - 1][0] +
                              "()."
                            : "The request begins with the HTTP body."
                          : steps[index][[3, 4, 5, 6, 7][mode]]
                      : imports
                        ? "Static import specifiers from this file."
                        : "Static call graph. TypeScript uses compiler signatures. Python, Go and Rust use same-file name candidates. Dynamic calls may be unresolved."}
                  </p>
                </div>
                <button onClick={() => show("Local tutor")}>
                  Ask Ollama ↗
                </button>
                <div className="source">
                  <button
                    title="Toggle entire file"
                    onClick={() => expand(!full)}
                  >
                    <CodeXml />
                    {item.file}:{item.line}
                    <Maximize />
                  </button>
                  <pre>
                    {p.files[item.file]
                      .split("\n")
                      .slice(start - 1, full ? undefined : item.end + 1)
                      .map((l, i) => (
                        <div
                          key={i}
                          className={
                            i + start >= item.line && i + start <= item.end
                              ? "line"
                              : ""
                          }
                        >
                          <em>{i + start}</em>
                          {code(l)}
                        </div>
                      ))}
                  </pre>
                </div>
                {sim && (
                  <>
                    <h4>
                      <Activity />
                      Step data
                    </h4>
                    <div className="io">
                      {["Input", failed ? "Error" : "Output"].map((l, i) => (
                        <details key={l} open>
                          <summary>{l}</summary>
                          <code>
                            {JSON.stringify(
                              i
                                ? failed
                                  ? scenario === 1
                                    ? "409 Conflict"
                                    : "503 Service Unavailable"
                                  : outs[index]
                                : ins[index],
                              null,
                              2,
                            )}
                          </code>
                        </details>
                      ))}
                    </div>
                  </>
                )}
                <h4>Dependencies</h4>
                {(imports
                  ? p.imports
                      .filter((e) => e.file === item.file)
                      .map((e) => e.target)
                  : item.calls
                ).map((c, k) => (
                  <p key={k}>
                    <ArrowRight /> {c}
                  </p>
                ))}
                {!imports && !item.calls.length && (
                  <p>No direct calls found.</p>
                )}
                {sim && <p>{steps[index][8]}</p>}
              </>
            ) : (
              <p>No symbols found. Select Imports to inspect files.</p>
            )}
          </aside>
        )}
      </section>
      {(sim || route) && (
        <footer>
          <div className="controls">
            <button title="Restart" onClick={() => go(0)}>
              <RotateCcw />
            </button>
            <button
              title="Previous"
              disabled={!index}
              onClick={() => go(index - 1)}
            >
              <SkipBack />
            </button>
            <button
              className="play"
              title={playing ? "Pause" : "Play"}
              onClick={run}
            >
              {playing ? <Pause /> : <Play />}
            </button>
            <button
              title="Next"
              disabled={index >= last}
              onClick={() => go(index + 1)}
            >
              <SkipForward />
            </button>
          </div>
          <div className="track">
            <div>
              <strong>
                Step {index + 1} <span>/ {last + 1}</span>
              </strong>
              {route
                ? "Static walkthrough · " + item.name
                : failed
                  ? "Request failed"
                  : steps[index][1]}
            </div>
            <div className="bars">
              {items.slice(0, last + 1).map((s, k) => (
                <button
                  key={k}
                  aria-label={"Step " + (k + 1)}
                  onClick={() => go(k)}
                  className={k <= index ? "filled" : ""}
                />
              ))}
            </div>
          </div>
          <label>
            <select
              aria-label="Speed"
              value={speed}
              onChange={(e) => rate(+e.target.value)}
            >
              {[0.5, 1, 1.5, 2, 4].map((v) => (
                <option key={v} value={v}>
                  {v}×
                </option>
              ))}
            </select>
          </label>
        </footer>
      )}
      {modal && (
        <Dialog
          close={() => show("")}
          className={
            ["Insights", "System design lab"].includes(modal) ? "wide" : ""
          }
        >
          <h4>
            {modal}
            <button title="Close" onClick={() => show("")}>
              <X />
            </button>
          </h4>
          {modal === "Insights" ? (
            <Insights
              data={p}
              first="Health"
              load={load}
              jump={(id) => {
                change("Calls");
                go(p.symbols.findIndex((s) => s.id === id));
                R(true);
                show("");
              }}
            />
          ) : modal === "System design lab" ? (
            <Lab />
          ) : modal === "Local tutor" && item ? (
            <Tutor
              source={p.files[item.file]
                .split("\n")
                .slice(item.line - 1, item.end)
                .join("\n")
                .slice(0, 4000)}
            />
          ) : modal === "Export SVG" ? (
            <>
              <p>
                Includes visible component names and connections. No source
                bodies. Saved locally.
              </p>
              <button onClick={download}>Download SVG</button>
              <button
                disabled={!items.length}
                onClick={() =>
                  story(
                    sim
                      ? "Simulation · " + scenarios[scenario]
                      : "Static · " + (route?.route || view),
                    items
                      .slice(page, Math.min(last + 1, page + 24))
                      .map((s, k) => ({
                        name: s.name,
                        detail: sim
                          ? scenario && k === last
                            ? steps[k][8]
                            : steps[k][3]
                          : s.file +
                            " · line " +
                            s.line +
                            " · " +
                            s.calls.length +
                            " calls",
                      })),
                  )
                }
              >
                Download interactive HTML
              </button>
              <p>
                HTML includes names, file paths and line numbers or simulated
                lesson captions.
              </p>
            </>
          ) : (
            <>
              <button
                onClick={() => {
                  setP(demo);
                  change("Request flow");
                  show("");
                }}
              >
                Booking example
              </button>
              <button
                onClick={() => {
                  setP(initial);
                  change(initial.demo ? "Request flow" : "Calls");
                  show("");
                }}
              >
                Original project
              </button>
              <p>
                Public GitHub · up to 40 tracked JS/TS files. Requests go
                directly to GitHub.
              </p>
              <input
                aria-label="GitHub repository"
                placeholder="owner/repository"
                value={repo}
                onChange={(e) => setRepo(e.target.value)}
              />
              <button
                disabled={!repo || status === "Loading…"}
                onClick={async () => {
                  message("Loading…");
                  try {
                    await load(repo.trim());
                  } catch (e) {
                    message(String(e));
                  }
                }}
              >
                Import GitHub
              </button>
              <span role="status">{status}</span>
              <p>Paste TypeScript or JavaScript for local static analysis.</p>
              <textarea
                value={paste}
                maxLength={30000}
                onChange={(e) => edit(e.target.value)}
              />
              <button
                disabled={!paste.trim()}
                onClick={async () => {
                  const { analyze } =
                    await import("../../packages/analyzer/index");
                  const files = { "snippet.ts": paste };
                  const result = analyze(files);
                  setP({ ...result, files, name: "Snippet", demo: false });
                  change(result.symbols.length ? "Calls" : "Imports");
                  edit("");
                  show("");
                }}
              >
                Analyze code
              </button>
            </>
          )}
        </Dialog>
      )}
    </main>
  );
}
// A modal <dialog>: the browser keeps the page behind it out of reach of the
// keyboard, and close() gives the focus back to the button that opened it. React
// removes the element without closing it, so the cleanup has to do that first.
function Dialog({
  className,
  close,
  children,
}: {
  className: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={className}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      {children}
    </dialog>
  );
}
async function boot() {
  let data = demo;
  if (location.hostname === "127.0.0.1")
    try {
      const r = await fetch("./project.json");
      if (r.ok && r.headers.get("content-type")?.includes("application/json"))
        data = await r.json();
    } catch {
      /* standalone demo */
    }
  createRoot(document.getElementById("root")!).render(<App initial={data} />);
}
boot();
