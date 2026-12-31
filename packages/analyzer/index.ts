import ts from "typescript";
export type Files = Record<string, string>;
export type SymbolInfo = {
  id: string;
  name: string;
  file: string;
  line: number;
  end: number;
  calls: string[];
  owner: string;
  route?: string;
};
export interface Adapter {
  analyze(files: Files): ReturnType<typeof analyze>;
}
export function analyze(files: Files) {
  const sources = new Map(
    Object.entries(files)
      .filter(([f]) => /\.[jt]sx?$/.test(f))
      .map(
        ([f, v]) =>
          [
            "/" + f,
            ts.createSourceFile("/" + f, v, ts.ScriptTarget.Latest, true),
          ] as const,
      ),
  );
  const host: ts.CompilerHost = {
    getSourceFile: (f) => sources.get(f),
    fileExists: (f) => sources.has(f),
    readFile: (f) => sources.get(f)?.text,
    getDefaultLibFileName: () => "",
    getCurrentDirectory: () => "/",
    getCanonicalFileName: (f) => f,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => "\n",
    writeFile: () => {},
  };
  const program = ts.createProgram(
    [...sources.keys()],
    {
      noLib: true,
      noEmit: true,
      allowJs: true,
      experimentalDecorators: true,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      module: ts.ModuleKind.ESNext,
      allowImportingTsExtensions: true,
      target: ts.ScriptTarget.Latest,
      types: [],
    },
    host,
  );
  const checker = program.getTypeChecker();
  const resolved = new Map<string, (string | null)[]>();
  const symbols: SymbolInfo[] = [],
    imports: { file: string; target: string }[] = [],
    errors: string[] = [];
  for (const file of Object.keys(files)) {
    try {
      const sf = sources.get("/" + file);
      if (!sf) continue;
      const decorators = new Map<string, string>();
      for (const stmt of sf.statements) {
        if (
          !ts.isImportDeclaration(stmt) ||
          stmt.moduleSpecifier.getText(sf).slice(1, -1) !== "@nestjs/common"
        )
          continue;
        const bindings = stmt.importClause?.namedBindings;
        if (bindings && ts.isNamedImports(bindings))
          for (const e of bindings.elements)
            decorators.set(e.name.text, e.propertyName?.text ?? e.name.text);
      }
      function annotation(
        node: ts.ClassDeclaration | ts.MethodDeclaration,
        allowed: string[],
      ) {
        for (const dec of ts.getDecorators(node) ?? []) {
          const expr = dec.expression;
          if (!ts.isCallExpression(expr)) continue;
          const kind = decorators.get(expr.expression.getText(sf));
          if (!kind || !allowed.includes(kind)) continue;
          const arg = expr.arguments[0];
          if (!arg || ts.isStringLiteralLike(arg))
            return { kind, path: arg?.text ?? "" };
        }
      }
      if ((sf as any).parseDiagnostics.length) errors.push(file);
      const line = (n: number) => sf.getLineAndCharacterOfPosition(n).line + 1;
      function visit(n: ts.Node) {
        if (ts.isImportDeclaration(n))
          imports.push({
            file,
            target: n.moduleSpecifier.getText(sf).slice(1, -1),
          });
        if (
          (ts.isFunctionDeclaration(n) ||
            ts.isMethodDeclaration(n) ||
            ts.isArrowFunction(n) ||
            ts.isFunctionExpression(n)) &&
          n.body
        ) {
          const owner = ts.isClassDeclaration(n.parent)
            ? n.parent.name?.text || ""
            : "";
          const name =
            n.name?.getText(sf) ||
            (ts.isVariableDeclaration(n.parent)
              ? n.parent.name.getText(sf)
              : "<callback>");
          const calls: string[] = [],
            targets: (string | null)[] = [];
          const id = file + "#" + n.getStart(sf);
          resolved.set(id, targets);
          function walk(x: ts.Node) {
            if (ts.isFunctionLike(x)) return;
            if (ts.isCallExpression(x)) {
              calls.push(x.expression.getText(sf));
              const decl = checker.getResolvedSignature(x)?.declaration;
              targets.push(
                decl
                  ? decl.getSourceFile().fileName.slice(1) +
                      "#" +
                      decl.getStart()
                  : null,
              );
            }
            ts.forEachChild(x, walk);
          }
          walk(n.body);
          const controller =
            ts.isClassDeclaration(n.parent) &&
            annotation(n.parent, ["Controller"]);
          const method =
            ts.isMethodDeclaration(n) &&
            annotation(n, [
              "Get",
              "Post",
              "Put",
              "Patch",
              "Delete",
              "Options",
              "Head",
              "All",
            ]);
          const route =
            controller && method
              ? method.kind.toUpperCase() +
                " /" +
                [controller.path, method.path]
                  .join("/")
                  .split("/")
                  .filter(Boolean)
                  .join("/")
              : undefined;
          symbols.push({
            id: file + "#" + n.getStart(sf),
            file,
            name,
            owner,
            line: line(n.getStart(sf)),
            end: line(n.end),
            calls,
            ...(route ? { route } : {}),
          });
        }
        ts.forEachChild(n, visit);
      }
      visit(sf);
    } catch {
      errors.push(file);
    }
  }
  const ids = new Set(symbols.map((s) => s.id));
  const edges = symbols.flatMap((s) =>
    s.calls.map((call, i) => {
      const to = resolved.get(s.id)?.[i];
      return { from: s.id, call, to: to && ids.has(to) ? to : null };
    }),
  );
  return { symbols, imports, edges, errors };
}
