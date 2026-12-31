# Language support

|Input|Evidence|Limits|
|---|---|---|
|TypeScript and JavaScript|In-memory TypeScript program, resolved signatures, relative imports, aliases and barrels|No tsconfig path mapping, installed declarations or dynamic dispatch guarantee. Overloads may remain unresolved.|
|NestJS|Named decorator imports from @nestjs/common, literal controller and HTTP method paths, typed service calls|Global prefixes, custom decorators, dynamic routes, guard execution and runtime provider tokens are outside the graph.|
|Python, Go, Rust|CLI Tree-sitter adapters via ast-grep, syntax ranges and same-file unique function name candidates|Experimental. No type resolution, packages, receiver dispatch or import graph. Prebuilt native binaries required.|

Request traversal visits reachable targets depth first once. It does not evaluate conditions or reconstruct time. Callbacks that are scheduled indirectly may be absent. The scripted lesson is independent. TSX and JSX are parsed without component semantics.
