# ExplainThis
**See how your code actually works.**

Follow a booking from HTTP input to notification and response. Break the database, try an unavailable room, or step backward through a successful request. Switch teaching levels while keeping the same selection.

![Eight simulated booking steps in ExplainThis](docs/booking.gif)

## Run locally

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

Early preview. Static calls use unique-name candidates. The graph shows 24 nodes per page and the sidebar lists up to 200 filtered results. External imports and ambiguous calls may have no edge. No account, telemetry or AI key. Review [privacy](PRIVACY.md) before sharing.

[Architecture](ARCHITECTURE.md) · [Support](LANGUAGE_SUPPORT.md) · [Testing](TESTING.md) · [Contribute](CONTRIBUTING.md) · [Roadmap](ROADMAP.md) · [Research](docs/research.md) · [Screenshot](docs/explorer.png)

## Contributors

**[Marsel Otska](https://github.com/MarselOtska)** (@MarselOtska) · Project creator and maintainer

Want to contribute? Start with the [contribution guide](CONTRIBUTING.md) or see [everyone who has contributed](https://github.com/MarselOtska/explainthis/graphs/contributors).
