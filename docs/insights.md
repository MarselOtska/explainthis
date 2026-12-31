# Exploring a repository

Open **Insights** in the top bar. **Health** lists relative import cycles, dependency counts, known unresolved calls and the functions with the most call expressions. Counts include type imports. **Tour** starts at a recognized route or the function with the most calls, then walks reachable targets once. Click a file reference to inspect it.

**Gallery** provides public examples and generates deep links. **History** opens a graph at one of the latest twelve commits. **Review PR** accepts a standard public GitHub pull request URL. It compares base and head snapshots, shows additions and deletions, and groups potentially affected importers by distance from changed files. Select Base or Head to open that revision. This estimates possible impact, not runtime breakage. GitHub can deny access to deleted forks or rate-limit requests. Each snapshot samples at most 40 eligible JS/TS files and 1 MB. The changes list covers the first 100 files.

## Measured traces

**Traces** opens a real capture of three local HTTP requests. Run `npm run record` to replace it with a new recording from the bundled NestJS example. This opt-in script starts a temporary loopback server and records HTTP middleware and selected provider methods. It never instruments imported projects. Source calls that lack a span will not appear.

Open a local OpenTelemetry JSON file with resourceSpans → scopeSpans → spans. Include 32-digit hexadecimal trace IDs, 16-digit hexadecimal span IDs, span names and decimal strings for startTimeUnixNano and endTimeUnixNano. Optional parentSpanId and status.code associate parent spans and errors. Limit 5 MB and 2,000 spans. Data stays in memory until the panel closes. Uploaded traces are user-provided evidence, without authenticity checks. Replay shows start order at reading speed. Close and reopen Traces to restore the bundled data.

## Architecture artifacts

Add this workflow to a repository that opts in. Use a reviewed commit SHA instead of a moving branch. The action installs its own locked dependencies with lifecycle scripts disabled and analyzes checked-out code as data. It requires a Linux runner and does not commit changes.

```yaml
name: Architecture
on:
  push:
    paths: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx']
permissions:
  contents: read
jobs:
  diagram:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - uses: MarselOtska/explainthis@v0.3.0
```

The artifact contains architecture.json with paths, links and cycle information, and architecture.svg with up to 60 imports. Review paths for sensitivity before sharing. For local output run `node scripts/report.mjs ./src ./report`.

## System design and stories

Choose **System design lab** in the sidebar. Drag components, connect ports and change load or failure settings. The model estimates steady-state rates and service times on acyclic graphs. It does not simulate durable queues, recovery over time, billing or vendor-specific protocols.

Choose **Export → Download interactive HTML** to share a local presentation with timed playback and captions. This format includes names and paths or demo descriptions, without source bodies. Screen recording and video encoding are separate.
