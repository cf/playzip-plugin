---
name: playzip
description: Build and playtest multiplayer browser games with Play.zip. Use for browser co-op, online multiplayer, simulated players, voice chat, local purchase testing or sharing a newly created game by unlisted link.
---

# Play.zip: Multiplayer Game SDK

Use the available coding and browser tools to build the requested game. Preserve existing work. Keep local requests local and respect a different host choice. Only share a game the user asked you to create or update and host. Anyone with the link can access it. Only the creator can enable public listing by signing in and claiming the game.

## Build and playtest

For a new game, a single index.html with inline styles and a browser module is enough. The module can import `createPhaseTwoFreestyle` and `netcode` directly from `https://play.zip/sdk/0.1/p2freestyle.js`. An existing project can use its own SDK and build tools. Give players a clear goal, controls, feedback and a way to replay.

- Create the SDK instance once. In a local browser test use the local option set to true. For the hosted game omit that option and let the SDK discover the game from its address.
- For movement, define netcode with initial, join, leave, input and step functions. Normalize input, keep the simulation deterministic and return JSON-compatible state. Register the server with `p2.server(net.server)` and make a client with `net.client(p2)`. Feed controls to the client's input method and draw its renderState each frame.
- Signal readiness with `p2.ready()`. Start hosting from a click with `p2.host()`. Online, offer the returned inviteUrl. In a local test, wait for hosting, then add a simulated player with `p2.local.addPlayer()` and create its client with the same netcode. Use the simulated player's network method to vary latencyMs, jitterMs and loss in percent.
- Exercise both roles, leaving, replay and the objective. Test purchases only in the local store. Report the checks actually performed and distinguish simulated clients from separate devices. Online players may need to sign in.

## Share an unlisted game

Use HTTPS requests from the coding environment. Keep deployment data out of browser code. No creator account or preexisting credentials are needed. If the environment cannot make the requests, report the limitation and provide the local game. Never fall back to public listing, change visibility or claim a game for the user.

Review the final build first. Include only files intended for players. Exclude secrets, source maps, private data and unrelated files. For a single file use the exact UTF-8 bytes of index.html. For a larger game, reference each asset at `/assets/{sha256}.{ext}` using its lowercase hexadecimal SHA-256 digest and lowercase extension. Check size limits with GET /v1/game-limits.

### Requests

Use `https://play.zip` as the API origin. Send JSON with the application/json content type. When a write returns HTTP 428, read the fresh challenge and difficulty from error.pow. For the create_game or deploy challenge, find a nonnegative decimal counter so the SHA-256 digest of the UTF-8 text `{challenge}:{counter}` starts with at least difficulty zero bits. Retry the same request with that text in the P2-Proof-Of-Work header. Do not reuse proofs. Respect rate limits.

1. For a new share, POST /v1/games/anonymous/unlisted with a name of 1 to 80 characters. An example follows.

```json
{"name":"Gravity Duo"}
```

2. Require unlistedUntilClaimed to be true before uploading. Retain the response privately for recovery, including gameId, url, slug, deployToken, claimUrl, claimCode and claimExpiresAt. Keep the record outside the build and excluded from version control. Never print the full response. Use only this game's issued deployToken as a Bearer token for its game API requests to Play.zip. Never request a personal key or access environment credentials.
3. For an authorized update, reuse the same game's deployment. Check GET /v1/games/{gameId} first. Stop if the game is claimed, the record is missing or unlistedUntilClaimed is not true. Never overwrite a standard deployment.
4. POST /v1/games/{gameId}/revisions with the final HTML digest and byte count. Replace both example values. For multiple files, each entry in assets needs sha256, ext without the dot and bytes.

```json
{"html":{"sha256":"HEX_DIGEST","bytes":1234},"assets":[]}
```

5. For each entry in uploads, PUT the matching raw bytes to its signed HTTPS url with its supplied headers. The key containing /r/ takes the HTML. Asset keys end in the asset filename. Send no API credentials to storage. Stop on any unexpected target or upload failure.
6. POST /v1/games/{gameId}/revisions/{revisionId}/commit using the returned revisionId. Match capabilities to the game. A multiplayer maximum must exceed one. Enable voice only if implemented. Include gamePatch to receive the updated game record.

```json
{"gamePatch":{},"capabilities":{"players":{"min":1,"max":2},"joinInProgress":true,"voice":false}}
```

7. Check current and game.unlistedUntilClaimed are true. If the result is ambiguous, inspect the game's hosting.revisionId before retrying. If pageReady is false, the revision is saved and the page may take a moment. Check the plain play URL loads before reporting success.

Give players the plain play URL and controls. Give the creator the claimUrl, claimCode and deadline privately. The deadline is claimExpiresAt in Unix milliseconds. Keep all private details out of public messages, screenshots and repositories. Explain that unclaimed games expire, and a signed-in claim makes a live game eligible for public discovery.
