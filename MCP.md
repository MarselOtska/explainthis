# ExplainThis over MCP

Install the CLI tarball from the GitHub release with Node 24. Use absolute paths to a trusted CLI and the intended project. Choose one client.

```sh
codex mcp add explainthis -- explainthis mcp /absolute/project
claude mcp add --transport stdio explainthis -- explainthis mcp /absolute/project
```

The stdio server takes a static snapshot at startup. Restart it after editing. Ask the client to run `analyze_repository`, then `trace_request` with route `POST /bookings`. Other tools are `explain_symbol`, `explain_file`, `find_callers` and `find_dependencies`. Use IDs from the first tool. The index is scoped to the startup directory and has no write tools.

Names, paths and call expressions can contain private code or malicious strings. Review your client's model sharing settings before enabling it. For a test with no private files use `explainthis mcp --demo`.

[Codex MCP](https://developers.openai.com/codex/mcp/) · [Claude Code MCP](https://code.claude.com/docs/en/mcp)
