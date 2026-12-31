#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import ignore from "ignore";
import { analyze } from "../../packages/analyzer/index.ts";
const root = fileURLToPath(new URL("../../", import.meta.url));
const args = process.argv.slice(2),
  mcp = args[0] === "mcp" && args.shift(),
  demo = args.includes("--demo"),
  target = path.resolve(
    demo
      ? root + "examples/nestjs-booking"
      : args.find((a) => !a.startsWith("-")) || ".",
  );
const files = Object.create(null);
let size = 0,
  count = 0;
function scan(p, key = "", rules = [], depth = 0) {
  if (depth > 20 || ++count > 15000 || Object.keys(files).length >= 200) return;
  const stat = fs.lstatSync(p);
  if (
    stat.isSymbolicLink() ||
    /(^\.|node_modules$|^dist$|^build$|secret|credential|token|password|\.config\.|^env\.)/i.test(
      path.basename(p),
    ) ||
    rules.some(([base, r]) => r.ignores(key.slice(base.length)))
  )
    return;
  if (stat.isDirectory()) {
    const ig = path.join(p, ".gitignore");
    if (
      fs.existsSync(ig) &&
      fs.lstatSync(ig).isFile() &&
      fs.statSync(ig).size < 65536
    )
      rules = [...rules, [key, ignore().add(fs.readFileSync(ig, "utf8"))]];
    for (const f of fs.readdirSync(p).sort())
      scan(
        path.join(p, f),
        key + f + (fs.lstatSync(path.join(p, f)).isDirectory() ? "/" : ""),
        rules,
        depth + 1,
      );
  } else if (
    stat.isFile() &&
    /\.(?:[jt]sx?|rs|go|py)$/.test(p) &&
    stat.size < 100000 &&
    size + stat.size < 1500000
  ) {
    size += stat.size;
    files[key || path.basename(p)] = fs.readFileSync(p, "utf8");
  }
}
scan(target);
const data = { files, demo, name: path.basename(target), ...analyze(files) };
if (Object.keys(files).some((f) => /\.(go|py|rs)$/.test(f)))
  (await import("../../packages/analyzer/native.js")).native(files, data);
if (mcp) {
  await (await import("../mcp-server/index.js")).serve(data);
} else if (args.includes("--json")) {
  console.log(JSON.stringify(data));
  process.exit();
}
if (!mcp) {
  console.log(
    Object.keys(files).length,
    "files,",
    data.symbols.length,
    "symbols",
  );
  const dir = root + "apps/web/dist/";
  if (!fs.existsSync(dir + "index.html"))
    throw Error("Run npm run build first");
  const server = http.createServer((req, res) => {
    if (
      req.headers.host !== "127.0.0.1:" + server.address().port ||
      req.headers["sec-fetch-site"] === "cross-site"
    ) {
      res.writeHead(403);
      return res.end();
    }
    res.setHeader("Cache-Control", "no-store");
    const url = req.url.split("?")[0];
    if (url === "/project.json") {
      res.setHeader("Content-Type", "application/json");
      return res.end(JSON.stringify(data));
    }
    const file =
      url === "/"
        ? "index.html"
        : /^\/assets\/[\w.-]+$/.test(url)
          ? url.slice(1)
          : "";
    if (!file || !fs.existsSync(dir + file)) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader(
      "Content-Type",
      file.endsWith(".js")
        ? "text/javascript"
        : file.endsWith(".css")
          ? "text/css"
          : file.endsWith(".woff2")
            ? "font/woff2"
            : "text/html",
    );
    fs.createReadStream(dir + file).pipe(res);
  });
  server.listen(Number(process.env.PORT || 0), "127.0.0.1", () => {
    const url = "http://127.0.0.1:" + server.address().port;
    console.log(url);
    if (!args.includes("--no-open"))
      spawn(
        process.platform === "darwin"
          ? "open"
          : process.platform === "win32"
            ? "explorer"
            : "xdg-open",
        [url],
      ).on("error", () => console.log("Open the URL above"));
  });
}
