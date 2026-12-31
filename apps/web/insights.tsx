import React, { useEffect, useState } from "react";
import { health, affected, spans } from "../../packages/insights/index";
import { trace } from "../../packages/analyzer/trace";
import type { analyze, Files } from "../../packages/analyzer/index";
import recording from "./recording.json";
import { github } from "./extras";
type Data = ReturnType<typeof analyze> & {
  files: Files;
  name: string;
  demo: boolean;
};
const tabs = ["Health", "Review PR", "History", "Traces", "Tour", "Gallery"];
const valid = (v: string) =>
  /^[a-z0-9-]+\/[\w.-]+$/i.test(v) && ![".", ".."].includes(v.split("/")[1]);
async function api(repo: string, path: string) {
  if (!valid(repo)) throw Error("Use owner/repository");
  const r = await fetch("https://api.github.com/repos/" + repo + path, {
    credentials: "omit",
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok)
    throw Error(
      "GitHub returned " + r.status + ". Check the public URL and rate limits.",
    );
  return r.json();
}
export function Insights({
  data,
  jump,
  load,
  first,
}: {
  data: Data;
  jump: (id: string) => void;
  load: (repo: string, sha?: string) => Promise<void>;
  first: string;
}) {
  const [tab, T] = useState(first),
    [repo, R] = useState(
      valid(data.name) ? data.name : "MarselOtska/explainthis",
    ),
    [pr, P] = useState(""),
    [msg, M] = useState(""),
    [history, H] = useState<any[]>([]),
    [diff, D] = useState<any>(),
    [step, S] = useState(0);
  const files = Object.keys(data.files),
    report = health(data, files);
  const entry = data.symbols.find((s) => s.route) ?? report.hotspots[0];
  const tour = entry ? trace(data, entry.id) : [];
  const current = tour[step];
  async function run(fn: () => Promise<void>) {
    M("Loading…");
    try {
      await fn();
      M("");
    } catch (e) {
      M(String(e));
    }
  }
  async function review() {
    const match = pr
      .trim()
      .match(/^(?:https:\/\/github.com\/)?([\w-]+\/[\w.-]+)\/pull\/(\d+)\/?$/);
    if (!match) throw Error("Paste a public GitHub pull request URL.");
    const [, name, n] = match;
    const [meta, changes] = await Promise.all([
      api(name, "/pulls/" + n),
      api(name, "/pulls/" + n + "/files?per_page=100"),
    ]);
    const { analyze } = await import("../../packages/analyzer/index");
    const snapshots = await Promise.all(
      [meta.base, meta.head].map(async (rev, i) => {
        const files = await github(rev.repo?.full_name ?? name, rev.sha);
        const graph = analyze(files);
        const changed = changes
          .map((c: any) =>
            i ? c.filename : (c.previous_filename ?? c.filename),
          )
          .filter((f: string) => Object.hasOwn(files, f));
        return {
          layers: affected(graph, Object.keys(files), changed),
          count: Object.keys(files).length,
          sha: rev.sha,
          repo: rev.repo?.full_name ?? name,
        };
      }),
    );
    D({ title: meta.title, changes, total: meta.changed_files, snapshots });
  }
  return (
    <>
      <nav>
        {tabs.map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => {
              T(t);
              M("");
            }}
          >
            {t}
          </button>
        ))}
      </nav>
      {tab === "Health" && (
        <>
          <h2>Architecture health</h2>
          <p>
            {files.length} files · {data.symbols.length} symbols ·{" "}
            {report.unresolved} unresolved calls
          </p>
          <h4>Import cycles · {report.cycles.length}</h4>
          {report.cycles.map((c, i) => (
            <p key={i}>{c.join(" → ")}</p>
          ))}
          <p>Relative imports only. Type-only imports can appear in cycles.</p>
          <h4>Most local dependencies</h4>
          {report.fanout.slice(0, 5).map((f) => (
            <div className="metric" key={f.file}>
              <span>{f.file}</span>
              <meter
                min={0}
                max={Math.max(1, report.fanout[0].count)}
                value={f.count}
              />
              {f.count}
            </div>
          ))}
          <h4>Functions with the most calls</h4>
          {report.hotspots.slice(0, 6).map((s) => (
            <button key={s.id} onClick={() => jump(s.id)}>
              {s.name} · {s.calls.length} calls · {s.lines} lines
            </button>
          ))}
          <p>
            Counts describe the loaded subset. They are review prompts, not
            complexity scores.
          </p>
        </>
      )}
      {tab === "Review PR" && (
        <>
          <h2>Pull request impact</h2>
          <input
            aria-label="Pull request URL"
            placeholder="https://github.com/owner/repo/pull/42"
            value={pr}
            onChange={(e) => P(e.target.value)}
          />
          <button
            disabled={msg === "Loading…"}
            onClick={() => {
              D(undefined);
              run(review);
            }}
          >
            Compare revisions
          </button>
          <p>
            Reads up to 100 changed files and 40 public JS/TS files per
            revision. Potential impact follows relative imports.
          </p>
          {diff && (
            <>
              <h3>{diff.title}</h3>
              {diff.snapshots.map((s: any, i: number) => (
                <section key={i}>
                  <button onClick={() => run(() => load(s.repo, s.sha))}>
                    {i ? "Head" : "Base"} · {s.sha.slice(0, 7)} · {s.count}{" "}
                    files ↗
                  </button>
                  {s.layers.map((l: string[], j: number) => (
                    <p key={j}>
                      <b>{j ? "↳ Importers · " + j : "Changed in sample"}</b>{" "}
                      {l.join(", ") || "None"}
                    </p>
                  ))}
                </section>
              ))}
              <h4>
                Files · {diff.changes.length} of {diff.total}
              </h4>
              {diff.changes.map((c: any) => (
                <p key={c.filename}>
                  {c.filename} <b>+{c.additions}</b> −{c.deletions}
                </p>
              ))}
            </>
          )}
        </>
      )}
      {tab === "History" && (
        <>
          <h2>Explore a revision</h2>
          <input
            aria-label="History repository"
            value={repo}
            onChange={(e) => {
              R(e.target.value);
              H([]);
            }}
          />
          <button
            onClick={() =>
              run(async () => H(await api(repo, "/commits?per_page=12")))
            }
          >
            Load recent commits
          </button>
          <p>
            Select a commit to open its static graph. Up to 40 JS/TS files per
            snapshot.
          </p>
          {history.map((c) => (
            <button key={c.sha} onClick={() => run(() => load(repo, c.sha))}>
              {c.sha.slice(0, 7)} · {c.commit.message.split("\n")[0]}
            </button>
          ))}
        </>
      )}
      {tab === "Traces" && <Traces />}
      {tab === "Tour" && (
        <>
          <h2>Guided code tour</h2>
          {current ? (
            <>
              <p>
                Static reachability · {step + 1} of {tour.length}
              </p>
              <h3>
                {current.owner} {current.name}()
              </h3>
              <button onClick={() => jump(current.id)}>
                {current.file}:{current.line} ↗
              </button>
              <p>
                {current.route ? "Start at " + current.route + ". " : ""}
                {current.calls.length
                  ? "Look for the handoff to " + current.calls.join(", ") + "."
                  : "No nested call expression was found in this body."}
              </p>
              <p>
                Which input could cause this function to fail? Check the
                implementation before continuing.
              </p>
              <button disabled={!step} onClick={() => S(step - 1)}>
                Back
              </button>
              <button
                disabled={step === tour.length - 1}
                onClick={() => S(step + 1)}
              >
                Continue
              </button>
            </>
          ) : (
            <p>No functions found.</p>
          )}
        </>
      )}
      {tab === "Gallery" && (
        <>
          <h2>Explore public code</h2>
          <p>Load a public snapshot from GitHub. No repository code runs.</p>
          {[
            "MarselOtska/explainthis",
            "sindresorhus/p-limit",
            "sindresorhus/yocto-queue",
          ].map((n) => (
            <button key={n} onClick={() => run(() => load(n))}>
              {n} ↗
            </button>
          ))}
          <h4>Share a repository link</h4>
          <input
            aria-label="Link repository"
            value={repo}
            onChange={(e) => R(e.target.value)}
          />
          {valid(repo) && (
            <a href={"?repo=" + repo}>
              https://marselotska.github.io/explainthis/?repo={repo}
            </a>
          )}
        </>
      )}
      <p role="status">{msg}</p>
    </>
  );
}
function Traces() {
  const [list, L] = useState(() => spans(recording)),
    [index, I] = useState(0),
    [step, S] = useState(0),
    [error, E] = useState(""),
    [source, A] = useState("Recorded NestJS booking demo"),
    [playing, play] = useState(false);
  const ids = [...new Set(list.map((s) => s.traceId))],
    rows = list.filter((s) => s.traceId === ids[index]),
    start = rows[0].start,
    total = Math.max(1, ...rows.map((s) => Number(s.end - start))),
    active = rows[step];
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      if (step + 1 >= rows.length) play(false);
      else S(step + 1);
    }, 1300);
    return () => clearTimeout(t);
  }, [step, playing, rows.length]);
  return (
    <>
      <h2>Observed spans</h2>
      <p>{source} · OpenTelemetry · milliseconds</p>
      <label>
        Open OTLP JSON
        <input
          type="file"
          accept=".json"
          onChange={async (e) => {
            try {
              const file = e.target.files?.[0];
              if (!file) return;
              if (file.size > 5000000) throw Error("Maximum 5 MB");
              const rows = spans(JSON.parse(await file.text()));
              play(false);
              I(0);
              S(0);
              L(rows);
              A("Imported · " + file.name);
              E("");
            } catch (e) {
              E(String(e));
            }
          }}
        />
      </label>
      <p role="alert">{error}</p>
      <select
        aria-label="Recorded request"
        value={index}
        onChange={(e) => {
          play(false);
          I(+e.target.value);
          S(0);
        }}
      >
        {ids.map((id, i) => (
          <option value={i} key={id}>
            Trace {i + 1} · {id.slice(0, 8)} ·{" "}
            {list.some((s) => s.traceId === id && s.error)
              ? "Error"
              : "No error reported"}
          </option>
        ))}
      </select>
      <button
        onClick={() => {
          if (step === rows.length - 1) S(0);
          play(!playing);
        }}
      >
        {playing ? "Pause" : "Replay"}
      </button>
      {rows.map((s, i) => (
        <button
          className="spanrow"
          key={s.id}
          aria-pressed={i === step}
          onClick={() => {
            play(false);
            S(i);
          }}
        >
          <span>
            {s.name} {s.error ? " · Error" : ""}
          </span>
          <b>{s.ms.toFixed(3)} ms</b>
          <i
            style={{
              left: (100 * Number(s.start - start)) / total + "%",
              width: (100 * Number(s.end - s.start)) / total + "%",
            }}
          />
        </button>
      ))}
      <p>
        {active.name} · parent{" "}
        {rows.find((s) => s.id === active.parent)?.name ??
          (active.parent ? "outside capture" : "root")}{" "}
        · +{(Number(active.start - start) / 1e6).toFixed(3)} ms
      </p>
      <p>
        Spans are sorted by start time. Durations overlap. Replay uses a fixed
        reading speed and never repeats side effects.
      </p>
    </>
  );
}
