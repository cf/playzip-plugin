# Play.zip: Multiplayer Game SDK

Build and host without sign-in. Claude can make a browser game, test both sides of a match and share a playable link with friends. You can also keep the project entirely local.

## Try it

- Make a two-player puzzle for phones. Give each player a different control, test both roles and send me an unlisted link.
- Add online co-op to my Vite game. Keep my artwork and controls. Test it locally without uploading anything.
- Test my game with two players, 40 ms of simulated latency and 1% packet loss. Tell me what each player saw.

## How it works

Use a coding environment with Node.js 22.18 or later, npm and network access. Claude Code installs the dependencies pinned in this plugin’s lockfile from npm. The starter copies the game template from the installed Play.zip CLI into a new folder. New games use the same locked dependencies. Existing projects keep their own setup. Browser tests use Playwright and may download Chromium. The simulated players share one local browser.

When you request hosting, the included share command runs your game’s build locally. It sends game metadata and file hashes to Play.zip, solves the service’s automated anti-abuse challenge and uploads the game files and artwork directly to Cloudflare storage using signed URLs. Use only files intended for players. Anyone with the unlisted link can play or copy them. Online players may need to sign in.

Claude gives you the play link and a separate private claim link, code and deadline. Keep the hidden project folder `.p2freestyle/` private. It stores the deployment token and claim details for updates. Sharing again from the same project updates the same unlisted game. Unclaimed games expire at the deadline. A signed-in claim makes the game eligible for the public catalog and search. Live sales also require a claim.

## Troubleshooting

- **Missing packages** — Check the Node.js version and npm access. For a manual plugin checkout, run `npm ci --ignore-scripts` at the plugin root before use.
- **Browser unavailable** — Install Chromium with the project’s Playwright and rerun the tests.
- **Sharing refused** — The share command cannot replace a standard or claimed game. Keep the saved deployment file. After a connection failure, check the existing link before retrying.

Email [support@playzip.ai](mailto:support@playzip.ai) for help or security reports. Include the error and Node.js version. Omit claim codes, private links and tokens.

[Documentation](https://play.zip/skill) · [Privacy policy](https://play.zip/privacy) · [Terms of service](https://play.zip/terms)
