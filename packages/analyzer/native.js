import { registerDynamicLanguage, parse } from "@ast-grep/napi";
import python from "@ast-grep/lang-python";
import go from "@ast-grep/lang-go";
import rust from "@ast-grep/lang-rust";
registerDynamicLanguage({ python, go, rust });
export function native(files, graph) {
  for (const [file, text] of Object.entries(files)) {
    const language = { go: "go", py: "python", rs: "rust" }[
      file.split(".").pop()
    ];
    if (!language) continue;
    const root = parse(language, text).root();
    if (root.find({ rule: { kind: "ERROR" } })) graph.errors.push(file);
    const fn = [
      "function_definition",
      "function_declaration",
      "method_declaration",
      "function_item",
    ];
    const symbols = [];
    function visit(n, owner) {
      if (fn.includes(n.kind())) {
        const r = n.range();
        owner = {
          id: file + "#" + r.start.index,
          file,
          name: n.field("name")?.text() ?? "<anonymous>",
          owner: "",
          line: r.start.line + 1,
          end: r.end.line + 1,
          calls: [],
        };
        symbols.push(owner);
      }
      if (owner && ["call", "call_expression"].includes(n.kind()))
        owner.calls.push(n.field("function")?.text() ?? "?");
      for (const child of n.children()) visit(child, owner);
    }
    visit(root);
    graph.symbols.push(...symbols);
    for (const s of symbols)
      for (const call of s.calls) {
        const m = symbols.filter((t) => t.name === call);
        graph.edges.push({
          from: s.id,
          call,
          to: m.length === 1 ? m[0].id : null,
        });
      }
  }
}
