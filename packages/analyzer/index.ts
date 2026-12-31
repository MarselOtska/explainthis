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
  const symbols: SymbolInfo[] = [],
    imports: { file: string; target: string }[] = [],
    errors: string[] = [];
  for (const [file, source] of Object.entries(files)) {
    try {
      const sf = ts.createSourceFile(
        file,
        source,
        ts.ScriptTarget.Latest,
        true,
      );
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
          const calls: string[] = [];
          function walk(x: ts.Node) {
            if (ts.isFunctionLike(x)) return;
            if (ts.isCallExpression(x)) calls.push(x.expression.getText(sf));
            ts.forEachChild(x, walk);
          }
          walk(n.body);
          const route = ts
            .getDecorators(ts.isMethodDeclaration(n) ? n : (sf as any))
            ?.find((d) => d.getText(sf).startsWith("@Post("));
          const path = owner
            ? n.parent.getText(sf).match(/@Controller\(['"]([^'"]+)/)?.[1]
            : "";
          symbols.push({
            id: file + "#" + n.getStart(sf),
            file,
            name,
            owner,
            line: line(n.getStart(sf)),
            end: line(n.end),
            calls,
            ...(route && path ? { route: "POST /" + path } : {}),
          });
        }
        ts.forEachChild(n, visit);
      }
      visit(sf);
    } catch {
      errors.push(file);
    }
  }
  const names = new Map<string, string | null>();
  for (const s of symbols)
    names.set(
      s.name,
      names.has(s.name) || s.name === "<callback>" ? null : s.id,
    );
  const edges = symbols.flatMap((s) =>
    s.calls.map((call) => {
      return {
        from: s.id,
        call,
        to: names.get(call.split(".").pop()!) ?? null,
      };
    }),
  );
  return { symbols, imports, edges, errors };
}
