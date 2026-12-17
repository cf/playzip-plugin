---
name: playzip
description: Build and playtest multiplayer browser games and share a newly made game with an unlisted Play.zip link. Use for co-op games, JavaScript or Vite multiplayer, simulated players, voice chat and local purchase testing.
---

# Play.zip: Multiplayer Game SDK

Build the requested game and test the actual objective. When the user wants a hosted game or a link for friends, return an unlisted share link. Only a signed-in creator can make the game eligible for listing by claiming it. Anyone with the link can play. Keep local-only work local and respect requests for a different host.

## Build

Inspect an existing project first. Preserve its art and game loop. Use Node.js 22.18+ and npm. The paths below are relative to the installed plugin root. If the client does not expand `${CLAUDE_PLUGIN_ROOT}`, locate the scripts beside this skill. For a manual checkout missing dependencies, run `npm ci --ignore-scripts` at the plugin root. For a new game only, choose a fresh folder and run:

```sh
node "${CLAUDE_PLUGIN_ROOT}/skills/playzip/scripts/init.mjs" my-game
cd my-game
npm ci --ignore-scripts
npx --no-install playwright install chromium
```

Replace the sample gameplay in `src/main.js`. Give players a clear goal, controls, feedback, a win or loss condition and a way to replay. For an existing Vite project, preserve its lockfile and package manager. If missing, add `@playzip/sdk@0.1.0` and the development dependencies `@playzip/cli@0.1.0` and `playwright@1.65.1`. Use the project’s own installed tools. Only install Chromium if needed.

For continuous movement, use the SDK’s netcode with the same step function for the host and predicted client. Keep the shared simulation deterministic. Set the name and players.min and players.max in `p2freestyle.json`. For multiplayer the maximum must exceed one. Declare only supported modes, join behavior and voice chat. Test purchases in the local store. Live sales require ownership.

## Playtest

Keep the starter’s development playtest hooks. For existing projects expose the equivalent hooks only during development. For example, adapt the variable names in `if (import.meta.env.DEV) Object.assign(window, { p2, p2Net: net, p2State: () => game.state });`. Adjust player counts to fit the game.

```sh
npx --no-install p2freestyle doctor
npx --no-install p2freestyle playtest --players 2 --json
npx --no-install p2freestyle playtest --players 2 --latency 40 --jitter 10 --loss 1 --seed 7 --json
```

Exercise both roles, check the layout on the requested devices and test replay. Fix failures and rerun the affected checks. Report simulated clients accurately. They share a browser.

## Share the game by link

Use this command only for the game you just made or updated, when the user requests hosting. Review build scripts, the output folder, game metadata and artwork first. Exclude secrets, personal data, source maps and unrelated files. For a non-Vite game, use a folder containing only the files meant for players. Run this command in the project directory.

```sh
node "${CLAUDE_PLUGIN_ROOT}/skills/playzip/scripts/share.js"
```

This command uses the dedicated unlisted creation endpoint. It saves the deployment locally in `.p2freestyle/game.json`. Keep that file out of version control. Reuse the same command and directory for updates. If the service cannot guarantee unlisted sharing, stop and report the problem. After an interrupted upload check the existing link and saved deployment before retrying. Never fall back to a listed deployment, change visibility or claim the game on the user’s behalf.

Read the JSON privately. Verify `ok` and `unlistedUntilClaimed` are true. Open the plain `url` to check the build loads. Share only that play link with players, alongside controls and a brief test report. Never paste the full JSON, deploy token, claim link or code in public. Give the creator the claim link, code and expiration deadline privately. Anyone with the play link can access the game. Multiplayer works before a claim, though players may need to sign in. The game expires unless claimed. Explain that signing in and claiming makes a live game eligible for public discovery.
