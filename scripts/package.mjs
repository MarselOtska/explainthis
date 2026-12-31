import fs from "node:fs";
import ts from "typescript";
import { execFileSync } from "node:child_process";
const out = "release/package/";
fs.rmSync(out, { force: true, recursive: true });
fs.mkdirSync(out, { recursive: true });
const { dependencies, version } = JSON.parse(fs.readFileSync("package.json"));
for (const path of [
  "apps/cli/index.js",
  "apps/mcp-server/index.js",
  "packages/analyzer/native.js",
  "packages/analyzer/index.ts",
  "packages/analyzer/trace.ts",
]) {
  const dst = out + path.replace(/\.ts$/, ".js");
  fs.mkdirSync(dst.slice(0, dst.lastIndexOf("/")), { recursive: true });
  let text = fs.readFileSync(path, "utf8");
  if (path.endsWith(".ts"))
    text = ts.transpileModule(text, {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText;
  fs.writeFileSync(
    dst,
    text
      .replaceAll('/index.ts"', '/index.js"')
      .replaceAll('/trace.ts"', '/trace.js"')
      .replaceAll("/trace.ts'", "/trace.js'"),
  );
}
for (const f of [
  "apps/web/dist",
  "examples/nestjs-booking",
  "LICENSE",
  "README.md",
  "PRIVACY.md",
])
  fs.cpSync(f, out + f, { recursive: true });
fs.writeFileSync(
  out + "package.json",
  JSON.stringify(
    {
      name: "explainthis",
      version,
      license: "MIT",
      type: "module",
      engines: { node: ">=24" },
      bin: { explainthis: "apps/cli/index.js" },
      repository: "github:MarselOtska/explainthis",
      dependencies: Object.fromEntries(
        Object.entries(dependencies).filter(
          ([k]) =>
            [
              "typescript",
              "ignore",
              "zod",
              "@modelcontextprotocol/sdk",
            ].includes(k) || k.startsWith("@ast-grep/"),
        ),
      ),
    },
    null,
    2,
  ),
);
execFileSync(
  process.execPath,
  [process.env.npm_execpath, "pack", "--silent", "--pack-destination", ".."],
  { cwd: out, stdio: "inherit" },
);
