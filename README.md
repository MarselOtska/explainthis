<img src="docs/logo.svg" width="56" alt="">

# ExplainThis

[![Verify](https://github.com/MarselOtska/explainthis/actions/workflows/test.yml/badge.svg)](https://github.com/MarselOtska/explainthis/actions/workflows/test.yml)
[![Release](https://img.shields.io/github/v/release/MarselOtska/explainthis)](https://github.com/MarselOtska/explainthis/releases)
[![License](https://img.shields.io/badge/license-MIT-a3e635)](LICENSE)

[Open the interactive demo](https://marselotska.github.io/explainthis/) · [Get the CLI and VSIX](https://github.com/MarselOtska/explainthis/releases/latest) · [Discussions](https://github.com/MarselOtska/explainthis/discussions)

**See how your code actually works.**

Follow a booking from HTTP input to notification and response. Break the database, try an unavailable room, or step backward through a successful request. Switch teaching levels while keeping the same selection.

![Eight simulated booking steps in ExplainThis](docs/booking.gif)

## New in 0.3

**[Try a public repository](https://marselotska.github.io/explainthis/?repo=sindresorhus/p-limit)** · [Insights guide](docs/insights.md) · [Benchmark](BENCHMARKS.md)

Open **Insights** to review import cycles, walk a guided tour, compare a public pull request, explore commits or replay measured OpenTelemetry spans. The trace viewer includes three recorded booking requests and accepts local OTLP JSON.

Add an architecture link to your README by replacing `owner/repository` below.

```md
[Explore architecture with ExplainThis](https://marselotska.github.io/explainthis/?repo=owner/repository)
```

The link fetches a public source sample from GitHub on open. For private projects use the CLI.

## Explore your project

With Node 24, install the release tarball directly from GitHub.

```sh
npm install -g https://github.com/MarselOtska/explainthis/releases/download/v0.3.0/explainthis-0.3.0.tgz
explainthis .
```

Select a **Static** route in the graph menu to walk through reachable calls. Switch to **Request flow** in the bundled demo for a scripted lesson. Choose **Open code** to import a public GitHub repository or paste a function. Export HTML to share a navigable explanation without source bodies.

[Connect Claude Code or Codex](MCP.md) · [Install the VS Code launcher](apps/vscode/README.md) · [Language coverage](LANGUAGE_SUPPORT.md)

The system design lab estimates queue growth and worker utilization. **Ask Ollama** sends selected code to a local model only on request. Use the local CLI for this feature, as browser origin restrictions can block requests from the hosted demo.

## Run locally from source

Use Node.js 24 and npm from the repository root.

```sh
npm ci --ignore-scripts && npm start
```

After the first build, explore your own project offline.

```sh
node apps/cli/index.js ./src
node apps/cli/index.js ./src/app.ts --json
npm run dev
```

The first command opens a loopback server. Substitute your own path. JSON includes source text. The development command launches the bundled example. Choose **Open code** to analyze a snippet. Use **Calls** or **Imports** for static relationships. Arrow keys step through the lesson and Space toggles playback when focus is on the page body.

## Try the actual API

```sh
npx --no-install tsx examples/nestjs-booking/main.ts
curl -i http://127.0.0.1:3001/bookings -H 'Content-Type: application/json' -d '{"room":"101","nights":2}'
```

Room 101 returns a $240 booking, 204 returns conflict, and 503 triggers a simulated outage. Storage and notifications live in process memory. The visual lesson is scripted independently of this server. It shows step handoffs, including the controller forwarding input, without measuring runtime.

## Scope

Early preview. TypeScript and JavaScript calls use compiler signatures. Experimental Python, Go and Rust support uses same-file name candidates. The graph shows 24 nodes per page and the sidebar lists up to 200 filtered results. External imports and ambiguous calls may have no edge. No account, telemetry or AI key. Review [privacy](PRIVACY.md) before sharing.

[Architecture](ARCHITECTURE.md) · [Support](LANGUAGE_SUPPORT.md) · [Testing](TESTING.md) · [Contribute](CONTRIBUTING.md) · [Roadmap](ROADMAP.md) · [Research](docs/research.md) · [Screenshot](docs/explorer.png)

## Contributors

**[Marsel Otska](https://github.com/MarselOtska)** (@MarselOtska) · Project creator and maintainer

Want to contribute? Start with the [contribution guide](CONTRIBUTING.md) or see [everyone who has contributed](https://github.com/MarselOtska/explainthis/graphs/contributors).
