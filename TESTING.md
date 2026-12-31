# Testing

Run npm run build, npm run check, npm run lint and npm test. With Chrome installed, start PORT=4728 node apps/cli/index.js --demo --no-open and run node tests/browser.mjs in another terminal. Regenerate the GIF with node tests/story.mjs and FFmpeg. CI covers build and core checks only.

Run node tests/mcp.mjs to test the stdio server. Run npm run package after building, then install release/explainthis-0.3.0.tgz into a clean prefix. Run the installed CLI with PORT=4730 and --demo --no-open. Run node tests/release.mjs for the public GitHub import, static route, standalone HTML, lab and mock Ollama tests. The release test requires Chrome and internet access.

Run node tests/insights.mjs http://127.0.0.1:4730/ to exercise a live public PR, history, deep links, trace selection and lab controls. Use npm run benchmark for synthetic performance checks.
