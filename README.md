# Play.zip: Multiplayer Game SDK

Build and host without sign-in. Ask Claude to make a browser game, test a match and give you a link to play with friends. You can also keep the project local.

## Try it

- Make a two-player puzzle for phones. Give each player a different control, test both roles and send me an unlisted link.
- Add online co-op to my browser game. Keep my artwork and controls. Test it locally without uploading anything.
- Test my game with two players, 40 ms of simulated latency and 1% packet loss. Tell me what each player saw.

## What happens

This plugin contains written instructions and an icon. It installs no software and runs nothing at installation. Claude uses the coding, browser and network tools available in your environment. A new game can be a single HTML file that loads the multiplayer SDK from Play.zip. Local matches can use simulated players in one browser.

When you ask for hosting, Claude checks the build, sends the game title, settings and file hashes to Play.zip, completes a short automated anti-abuse challenge and uploads the playable files directly to Cloudflare storage over HTTPS. Only include content you want players to receive. Anyone with the unlisted link can play or copy the game. Online players may need to sign in.

Play.zip issues a deployment token for that game. Keep the private project record, claim link, code and deadline out of the game and source control. Share only the play link with friends. The game stays out of search and the public catalog until you sign in and claim it. Unclaimed games expire at the stated deadline. Live sales require a claim.

## Troubleshooting

- **The game opens blank.** Check the browser console, the SDK connection and the paths to the game assets.
- **A second player cannot join.** Check the player limit and whether a match has already started. Local simulations do not support online invite links.
- **Sharing stopped.** Check network access to Play.zip and the storage upload host. After an interrupted upload, check the existing link before retrying. Never switch to a listed release to work around an error.

For help or security reports, contact [Play.zip support](https://play.zip/skill#support). Include the error message and browser version. Omit claim codes, private links and tokens.

[Privacy policy](https://play.zip/privacy) · [Terms of service](https://play.zip/terms)
