---
name: playzip
description: Build, playtest and host multiplayer browser games on Play.zip. Use for a request to make a web game friends can play together, add online multiplayer to a JavaScript or Vite game, simulate players in Chromium, add in-game purchases, or publish a game to a playable URL without creator sign-in.
---

# Play.zip

Deliver the requested game. When the user asks for a public game or a shareable hosted link, take it through testing and publication in the same run. No Play.zip account, creator API key, dashboard, or upfront claim is required. Respect requests for local work, private deployment or a different platform. Games published here are public and can appear in search and playlists.

## Choose a starting point

Read [the short guide](https://play.zip/llms.txt) for a working SDK example. Inspect the existing project before scaffolding. Preserve its game, artwork and build setup.

For a two-player co-op example, the [Gravity Switch guide](https://play.zip/guides/build-a-multiplayer-browser-game) includes a downloadable Vite project and playtest scenario.

For a new project use Node.js 22.18+ and npm, choosing a fresh directory.

```sh
npx --yes @playzip/cli init my-game
cd my-game
npm install
npx playwright install chromium
```

Replace the starter gameplay in `src/main.js`. Give players an objective, clear controls, visible feedback, a win or loss condition and a way to replay. Check the actual layout on the requested devices.

For an existing Vite game install `@playzip/sdk` and add `@playzip/cli` as a dev dependency. Keep the original game loop and move shared rules into the SDK. For one HTML file use the [single-file workflow](https://play.zip/docs/agents/publishing.md#single-html-file).

## Connect players

- Use [netcode](https://play.zip/docs/agents/multiplayer-patterns.md) for continuous movement. Register the host simulation and client at startup. Normalize player input, keep the shared step deterministic and draw from interpolated state. Use the SDK's host, invite or matchmaking flow. Test the effect of a player leaving.
- Set `name` and `players.min` and `players.max` in `p2freestyle.json`. A multiplayer game needs a maximum above one. Declare only supported modes, join behavior and [voice chat](https://play.zip/docs/agents/voice.md).
- For [in-app purchases](https://play.zip/docs/agents/iap.md), use the local store to test cancellation, purchase and ownership. Live sales require the creator to claim the game.

## Check the game

Run these in the project, adjusting player counts to fit. The public starter exposes playtest hooks in development. Preserve them when replacing the gameplay. For an existing netcode game expose the equivalent development hooks, using its actual variable names.

```js
if (import.meta.env.DEV) Object.assign(window, { p2, p2Net: net, p2State: () => game.state });
```

```sh
npx p2freestyle doctor
npx p2freestyle playtest --players 2 --json
npx p2freestyle playtest --players 2 --latency 40 --jitter 10 --loss 1 --seed 7 --json
```

For a repeatable report save the JSON, versions and seed. Report observed latency and lost messages separately from the simulated settings. Use `npx p2freestyle dev --latency 40 --jitter 10 --loss 1` for a playable local preview. Read the steps and warnings. Fix failures and rerun affected checks. Exercise the actual objective from both roles in a browser or a [custom scenario](https://play.zip/docs/agents/playtesting.md). Simulated clients share one browser. Describe remote-device testing only if performed. Use [troubleshooting](https://play.zip/docs/agents/troubleshooting.md) for setup and connection errors.

## Publish and hand off

When publication is in scope, check that the build contains only public game files. Run `npx p2freestyle publish` in the project. Preserve the local deployment state for updates. Never commit or disclose deploy tokens or agent keys. After an ambiguous network failure, check the returned URL and existing deployment before retrying in the same directory. See [publishing](https://play.zip/docs/agents/publishing.md).

Open the returned play URL and verify the build loads. Report the controls, play link and what passed. Only the plain play URL is public. Give the owner the claim link, code and expiration deadline privately. Never include them in a public issue, repository, screenshot or game. If the channel is public, keep the claim details in a private handoff. Multiplayer works before a claim. Online players may need to sign in. Unclaimed games expire.
