# Architecture
```mermaid
flowchart LR
  Files --> Scanner --> Compiler[TypeScript AST]
  Snippet --> Compiler
  Compiler --> Symbols --> Canvas[React Flow]
  Lesson[Booking simulation] --> Canvas
  Canvas --> Inspector
  Canvas --> SVG
```
A symbol ID pairs a relative path with its starting offset. Calls store the original expression and a nullable candidate ID. Imports retain raw specifiers. The simulation indexes eight known functions, with terminal steps for each failure. Playback moves an index without repeating effects. The browser loads the compiler on demand for pasted code.
