# Play.zip for Claude

Build a multiplayer browser game, test both sides of a match, and give friends an unlisted play link. Claude can finish the game and share it before the creator signs in.

> Make a two-player co-op puzzle for phones. Give each player a different control. Test both roles and send me an unlisted play link. Keep the claim details private.

## How sharing works

The [skill](skills/playzip/SKILL.md) uses Play.zip’s dedicated share command. It builds the game locally and uploads the game files directly to storage. The server assigns a random address. Anyone with the link can play, so keep sensitive information out of the build.

Until the creator signs in and claims the game, it stays out of the public catalog, search, recommendations, playlists and sitemap. The link works for multiplayer. Online players may need to sign in. Claiming makes a live game eligible for listing at the same address. Unclaimed games expire at the deadline in the private handoff. Live sales require a claim.

The command refuses to overwrite a standard or claimed deployment. Repeating it in the same project updates the unlisted game. It requires Node.js 22.18+, npm and network access. Local browser tests need Chromium.
