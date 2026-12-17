#!/usr/bin/env node

// ../protocol/src/limits.ts
var DEFAULT_SERVER = "https://play.zip";
var MAX_PAYLOAD_BYTES = 64 * 1024;
var MAX_BUFFERED_BYTES = 1024 * 1024;
var MAX_PLAYERS = 16;
var ROOM_CODE = /^[A-HJ-NP-Z2-9]{8}$/;
var RELAY_LIMITS = {
  messagesPerSecond: 240,
  bytesPerSecond: 2 * 1024 * 1024,
  controlsPerSecond: 30,
  signalsPerSecond: 64,
  connectionsPerUser: 8,
  authTimeoutMs: 5e3
};

// ../protocol/src/ids.ts
import { z } from "zod";

// ../protocol/src/modes.ts
var MODE_NAME_MAX = 32;
var MODE_ID_PATTERN = /^(?=.{1,32}$)[a-z0-9]+(?:-[a-z0-9]+)*$/;
function modeId(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function modeInfo(mode) {
  if (typeof mode === "string") {
    const name2 = mode.trim();
    return { id: modeId(name2), name: name2, players: null };
  }
  const name = mode.name.trim();
  return { id: mode.id ?? modeId(name), name, players: mode.players ?? null };
}
function gameModes(capabilities) {
  return (capabilities.modes ?? []).map(modeInfo);
}

// ../protocol/src/ids.ts
var roomCode = z.string().regex(ROOM_CODE);
var buildId = z.string().regex(/^[A-Za-z0-9._-]{1,64}$/);
var GAME_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
var gameId = z.string().regex(GAME_ID_PATTERN, { error: "must be a game ID (a lowercase UUID assigned by the server)" });
var userId = z.uuid();
var visibility = z.enum(["public", "private"]);
var queue = z.string().regex(/^[A-Za-z0-9._-]{1,32}$/);
var modeIdSchema = z.string().regex(MODE_ID_PATTERN, { error: `must be a mode ID: the mode's name in lowercase, with dashes (e.g. "free-for-all")` });
var maxPlayers = z.number().int().min(2).max(MAX_PLAYERS);

// ../protocol/src/api.ts
import { z as z3 } from "zod";

// ../protocol/src/pow.ts
import { z as z2 } from "zod";
var POW_HEADER = "P2-Proof-Of-Work";
var POW_HEADER_MAX_LENGTH = 512;
var POW_MAX_DIFFICULTY = 40;
var PowPurpose = z2.enum(["create_game", "sign_in", "register", "deploy"]);
var PowChallenge = z2.object({
  algorithm: z2.literal("sha256"),
  /** Opaque; hash `${challenge}:${counter}`. */
  challenge: z2.string().min(1).max(POW_HEADER_MAX_LENGTH - 24),
  /** Leading zero bits the hash needs (expected work: 2^difficulty hashes). */
  difficulty: z2.number().int().min(0).max(POW_MAX_DIFFICULTY),
  purpose: PowPurpose,
  /** Epoch ms; the solution must reach the server before then. */
  expiresAt: z2.number().int()
});
var PowChallengeRequest = z2.object({
  purpose: PowPurpose,
  subject: z2.string().max(320).optional()
});

// ../protocol/src/api.ts
var ErrorCode = z3.enum([
  "bad_request",
  "unauthorized",
  "forbidden",
  "not_found",
  "conflict",
  "rate_limited",
  "invalid_grant",
  "origin_not_allowed",
  "room_full",
  "room_closed",
  "not_invited",
  "blocked",
  "banned",
  "game_not_found",
  "internal",
  /** 403: multiplayer only works on the game's Phase Two hosted origin. */
  "multiplayer_requires_phase_two_hosting",
  /** 409: retry; the host is between sessions. */
  "host_reconnecting",
  /** Match results (POST /v1/matches/{id}/result): 403 only the match's host reports. */
  "not_host",
  /** 409: this match's result was already reported (once per match). */
  "already_reported",
  /** 400: the result breaks a rule (match-results.ts). */
  "invalid_result",
  /** 409: the match ended (or is not running). */
  "match_ended",
  /** 409: the room (or lobby match) runs a different build of the game (on Phase Two hosting, a different revision). */
  "build_mismatch",
  /** 403: the host kicked you from this room (GET /v1/rooms/{code}/state). */
  "kicked",
  /** 428: this request needs a proof of work: solve error.pow and send it again (pow.ts). */
  "pow_required",
  /** 428: the proof's challenge expired: solve the new error.pow and send it again. */
  "pow_expired",
  /** 400: the proof is malformed, wrong or already used. */
  "pow_invalid",
  // ---------- PhaseBucks and items (store.ts; new-iap-proposal/Backend/Schema-and-API.md section 6) ----------
  /** 402: not enough PhaseBucks (the message says how many are missing). */
  "insufficient_funds",
  /** 409: the player already owns this item. */
  "already_owned",
  /** 404: unknown, draft, retired or blocked item, unpublished game, or banned creator. */
  "product_unavailable",
  /** 409: the item's price is not the one the player confirmed. */
  "price_changed",
  /** 409: creators cannot buy their own items (test-grant them). */
  "own_product",
  /** 409: the same idempotency key was used for a different request. */
  "idempotency_conflict",
  /** 403: the wallet is frozen (fraud review or chargeback ban). */
  "wallet_frozen",
  /** 503: no payment provider is configured ("coming soon"). */
  "payments_unavailable",
  /** 409: cash-out is "coming soon". */
  "payouts_unavailable",
  "payout_rate_invalid",
  /** 404: no such code (also malformed, or a wrong check character). */
  "code_invalid",
  /** 410: expired, not yet valid, or revoked. */
  "code_expired",
  /** 409: the code has no uses left. */
  "code_used",
  /** 409: the player reached this offer's per-player limit. */
  "code_limit",
  /** 403: the caller (or the other player) holds no ticket for that room. */
  "not_in_room",
  /** 409: a fraud flag's previewDigest no longer matches its effects: dry-run again. */
  "preview_stale",
  /** 409: an item's slug or scope cannot change once anyone owned it. */
  "slug_frozen",
  /** 409: an owned item cannot be deleted (retire it). */
  "product_owned",
  /** 409: 500 items per game, 2,000 per creator. */
  "product_limit",
  /** 409: an administrator blocked the item. */
  "product_blocked",
  /** 403: claim the game before selling items. */
  "game_unclaimed",
  /** 409: a game whose items were ever owned cannot be deleted (unpublish it). */
  "game_has_sales"
]);
var ApiErrorBody = z3.object({
  error: z3.object({
    code: ErrorCode,
    message: z3.string(),
    /** pow_required and pow_expired: the challenge to solve before sending the request again. */
    pow: PowChallenge.optional()
  })
});
var PublicUser = z3.object({
  id: userId,
  phaseId: z3.string(),
  displayName: z3.string().nullable(),
  avatarUrl: z3.string().nullable(),
  /** Shown as [TAG] before the phase ID. */
  clanTag: z3.string().nullable(),
  /** Phase level (docs/PLATFORM.md section 7). */
  level: z3.number().int()
});
var ResolvedGame = z3.object({
  id: gameId,
  /** False while the game has no owner (the SDK offers "claim"). */
  claimed: z3.boolean(),
  /** False until the game's first successful publish to hosting. */
  uploaded: z3.boolean()
});
var GameInfoResponse = z3.object({
  mode: z3.enum(["production", "development"]),
  game: ResolvedGame.extend({
    /**
     * Whether multiplayer works from the request's Origin: the game's hosted origin
     * https://{slug}.{gameHostDomain} of a published game, or (in development) a loopback origin.
     * Elsewhere, room requests answer 403 multiplayer_requires_phase_two_hosting.
     */
    multiplayer: z3.boolean()
  })
});
var EmbedGrantRequest = z3.object({ gameId });
var EmbedProfileSchema = z3.object({
  userId,
  phaseId: z3.string(),
  displayName: z3.string().nullable(),
  avatarUrl: z3.string().nullable(),
  clanTag: z3.string().nullable(),
  level: z3.number().int()
});
var EmbedGrantResponse = z3.object({ profile: EmbedProfileSchema });
var DevSessionRequest = z3.object({
  game_id: gameId,
  player_id: z3.string().regex(/^[A-Za-z0-9_-]{1,32}$/)
});
var DevSessionResponse = z3.object({
  credential: z3.string(),
  expiresAt: z3.number().int(),
  user: PublicUser
});
var JoinRoomRequest = z3.object({ buildId, invite: z3.string().max(128).optional() });
var inviteToken = z3.string().regex(/^[A-Za-z0-9_-]{43}$/);
var JoinInviteRequest = z3.object({ buildId });
var CreateInviteRequest = z3.object({
  roomCode,
  /** Path on the game origin the landing page returns to (default '/'). */
  returnPath: z3.string().startsWith("/").max(512).optional()
});
var Invite = z3.object({
  /** For DELETE /v1/invites/{id}. */
  id: z3.uuid(),
  /** Landing page on the API origin; it signs the player in and sends them to the game. */
  url: z3.url(),
  /** Epoch milliseconds. */
  expiresAt: z3.number().int()
});
var CLAIM_PARAM = "p2freestyle_claim";

// ../protocol/src/games.ts
import { z as z4 } from "zod";
var GAME_LIMITS = {
  descriptionMaxChars: 2e3,
  tagsMax: 8,
  /** Deploy-time. */
  screenshotsMax: 3,
  /** Deploy-time. Cover and screenshot images. */
  imageMaxBytes: 2 * 1024 * 1024,
  /** Deploy-time. Avatars are resized to 256x256 WebP in the browser before upload. */
  avatarMaxBytes: 256 * 1024,
  /** Deploy-time. A revision (its HTML and every asset it references) of a claimed game. */
  revisionMaxBytes: 50 * 1024 * 1024,
  /** Deploy-time. A revision of an unclaimed (anonymous) game. */
  unclaimedRevisionMaxBytes: 50 * 1024 * 1024,
  /** Deploy-time. One file (asset or HTML). */
  fileMaxBytes: 25 * 1024 * 1024,
  /** Deploy-time. Everything a game has stored (all its assets and revision HTML). */
  gameMaxBytes: 500 * 1024 * 1024,
  /** Deploy-time. Assets one revision may reference. */
  revisionMaxAssets: 2e3,
  /** A revision's entry HTML (the API reads it at commit). */
  htmlMaxBytes: 10 * 1024 * 1024,
  /** Deploy-time. */
  slugChangesPerWeek: 3,
  /** Deploy-time. An old slug stays reserved for the game (with a redirect page) for this long. */
  slugHoldDays: 30,
  presignTtlSeconds: 600
};
var GameLimits = z4.object({
  uploadsEnabled: z4.boolean(),
  hostingEnabled: z4.boolean(),
  /** Commits accept gamePatch and return the resulting game record. */
  commitGamePatch: z4.boolean().optional(),
  descriptionMaxChars: z4.number().int(),
  tagsMax: z4.number().int(),
  screenshotsMax: z4.number().int(),
  imageMaxBytes: z4.number().int(),
  avatarMaxBytes: z4.number().int(),
  revisionMaxBytes: z4.number().int(),
  unclaimedRevisionMaxBytes: z4.number().int(),
  fileMaxBytes: z4.number().int(),
  gameMaxBytes: z4.number().int(),
  revisionMaxAssets: z4.number().int(),
  htmlMaxBytes: z4.number().int(),
  slugChangesPerWeek: z4.number().int(),
  slugHoldDays: z4.number().int(),
  /** Unclaimed anonymous games (and their files) are deleted this long after creation. Deploy-time; default 90. */
  unclaimedGameTtlDays: z4.number().int()
});
var ImageContentType = z4.enum(["image/png", "image/jpeg", "image/webp"]);
var SLUG_PATTERN = /^(?=.{3,40}$)[a-z0-9]+(?:-[a-z0-9]+)+$/;
var SLUG_RULE = "3\u201340 lowercase letters, digits and dashes, with at least one dash (like space-flags)";
var slug = z4.string().regex(SLUG_PATTERN);
var CONFUSABLES = { 0: "o", 1: "l", i: "l", 2: "z", 3: "e", 4: "a", 5: "s", 7: "t", 9: "g" };
var skeleton = (value) => value.replace(/[0-57-9i]/g, (c) => CONFUSABLES[c] ?? c);
var RESERVED_BRANDS = ["playzip", "phasetwo", "phase2", "p2freestyle"].map(skeleton);
var RESERVED_WORDS = new Set([
  "p2",
  "official",
  "staff",
  "moderator",
  "admin",
  "administrator",
  "support",
  "helpdesk",
  "help",
  "security",
  "abuse",
  "login",
  "logon",
  "logout",
  "signin",
  "signon",
  "signup",
  "auth",
  "oauth",
  "sso",
  "password",
  "recovery",
  "account",
  "accounts",
  "verify",
  "verification",
  "verified",
  "billing",
  "payment",
  "payments",
  "wallet",
  "refund",
  "invoice"
].map(skeleton));
var tag = z4.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(24);
var GameRecord = z4.object({
  /** Link-only until a signed-in claim. Absent on standard games. */
  unlistedUntilClaimed: z4.boolean().optional(),
  id: gameId,
  name: z4.string(),
  description: z4.string(),
  tags: z4.array(tag),
  coverUrl: z4.url().nullable(),
  screenshotUrls: z4.array(z4.url()),
  origins: z4.array(z4.string()),
  hosting: z4.object({
    slug,
    /** https://{slug}.{gameHostDomain}/: the wrapper page people share. */
    url: z4.url(),
    /** The current revision (what the wrapper and the shell frame), or null when none is published. */
    revisionId: z4.uuid().nullable(),
    /** Its number (1, 2, 3 … per game). */
    revisionNumber: z4.number().int().nullable(),
    /** https://{gameId}.{contentDomain}/r/{revisionId}/, or null when no revision is current. */
    frameUrl: z4.url().nullable(),
    /** Epoch ms of the last publish, or null if nothing is published. */
    publishedAt: z4.number().int().nullable(),
    slugChangesLeftThisWeek: z4.number().int().min(0)
  }).nullable(),
  /** False for an anonymous game nobody has claimed yet. */
  claimed: z4.boolean(),
  /** False until the first successful publish, then true. Origins do not depend on it. */
  uploaded: z4.boolean(),
  /** Epoch ms when an unclaimed game is deleted; null once claimed. */
  claimExpiresAt: z4.number().int().nullable()
});
var UpdateGameRequest = z4.object({
  name: z4.string().min(1).max(80).optional(),
  description: z4.string().max(GAME_LIMITS.descriptionMaxChars).optional(),
  tags: z4.array(tag).max(GAME_LIMITS.tagsMax).optional(),
  coverKey: z4.string().max(256).nullable().optional(),
  /** At most GameLimits.screenshotsMax. */
  screenshotKeys: z4.array(z4.string().max(256)).max(32).optional()
});
var PresignedUpload = z4.object({
  url: z4.url(),
  method: z4.literal("PUT"),
  /** Signed headers that must be sent unchanged (Content-Type, Content-Length). */
  headers: z4.record(z4.string(), z4.string()),
  key: z4.string(),
  /** Epoch ms. */
  expiresAt: z4.number().int()
});
var GameImageUploadRequest = z4.object({
  kind: z4.enum(["cover", "screenshot"]),
  contentType: ImageContentType,
  /** At most GameLimits.imageMaxBytes. */
  size: z4.number().int().positive()
});
var AvatarUploadRequest = z4.object({
  /** At most GameLimits.avatarMaxBytes. */
  size: z4.number().int().positive()
});
var MAX_GAME_MODES = 16;
var PlayerRange = z4.object({
  min: z4.number().int().min(1).max(MAX_PLAYERS),
  max: z4.number().int().min(1).max(MAX_PLAYERS)
}).refine((range) => range.min <= range.max, { message: "min must not be more than max", path: ["min"] });
var ModeName = z4.string().trim().min(1).max(MODE_NAME_MAX).refine((name) => modeId(name) !== "", { message: "a mode name needs at least one letter or digit" });
var ModeIdSchema = z4.string().regex(MODE_ID_PATTERN, {
  message: 'a mode id is lowercase letters and digits in dash-separated runs, at most 32 characters ("ffa", "duel-2v2")'
});
var GameModeDetails = z4.object({
  id: ModeIdSchema.optional(),
  name: ModeName,
  players: PlayerRange.optional()
});
var GAME_MODE_HINT = 'a mode is a name ("Duel") or { "name": "Duel", "id"?: "duel", "players"?: { "min": 2, "max": 2 } }';
var GameMode = z4.union([ModeName, GameModeDetails], { error: GAME_MODE_HINT });
function capabilityIssues(input) {
  const issues = [];
  const modes = gameModes(input);
  const seen = /* @__PURE__ */ new Map();
  for (const [i, mode] of modes.entries()) {
    const other = seen.get(mode.id);
    const declared = input.modes?.[i];
    const path = typeof declared === "string" ? ["modes", i] : ["modes", i, declared?.id !== void 0 ? "id" : "name"];
    if (other !== void 0) {
      issues.push({ path, message: other === mode.name ? `mode "${mode.name}" is listed twice` : `modes "${other}" and "${mode.name}" have the same ID (${mode.id})` });
    } else seen.set(mode.id, mode.name);
  }
  for (const [i, mode] of modes.entries()) {
    const read = modeId(mode.name);
    const owner = read === mode.id ? void 0 : modes.find((m, j) => j !== i && m.id === read);
    if (owner) {
      issues.push({
        path: typeof input.modes?.[i] === "string" ? ["modes", i] : ["modes", i, "name"],
        message: `mode "${mode.name}" reads as the ID of mode "${owner.name}" (${read}): rename one, or give "${owner.name}" another id`
      });
    }
  }
  return issues;
}
var GameCapabilities = z4.object({
  players: PlayerRange.default({ min: 1, max: 1 }),
  joinInProgress: z4.boolean().default(false),
  /** Mode names (or `{ name, id?, players? }`), each ID `id`, else derived from its name. Omitted: one implicit mode, "default". */
  modes: z4.array(GameMode).min(1).max(MAX_GAME_MODES).optional(),
  /** The game runs its own voice chat and asks for the microphone (default false). */
  voice: z4.boolean().default(false)
}).superRefine((value, ctx) => {
  for (const issue of capabilityIssues(value)) ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
});
var DEFAULT_GAME_CAPABILITIES = { players: { min: 1, max: 1 }, joinInProgress: false, voice: false };
function gameCapabilities(input = {}) {
  return GameCapabilities.parse(input ?? {});
}
function isMultiplayer(capabilities) {
  return (capabilities.players?.max ?? 1) > 1 || gameModes(capabilities).some((mode) => (mode.players?.max ?? 1) > 1);
}
var HOSTED_PATH = /^(?:[A-Za-z0-9_-][A-Za-z0-9._-]*\/)*[A-Za-z0-9_-][A-Za-z0-9._-]*$/;
var hostedPath = z4.string().max(256).regex(HOSTED_PATH);
var sha256Hex = z4.string().regex(/^[0-9a-f]{64}$/);
var assetExt = z4.string().regex(/^[a-z0-9]+$/).max(16);
var CreateRevisionRequest = z4.object({
  html: z4.object({ sha256: sha256Hex, bytes: z4.number().int().nonnegative() }),
  assets: z4.array(z4.object({ sha256: sha256Hex, ext: assetExt, bytes: z4.number().int().nonnegative() })).max(1e5)
});
var RevisionUpload = z4.object({
  /** games/{gameId}/assets/{sha256}.{ext} or games/{gameId}/r/{revisionId}.html */
  key: z4.string(),
  url: z4.url(),
  /** Send exactly these (Content-Type, Cache-Control, x-amz-checksum-sha256; Content-Length is the body's). */
  headers: z4.record(z4.string(), z4.string())
});
var CreateRevisionResponse = z4.object({
  /** The new revision's ID: its URL path (/r/{revisionId}/) and its multiplayer build ID. */
  revisionId: z4.uuid(),
  number: z4.number().int().positive(),
  /** Only what is missing: the HTML, and the assets the game does not have yet. */
  uploads: z4.array(RevisionUpload)
});
var CommitRevisionRequest = z4.object({
  /** Apply page details with activation. An empty patch requests the game record without changing details. */
  gamePatch: UpdateGameRequest.optional(),
  /** Make it the current revision (default true). */
  activate: z4.boolean().optional(),
  /** What this code supports (players, join in progress, modes, voice). Omitted: single player. Stored with the revision. */
  capabilities: GameCapabilities.optional()
});
var CommitRevisionResponse = z4.object({
  /** Snapshot from the activation transaction when gamePatch was supplied. */
  game: GameRecord.optional(),
  revisionId: z4.uuid(),
  number: z4.number().int(),
  /** Whether it is now the current revision. */
  current: z4.boolean(),
  /** https://{slug}.{gameHostDomain}/ */
  url: z4.url(),
  /** https://{gameId}.{contentDomain}/r/{revisionId}/ */
  frameUrl: z4.url(),
  /** False when the revision committed and the public page still needs a storage retry. */
  pageReady: z4.boolean().optional(),
  /** Epoch ms of the commit. */
  publishedAt: z4.number().int()
});
var RevisionView = z4.object({
  id: z4.uuid(),
  number: z4.number().int(),
  totalBytes: z4.number().int(),
  /** Epoch ms of the commit. */
  createdAt: z4.number().int(),
  current: z4.boolean(),
  frameUrl: z4.url()
});
var RevisionsResponse = z4.object({ revisions: z4.array(RevisionView) });
var SetCurrentRevisionRequest = z4.object({ revisionId: z4.uuid() });
var RevisionAssetsResponse = z4.object({
  revisionId: z4.uuid(),
  /** https://{gameId}.{contentDomain} (no trailing slash): where the warm frame runs. */
  origin: z4.string(),
  frameUrl: z4.url(),
  totalBytes: z4.number().int(),
  capabilities: GameCapabilities,
  /** `/assets/{sha256}.{ext}` paths: code first, then images, audio and video, then the rest. */
  assets: z4.array(z4.object({ path: z4.string(), bytes: z4.number().int() }))
});
var ChangeSlugRequest = z4.object({ slug: z4.string().min(1).max(64) });
var GameErrorCode = z4.enum([
  "uploads_disabled",
  "hosting_disabled",
  "slug_taken",
  "slug_reserved",
  "slug_change_limit",
  "revision_too_large",
  "file_too_large",
  "game_too_large",
  "bad_asset_name",
  "missing_upload",
  "html_references_missing_asset",
  "revision_not_found",
  "already_committed"
]);
var CREDENTIAL_LIMITS = {
  deployTokenIdleDays: 90,
  agentKeyDefaultDays: 90,
  agentKeyMaxDays: 365
};
var DeployTokenInfo = z4.object({
  id: z4.uuid(),
  label: z4.string().nullable(),
  /** Epoch ms. */
  createdAt: z4.number().int(),
  /** Epoch ms; moves forward when the token is used. */
  expiresAt: z4.number().int()
});
var CreateDeployTokenRequest = z4.object({ label: z4.string().trim().min(1).max(64).optional() });
var CreatedDeployToken = DeployTokenInfo.extend({ token: z4.string() });
var AgentKeyInfo = z4.object({
  id: z4.uuid(),
  label: z4.string(),
  createdAt: z4.number().int(),
  /** Epoch ms; fixed at creation. */
  expiresAt: z4.number().int()
});
var CreateAgentKeyRequest = z4.object({
  label: z4.string().trim().min(1).max(64),
  /** Default 90. */
  expiresInDays: z4.number().int().min(1).max(CREDENTIAL_LIMITS.agentKeyMaxDays).optional()
});
var CreatedAgentKey = AgentKeyInfo.extend({ key: z4.string() });
var claimCode = z4.string().regex(/^[2-9A-HJ-NP-Za-hj-np-z]{4}-?[2-9A-HJ-NP-Za-hj-np-z]{4}$/);
var CreateAnonymousGameRequest = z4.object({
  name: z4.string().trim().min(1).max(80),
  description: z4.string().max(GAME_LIMITS.descriptionMaxChars).optional(),
  tags: z4.array(tag).max(GAME_LIMITS.tagsMax).optional(),
  /**
   * The slug the game would like (e.g. from an HTML file's embedded details). When it is a valid
   * `slug`, not reserved and free, it is the game's first slug (not counted as a weekly rename).
   * Otherwise the game gets an auto slug and the response says why in `slugWarning`: creation
   * never fails over it. Only creation reads it; publishing to an existing game has no slug field.
   */
  slug: z4.string().max(256).optional()
});
var SlugWarning = z4.enum(["taken", "reserved", "invalid"]);
var CreateAgentGameResponse = z4.object({
  /** The game's UUID, assigned by the server. The game's code never needs it: the SDK finds it from the page's origin. */
  gameId,
  slug,
  /** https://{slug}.{gameHostDomain}/ (says "not published yet" until the first publish). */
  url: z4.url(),
  /** Deploy token for this game (`p2d_...`). Shown once. */
  deployToken: z4.string(),
  /** Present when the request's `slug` could not be used, so the game got an auto slug instead. */
  slugWarning: SlugWarning.optional()
});
var CreateGameResponse = CreateAgentGameResponse.extend({ deployToken: z4.string().optional() });
var CreateAnonymousGameResponse = CreateAgentGameResponse.extend({
  /** Link-only until a signed-in claim. Absent on standard games. */
  unlistedUntilClaimed: z4.boolean().optional(),
  /** Give this to the person; they enter it after signing in to become the owner. Shown once. */
  claimCode: z4.string(),
  /** {publicOrigin}/claim-game?code={claimCode} */
  claimUrl: z4.url(),
  /** Epoch ms. The game and its files are deleted if nobody claims it by then (default 90 days). */
  claimExpiresAt: z4.number().int()
});
var StartClaimRequest = z4.object({
  name: z4.string().trim().min(1).max(80),
  origin: z4.string().max(256),
  /** Add the origin to this existing game (approval requires its owner). Omit for a new game. */
  gameId: gameId.optional()
});
var StartClaimResponse = z4.object({
  /** Page the creator opens, signed in, to approve the claim. Keep it secret. */
  claimUrl: z4.url(),
  /** The game's ID: assigned now for a new game (it exists once approved). Games hosted elsewhere pass it to createPhaseTwoFreestyle({ gameId }). */
  gameId,
  proofToken: z4.string(),
  /** Where the proof must be served: {origin}/.well-known/p2freestyle.json */
  proofUrl: z4.url(),
  /** JSON to serve at proofUrl (application/json). */
  proofFile: z4.object({ proofs: z4.array(z4.string()) }),
  expiresAt: z4.number().int()
});
var ClaimGameRequest = z4.object({ code: claimCode });

// ../protocol/src/hosting.ts
var HOSTED_CONTENT_TYPES = {
  html: "text/html; charset=utf-8",
  htm: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  json: "application/json",
  map: "application/json",
  txt: "text/plain; charset=utf-8",
  xml: "application/xml",
  webmanifest: "application/manifest+json",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  svg: "image/svg+xml",
  ico: "image/x-icon",
  wasm: "application/wasm",
  woff: "font/woff",
  woff2: "font/woff2",
  ttf: "font/ttf",
  otf: "font/otf",
  mp3: "audio/mpeg",
  ogg: "audio/ogg",
  wav: "audio/wav",
  m4a: "audio/mp4",
  mp4: "video/mp4",
  webm: "video/webm",
  glb: "model/gltf-binary",
  gltf: "model/gltf+json",
  bin: "application/octet-stream"
};
var ASSET_NAME = /^([0-9a-f]{64})\.([a-z0-9]+)$/;
var UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
var CONTENT_HOST_LABEL = new RegExp(`^${UUID}$`);
var REVISION_PATH = new RegExp(`^/r/(${UUID})/`);

// ../protocol/src/store.ts
import { z as z5 } from "zod";

// ../protocol/src/economy.ts
var DAY_MS = 864e5;
var EARNINGS_EPOCH_MS = Date.UTC(2026, 0, 1);
var BUCKET_DAYS = 5;
var HOLD_BUCKETS = 6;
var BUCKET_MS = BUCKET_DAYS * DAY_MS;
var HOLD_DAYS = BUCKET_DAYS * HOLD_BUCKETS;
var PRODUCT_SLUG_MIN = 2;
var PRODUCT_SLUG_MAX = 40;
var PRODUCT_SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
var PRODUCT_NAME_MAX = 60;
var PRODUCT_DESCRIPTION_MAX = 500;
var PRODUCT_PRICE_MIN = 10;
var PRODUCT_PRICE_MAX = 1e5;
var pack = (base, bonus, priceMinor, badge = null) => ({ id: `pb_${base}`, baseBucks: base, bonusBucks: bonus, bucks: base + bonus, priceMinor, badge });
var STORE_PACKS = Object.freeze([
  pack(300, 0, 299),
  pack(500, 25, 499),
  pack(1e3, 100, 999, "popular"),
  pack(2e3, 250, 1999),
  pack(5e3, 750, 4999),
  pack(1e4, 2e3, 9999),
  pack(2e4, 5e3, 19999, "best_value")
]);

// ../protocol/src/store.ts
var EpochMs = z5.number().int();
var Bucks = z5.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
var SignedDelta = z5.number().int();
var IdempotencyKey = z5.uuid();
var ProductSlug = z5.string().min(2).max(40).regex(PRODUCT_SLUG_PATTERN, { error: "must be 2-40 lowercase letters, digits and single dashes" });
var pageOf = (item) => z5.object({ items: z5.array(item), nextCursor: z5.string().nullable() });
var Pack = z5.object({
  id: z5.string(),
  /** Credited: base + bonus. */
  bucks: z5.number().int(),
  baseBucks: z5.number().int(),
  bonusBucks: z5.number().int(),
  /** List price, USD cents. */
  priceMinor: z5.number().int(),
  currency: z5.string(),
  displayPrice: z5.string(),
  badge: z5.enum(["best_value", "popular"]).nullable()
});
var PackList = z5.object({
  packs: z5.array(Pack),
  /** null: no payment provider yet (packs shown disabled, "coming soon"). */
  provider: z5.object({ id: z5.string(), sandbox: z5.boolean() }).nullable()
});
var Wallet = z5.object({
  balance: Bucks,
  frozen: z5.boolean(),
  /** Unspent PhaseBucks that came from codes and admin grants. */
  promoBalance: Bucks
});
var WalletEntryType = z5.enum(["pack_purchase", "pack_refund", "pack_chargeback", "code_redemption", "code_reversal", "item_purchase", "item_reversal", "admin_adjustment"]);
var WalletEntry = z5.object({
  /** Ledger transaction id. */
  id: z5.uuid(),
  type: WalletEntryType,
  amount: SignedDelta,
  balanceAfter: Bucks,
  createdAt: EpochMs,
  description: z5.string(),
  ref: z5.object({ kind: z5.enum(["order", "purchase", "redemption", "adjustment"]), id: z5.string() }).nullable()
});
var WalletEntryPage = pageOf(WalletEntry);
var Product = z5.object({
  id: z5.uuid(),
  gameId,
  creatorId: z5.uuid(),
  slug: ProductSlug,
  name: z5.string(),
  description: z5.string(),
  imageUrl: z5.string().nullable(),
  priceBucks: z5.number().int(),
  scope: z5.enum(["game", "creator"]),
  kind: z5.literal("non_consumable"),
  status: z5.enum(["active", "retired"])
});
var ProductCatalog = z5.object({
  gameId,
  creatorId: z5.uuid(),
  products: z5.array(Product),
  /** The creator's scope 'creator' items from their other games. */
  creatorProducts: z5.array(Product),
  etag: z5.string()
});
var ProductStatus = z5.enum(["draft", "active", "retired", "blocked"]);
var CreatorProduct = Product.extend({
  status: ProductStatus,
  blockedReason: z5.string().nullable(),
  everOwned: z5.boolean(),
  ownerCount: z5.number().int(),
  sortOrder: z5.number().int(),
  createdAt: EpochMs,
  updatedAt: EpochMs
});
var CreateProductRequest = z5.object({
  slug: ProductSlug,
  name: z5.string().trim().min(1).max(PRODUCT_NAME_MAX),
  description: z5.string().max(PRODUCT_DESCRIPTION_MAX).default(""),
  priceBucks: z5.number().int().min(PRODUCT_PRICE_MIN).max(PRODUCT_PRICE_MAX),
  scope: z5.enum(["game", "creator"]).default("game"),
  status: z5.enum(["draft", "active"]).default("draft"),
  sortOrder: z5.number().int().min(0).max(1e3).default(0)
});
var UpdateProductRequest = z5.object({
  slug: ProductSlug.optional(),
  name: z5.string().trim().min(1).max(PRODUCT_NAME_MAX).optional(),
  description: z5.string().max(PRODUCT_DESCRIPTION_MAX).optional(),
  priceBucks: z5.number().int().min(PRODUCT_PRICE_MIN).max(PRODUCT_PRICE_MAX).optional(),
  scope: z5.enum(["game", "creator"]).optional(),
  status: z5.enum(["draft", "active", "retired"]).optional(),
  sortOrder: z5.number().int().min(0).max(1e3).optional(),
  imageKey: z5.string().max(256).nullable().optional()
});
var DeclaredItem = z5.object({
  slug: ProductSlug,
  name: z5.string().trim().min(1).max(PRODUCT_NAME_MAX),
  description: z5.string().max(PRODUCT_DESCRIPTION_MAX).default(""),
  priceBucks: z5.number().int().min(PRODUCT_PRICE_MIN).max(PRODUCT_PRICE_MAX),
  scope: z5.enum(["game", "creator"]).default("game"),
  sortOrder: z5.number().int().min(0).max(1e3).default(0)
});
var SyncProductsRequest = z5.object({
  items: z5.array(DeclaredItem).max(500),
  /** Retire this game's items that the list no longer declares (never deletes owned items). */
  prune: z5.boolean().default(false)
});
var SyncProductsResult = z5.object({
  items: z5.array(z5.object({ slug: ProductSlug, id: z5.uuid(), status: ProductStatus, created: z5.boolean(), warnings: z5.array(z5.string()) }))
});
var SignedManifest = z5.object({
  v: z5.literal(1),
  kid: z5.string(),
  sub: z5.uuid(),
  aud: z5.uuid(),
  room: z5.string().nullable(),
  ver: z5.number().int(),
  count: z5.number().int(),
  digest: z5.string(),
  iat: z5.number().int(),
  items: z5.string(),
  sig: z5.string()
});
var EntitlementKeySet = z5.object({
  keys: z5.array(z5.object({
    kid: z5.string(),
    kty: z5.literal("OKP"),
    crv: z5.literal("Ed25519"),
    x: z5.string(),
    alg: z5.literal("EdDSA"),
    use: z5.literal("p2-entitlements"),
    status: z5.enum(["current", "previous"])
  }))
});
var PurchaseRequest = z5.object({
  productId: z5.uuid(),
  /** The price the player saw; a different current price is 409 price_changed. */
  expectedPrice: z5.number().int().min(1),
  idempotencyKey: IdempotencyKey,
  /** The game the request came from (the shell's frame). */
  gameId,
  /** The room the player is in: the returned manifest is bound to it. */
  roomCode: z5.string().regex(ROOM_CODE).optional(),
  matchId: z5.uuid().optional()
});
var PurchaseResult = z5.object({
  purchase: z5.object({ id: z5.uuid(), productId: z5.uuid(), slug: ProductSlug, priceBucks: z5.number().int(), createdAt: EpochMs }),
  balance: Bucks,
  manifest: SignedManifest,
  added: z5.array(z5.uuid())
});
var OwnedItem = z5.object({
  product: Product,
  source: z5.enum(["purchase", "code", "admin", "creator_test"]),
  grantedAt: EpochMs,
  gameName: z5.string()
});
var OwnedItemPage = pageOf(OwnedItem);
var RedeemRequest = z5.object({ code: z5.string().trim().min(6).max(40) });
var RedeemResult = z5.discriminatedUnion("kind", [
  z5.object({ kind: z5.literal("bucks"), bucks: z5.number().int(), balance: Bucks }),
  z5.object({ kind: z5.literal("entitlement"), product: Product, gameName: z5.string() })
]);
var CreateOrderRequest = z5.object({ packId: z5.string().regex(/^pb_[0-9]{3,6}$/), idempotencyKey: IdempotencyKey });
var Order = z5.object({
  id: z5.uuid(),
  packId: z5.string(),
  bucks: z5.number().int(),
  status: z5.enum(["created", "paid", "refunded", "charged_back", "canceled", "failed", "expired"]),
  priceMinor: z5.number().int(),
  currency: z5.string(),
  createdAt: EpochMs,
  paidAt: EpochMs.nullable(),
  checkout: z5.object({ provider: z5.string(), url: z5.string() }).optional(),
  balance: Bucks.nullable()
});
var ReportKind = z5.enum(["host_kicked_unowned_request", "client_saw_unowned_item", "invalid_manifest", "host_relayed_forgery", "other"]);
var ReportRequest = z5.object({
  kind: ReportKind,
  subjectUserId: z5.uuid(),
  role: z5.enum(["host", "guest"]),
  roomCode: z5.string().regex(ROOM_CODE).optional(),
  matchId: z5.uuid().optional(),
  productId: z5.uuid().optional(),
  slug: ProductSlug.optional(),
  manifest: SignedManifest.optional(),
  failure: z5.enum([
    "bad_signature",
    "unknown_kid",
    "wrong_subject",
    "wrong_audience",
    "wrong_room",
    "digest_mismatch",
    "count_mismatch",
    "version_rollback",
    "missing_manifest",
    "item_not_in_manifest",
    "game_rule"
  ]).optional(),
  note: z5.string().max(300).optional()
});
var BucketView = z5.object({
  bucket: z5.number().int(),
  offset: z5.number().int().min(0).max(5),
  startsAt: EpochMs,
  endsAt: EpochMs,
  unlocksAt: EpochMs,
  earned: Bucks,
  clawedBack: Bucks,
  net: Bucks,
  sales: z5.number().int()
});
var Earnings = z5.object({
  asOf: EpochMs,
  pending: z5.object({ total: Bucks, buckets: z5.array(BucketView).length(6) }),
  unlocked: Bucks,
  lifetime: z5.object({ earned: Bucks, clawedBack: Bucks, absorbedByPlatform: Bucks, paidOut: Bucks }),
  payouts: z5.object({
    pendingBucks: Bucks.optional(),
    enabled: z5.boolean(),
    /** USD micro-dollars per earned PhaseBuck (default 3500 = $0.0035); null when the stored special rate is invalid. */
    rateUsdMicrosPerBuck: z5.number().int().nullable(),
    /** `special`: the creator's own rate; `invalid`: under review, cash-out refused until an owner fixes it. */
    rateSource: z5.enum(["default", "special", "invalid"]),
    minimumBucks: z5.number().int()
  })
});
var PayoutQuote = z5.object({
  enabled: z5.boolean(),
  bucks: Bucks,
  rateUsdMicrosPerBuck: z5.number().int().nullable(),
  rateSource: z5.enum(["default", "special", "invalid"]),
  /** Whole cents (rounded down). */
  usdMinor: z5.number().int().nullable(),
  minimumBucks: z5.number().int(),
  terms: z5.string()
});
var PayoutRequest = z5.object({ bucks: z5.number().int().min(1), idempotencyKey: IdempotencyKey });

// src/commands/publish.ts
import { relative as relative3 } from "node:path";

// ../authoring/src/node.ts
import { chmod, mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";

// ../authoring/src/errors.ts
var AuthoringError = class extends Error {
  code;
  /** Every problem found (validation errors list all of them, not only the first). */
  issues;
  /** HTTP status, for `api` and `upload_failed`. */
  status;
  /** The server's error code (e.g. `slug_taken`, `unauthorized`), for `api`. */
  apiCode;
  /** Seconds to wait before retrying, when the server said (its Retry-After on `rate_limited` and 503s). */
  retryAfterSeconds;
  constructor(code, message, options = {}) {
    super(message, options.cause === void 0 ? void 0 : { cause: options.cause });
    this.name = "AuthoringError";
    this.code = code;
    this.issues = options.issues ?? [];
    this.status = options.status;
    this.apiCode = options.apiCode;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }
};
var formatIssue = (issue) => issue.path ? `${issue.path}: ${issue.message}` : issue.message;
function throwIssues(code, summary, issues) {
  if (!issues.length) return;
  const shown = issues.slice(0, 10).map((issue) => `  - ${formatIssue(issue)}`);
  if (issues.length > 10) shown.push(`  - \u2026and ${issues.length - 10} more`);
  throw new AuthoringError(code, `${summary}
${shown.join("\n")}`, { issues });
}

// ../authoring/src/bundle.ts
var DEFAULT_BUNDLE_LIMITS = {
  revisionMaxBytes: GAME_LIMITS.revisionMaxBytes,
  revisionMaxAssets: GAME_LIMITS.revisionMaxAssets,
  fileMaxBytes: GAME_LIMITS.fileMaxBytes,
  htmlMaxBytes: GAME_LIMITS.htmlMaxBytes
};
var encoder = new TextEncoder();
function normalizePath(path) {
  return path.replace(/\\/g, "/").replace(/^(?:\.\/)+/, "").replace(/^\/+/, "");
}
function createBundle(files) {
  const list = Symbol.iterator in files ? [...files].map((f) => ({ path: normalizePath(f.path), bytes: f.bytes })) : Object.entries(files).map(([path, body]) => ({ path: normalizePath(path), bytes: typeof body === "string" ? encoder.encode(body) : body }));
  return { files: list.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0) };
}
function contentTypeOf(path) {
  const name = path.slice(path.lastIndexOf("/") + 1);
  const dot = name.lastIndexOf(".");
  if (dot <= 0) return void 0;
  return HOSTED_CONTENT_TYPES[name.slice(dot + 1).toLowerCase()];
}
var ALLOWED_EXTENSIONS = Object.keys(HOSTED_CONTENT_TYPES);
function bundleIssues(bundle, limits = {}) {
  const { revisionMaxAssets, revisionMaxBytes, fileMaxBytes, htmlMaxBytes } = { ...DEFAULT_BUNDLE_LIMITS, ...limits };
  const issues = [];
  const seen = /* @__PURE__ */ new Set();
  let total = 0;
  for (const file of bundle.files) {
    total += file.bytes.byteLength;
    if (seen.has(file.path)) issues.push({ path: file.path, message: "listed twice" });
    seen.add(file.path);
    if (!hostedPath.safeParse(file.path).success) {
      issues.push({ path: file.path, message: 'not a valid path: use letters, digits, "-", "_" and ".", no leading dot, at most 256 characters' });
    } else if (!contentTypeOf(file.path)) {
      issues.push({ path: file.path, message: `this file type is not allowed (allowed: ${ALLOWED_EXTENSIONS.join(", ")})` });
    }
    const max = file.path === "index.html" ? Math.min(htmlMaxBytes, fileMaxBytes) : fileMaxBytes;
    if (file.bytes.byteLength > max) issues.push({ path: file.path, message: `${formatBytes(file.bytes.byteLength)}; one file can be at most ${formatBytes(max)}` });
  }
  if (!bundle.files.length) issues.push({ message: "the game has no files" });
  else if (!seen.has("index.html")) issues.push({ message: "index.html is missing at the top level" });
  if (bundle.files.length > revisionMaxAssets + 1) issues.push({ message: `${bundle.files.length} files; a game can have at most ${revisionMaxAssets + 1} (index.html and ${revisionMaxAssets} assets)` });
  if (total > revisionMaxBytes) issues.push({ message: `${formatBytes(total)} in total; a game can be at most ${formatBytes(revisionMaxBytes)}` });
  return issues;
}
function validateBundle(bundle, limits = {}) {
  throwIssues("invalid_bundle", "The game files cannot be published:", bundleIssues(bundle, limits));
}
function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace(/\.0$/, "")} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2).replace(/\.?0+$/, "")} MB`;
}

// ../authoring/src/metadata.ts
import { z as z6 } from "zod";

// ../authoring/src/images.ts
var DEFAULT_IMAGE_LIMITS = { imageMaxBytes: GAME_LIMITS.imageMaxBytes, screenshotsMax: GAME_LIMITS.screenshotsMax };
var startsWith = (bytes, prefix, at = 0) => prefix.every((b, i) => bytes[at + i] === b);
function sniffImageType(bytes) {
  if (startsWith(bytes, [137, 80, 78, 71, 13, 10, 26, 10])) return "image/png";
  if (startsWith(bytes, [255, 216, 255])) return "image/jpeg";
  if (startsWith(bytes, [82, 73, 70, 70]) && startsWith(bytes, [87, 69, 66, 80], 8)) return "image/webp";
  return void 0;
}
function checkImage(path, bytes, limits = {}) {
  const max = limits.imageMaxBytes ?? DEFAULT_IMAGE_LIMITS.imageMaxBytes;
  const contentType = sniffImageType(bytes);
  if (!contentType) throw new AuthoringError("invalid_image", `${path} is not a PNG, JPEG or WebP image.`, { issues: [{ path, message: "not a PNG, JPEG or WebP image" }] });
  if (bytes.byteLength > max) {
    throw new AuthoringError("invalid_image", `${path} is ${formatBytes(bytes.byteLength)}; images can be at most ${formatBytes(max)}.`, {
      issues: [{ path, message: `larger than ${formatBytes(max)}` }]
    });
  }
  return { path, bytes, contentType };
}

// ../authoring/src/metadata.ts
var METADATA_FILE = "p2freestyle.json";
var relativePath = z6.string().min(1).max(512).refine((p) => !p.startsWith("/") && !/^[A-Za-z]:/.test(p) && !p.includes("\\") && !p.split("/").includes("..") && !p.includes("\0"), {
  message: 'use a relative path inside the project (forward slashes, no "..")'
});
var CAPABILITY_FIELDS = {
  players: PlayerRange.strict().optional(),
  joinInProgress: z6.boolean().optional(),
  modes: z6.array(z6.union([ModeName, GameModeDetails.extend({ players: PlayerRange.strict().optional() }).strict()], {
    error: GAME_MODE_HINT
  })).min(1).max(MAX_GAME_MODES).optional(),
  voice: z6.boolean().optional()
};
var GameItem = z6.object({
  slug: z6.string().min(PRODUCT_SLUG_MIN).max(PRODUCT_SLUG_MAX).regex(PRODUCT_SLUG_PATTERN, 'lowercase letters and digits joined by single dashes, like "golden-coat"'),
  name: z6.string().trim().min(1).max(PRODUCT_NAME_MAX),
  description: z6.string().max(PRODUCT_DESCRIPTION_MAX).optional(),
  priceBucks: z6.number().int().min(PRODUCT_PRICE_MIN, `a whole number of PhaseBucks from ${PRODUCT_PRICE_MIN} to 100,000`).max(PRODUCT_PRICE_MAX, `a whole number of PhaseBucks from ${PRODUCT_PRICE_MIN} to 100,000`),
  image: relativePath.optional(),
  scope: z6.enum(["game", "creator"]).optional(),
  status: z6.enum(["draft", "active"]).optional(),
  kind: z6.literal("non_consumable", { error: "Consumable items are not available yet; only permanent items can be sold." }).optional(),
  retired: z6.boolean().optional(),
  /** Where it sorts in the store (lower first). */
  sortOrder: z6.number().int().min(0).max(1e4).optional()
}).strict();
var MAX_GAME_ITEMS = 500;
var METADATA_FIELDS = ["name", "description", "tags", "gameId", "cover", "screenshots", "players", "joinInProgress", "modes", "voice", "items"];
var GameMetadataSchema = z6.object({
  $schema: z6.string().optional(),
  name: CreateAnonymousGameRequest.shape.name,
  description: z6.string().optional(),
  tags: z6.array(tag.describe("lowercase letters, digits and single dashes, at most 24 characters")).optional(),
  gameId: gameId.optional(),
  cover: relativePath.optional(),
  screenshots: z6.array(relativePath).optional(),
  ...CAPABILITY_FIELDS,
  items: z6.array(GameItem).max(MAX_GAME_ITEMS).optional()
}).strict();
function metadataCapabilities(metadata) {
  return gameCapabilities({
    ...metadata.players !== void 0 ? { players: metadata.players } : {},
    ...metadata.joinInProgress !== void 0 ? { joinInProgress: metadata.joinInProgress } : {},
    ...metadata.modes !== void 0 ? { modes: metadata.modes } : {},
    ...metadata.voice !== void 0 ? { voice: metadata.voice } : {}
  });
}
var DEFAULT_METADATA_LIMITS = {
  descriptionMaxChars: GAME_LIMITS.descriptionMaxChars,
  tagsMax: GAME_LIMITS.tagsMax,
  screenshotsMax: GAME_LIMITS.screenshotsMax
};
function allowedAt(path) {
  const keys = path[0] === "players" || path.at(-1) === "players" ? Object.keys(PlayerRange.shape) : path[0] === "modes" ? Object.keys(GameModeDetails.shape) : path[0] === "items" ? Object.keys(GameItem.shape) : [];
  return keys.join(", ");
}
function metadataIssues(input, limits = {}) {
  const { descriptionMaxChars, tagsMax, screenshotsMax } = { ...DEFAULT_METADATA_LIMITS, ...limits };
  const parsed = GameMetadataSchema.safeParse(input);
  if (!parsed.success) {
    return parsed.error.issues.map((issue) => ({
      ...issue.path.length ? { path: issue.path.join(".") } : {},
      message: issue.code === "unrecognized_keys" ? `unknown field${issue.keys.length > 1 ? "s" : ""} ${issue.keys.map((k) => `"${k}"`).join(", ")} (allowed: ${issue.path.length ? allowedAt(issue.path) : METADATA_FIELDS.join(", ")})` : issue.message
    }));
  }
  const value = parsed.data;
  const issues = [];
  if (value.description !== void 0 && value.description.length > descriptionMaxChars) issues.push({ path: "description", message: `at most ${descriptionMaxChars} characters` });
  if (value.tags && value.tags.length > tagsMax) issues.push({ path: "tags", message: `at most ${tagsMax} tags` });
  if (value.tags && new Set(value.tags).size !== value.tags.length) issues.push({ path: "tags", message: "listed twice" });
  if (value.screenshots && value.screenshots.length > screenshotsMax) issues.push({ path: "screenshots", message: `at most ${screenshotsMax} screenshots` });
  if (value.screenshots && new Set(value.screenshots).size !== value.screenshots.length) issues.push({ path: "screenshots", message: "listed twice" });
  const slugs = /* @__PURE__ */ new Set();
  for (const [i, item] of (value.items ?? []).entries()) {
    if (slugs.has(item.slug)) issues.push({ path: `items.${i}.slug`, message: `"${item.slug}" is listed twice` });
    slugs.add(item.slug);
  }
  for (const issue of capabilityIssues(value)) issues.push({ path: issue.path.join("."), message: issue.message });
  return issues;
}
function parseMetadata(input, limits = {}) {
  let value = input;
  if (typeof input === "string") {
    try {
      value = JSON.parse(input);
    } catch (error) {
      throw new AuthoringError("invalid_metadata", `${METADATA_FILE} is not valid JSON: ${error.message}`, { issues: [{ message: "not valid JSON" }] });
    }
  }
  throwIssues("invalid_metadata", `${METADATA_FILE} is not valid:`, metadataIssues(value, limits));
  const { $schema: _schema, ...metadata } = GameMetadataSchema.parse(value);
  return metadata;
}
async function loadMetadataImages(metadata, read, limits = {}) {
  const imageLimits = { ...DEFAULT_IMAGE_LIMITS, ...limits };
  const issues = [];
  const load = async (path, field) => {
    let bytes;
    try {
      bytes = await read(path);
    } catch {
      issues.push({ path: field, message: `${path} was not found` });
      return void 0;
    }
    try {
      return checkImage(path, bytes, imageLimits);
    } catch (error) {
      issues.push({ path: field, message: error.message });
      return void 0;
    }
  };
  const cover = metadata.cover === void 0 ? void 0 : await load(metadata.cover, "cover");
  const screenshots = [];
  for (const [i, path] of (metadata.screenshots ?? []).entries()) {
    const image = await load(path, `screenshots.${i}`);
    if (image) screenshots.push(image);
  }
  if ((metadata.screenshots?.length ?? 0) > imageLimits.screenshotsMax) issues.push({ path: "screenshots", message: `at most ${imageLimits.screenshotsMax} screenshots` });
  throwIssues("invalid_image", "The images in p2freestyle.json cannot be used:", issues);
  return { ...cover ? { cover } : {}, screenshots };
}

// ../authoring/src/pow.ts
var headerValue = (challenge, counter) => `${challenge}:${counter}`;
var K = new Int32Array([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
var H0 = [1779033703, 3144134277, 1013904242, 2773480762, 1359893119, 2600822924, 528734635, 1541459225];
function compress(state, w) {
  for (let i = 16; i < 64; i++) {
    const x = w[i - 15];
    const y = w[i - 2];
    const s0 = (x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ x >>> 3;
    const s1 = (y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ y >>> 10;
    w[i] = w[i - 16] + s0 + w[i - 7] + s1 | 0;
  }
  let a = state[0], b = state[1], c = state[2], d = state[3], e = state[4], f = state[5], g = state[6], h = state[7];
  for (let i = 0; i < 64; i++) {
    const S1 = (e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7);
    const t1 = h + S1 + (e & f ^ ~e & g) + K[i] + w[i] | 0;
    const S0 = (a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10);
    const t2 = S0 + (a & b ^ a & c ^ b & c) | 0;
    h = g;
    g = f;
    f = e;
    e = d + t1 | 0;
    d = c;
    c = b;
    b = a;
    a = t1 + t2 | 0;
  }
  state[0] = state[0] + a | 0;
  state[1] = state[1] + b | 0;
  state[2] = state[2] + c | 0;
  state[3] = state[3] + d | 0;
  state[4] = state[4] + e | 0;
  state[5] = state[5] + f | 0;
  state[6] = state[6] + g | 0;
  state[7] = state[7] + h | 0;
}
var word = (bytes, at) => bytes[at] << 24 | bytes[at + 1] << 16 | bytes[at + 2] << 8 | bytes[at + 3];
function meets(state, bits) {
  let left = bits;
  for (let i = 0; left > 0; i++, left -= 32) {
    const value = state[i] >>> 0;
    if (left >= 32) {
      if (value !== 0) return false;
    } else if (value >>> 32 - left !== 0) return false;
  }
  return true;
}
function powSearcher(challenge, difficulty) {
  const prefix = new TextEncoder().encode(`${challenge}:`);
  const mid = new Int32Array(H0);
  const w = new Int32Array(64);
  const full = prefix.length - prefix.length % 64;
  for (let at = 0; at < full; at += 64) {
    for (let i = 0; i < 16; i++) w[i] = word(prefix, at + 4 * i);
    compress(mid, w);
  }
  const rest = prefix.length - full;
  const tail = new Uint8Array(128);
  tail.set(prefix.subarray(full));
  const state = new Int32Array(8);
  return (from, to) => {
    let digits = "";
    let blocks = 0;
    for (let counter = from; counter < to; counter++) {
      const text = String(counter);
      if (text.length !== digits.length) {
        const used = rest + text.length;
        blocks = used + 9 <= 64 ? 1 : 2;
        tail.fill(0, rest);
        tail[used] = 128;
        const bitLength = (full + used) * 8;
        const end = blocks * 64;
        tail[end - 4] = bitLength >>> 24;
        tail[end - 3] = bitLength >>> 16;
        tail[end - 2] = bitLength >>> 8;
        tail[end - 1] = bitLength;
      }
      digits = text;
      for (let i = 0; i < text.length; i++) tail[rest + i] = text.charCodeAt(i);
      state.set(mid);
      for (let block = 0; block < blocks; block++) {
        for (let i = 0; i < 16; i++) w[i] = word(tail, block * 64 + 4 * i);
        compress(state, w);
      }
      if (meets(state, difficulty)) return counter;
    }
    return -1;
  };
}
function sha256(bytes) {
  const length = bytes.length;
  const padded = new Uint8Array(Math.ceil((length + 9) / 64) * 64);
  padded.set(bytes);
  padded[length] = 128;
  const bits = length * 8;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Math.floor(bits / 2 ** 32));
  view.setUint32(padded.length - 4, bits >>> 0);
  const state = new Int32Array(H0);
  const w = new Int32Array(64);
  for (let at = 0; at < padded.length; at += 64) {
    for (let i = 0; i < 16; i++) w[i] = word(padded, at + 4 * i);
    compress(state, w);
  }
  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) outView.setUint32(4 * i, state[i] >>> 0);
  return out;
}
var SLICE = 4096;
var YIELD_MS = 50;
var PROGRESS_MS = 100;
var now = () => typeof performance === "undefined" ? Date.now() : performance.now();
var pause = () => new Promise((resolve4) => setTimeout(resolve4, 0));
var solvePow = async (challenge, options = {}) => {
  const { signal, onProgress } = options;
  const search = powSearcher(challenge.challenge, challenge.difficulty);
  const expected = 2 ** challenge.difficulty;
  let counter = 0;
  let yielded = now();
  let reported = yielded;
  for (; ; ) {
    signal?.throwIfAborted();
    if (Date.now() >= challenge.expiresAt) {
      throw new AuthoringError("pow", `The proof-of-work challenge (${challenge.difficulty} bits) expired before it was solved; this machine is too slow or too busy. Try again.`);
    }
    const found = search(counter, counter + SLICE);
    if (found !== -1) return { header: headerValue(challenge.challenge, found), counter: found, hashes: found + 1 };
    counter += SLICE;
    const at = now();
    if (onProgress && at - reported >= PROGRESS_MS) {
      reported = at;
      onProgress({ hashes: counter, expected, difficulty: challenge.difficulty });
    }
    if (at - yielded >= YIELD_MS) {
      await pause();
      yielded = now();
    }
  }
};

// ../authoring/src/hash-assets.ts
var TEXT = /* @__PURE__ */ new Set(["html", "htm", "css", "js", "mjs", "svg", "json", "gltf", "webmanifest"]);
var TOKEN = /[A-Za-z0-9_\-./~%@+]+/g;
var decoder = new TextDecoder();
var encoder2 = new TextEncoder();
var hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
async function sha256Hex2(bytes) {
  const subtle = globalThis.crypto?.subtle;
  if (subtle) return hex(new Uint8Array(await subtle.digest("SHA-256", bytes)));
  return hex(sha256(bytes));
}
var extensionOf = (path) => {
  const name = path.slice(path.lastIndexOf("/") + 1);
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
};
var isHtml = (path) => /\.html?$/i.test(path);
var dirOf = (path) => path.includes("/") ? path.slice(0, path.lastIndexOf("/") + 1) : "";
function normalize(path) {
  const out = [];
  for (const part of path.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (!out.length) return null;
      out.pop();
    } else out.push(part);
  }
  return out.join("/");
}
function findReferences(file, text, paths) {
  const refs = [];
  const dir = dirOf(file.path);
  for (const match of text.matchAll(TOKEN)) {
    const token = match[0];
    const start = match.index;
    let value = token;
    try {
      value = decodeURIComponent(token);
    } catch {
    }
    const candidates = value.startsWith("/") ? value.startsWith("//") ? [] : [[normalize(value.slice(1)), "absolute"]] : value.startsWith("./") || value.startsWith("../") ? [[normalize(dir + value), "dot"]] : [[normalize(dir + value), "relative"], [normalize(value), "root"]];
    for (const [path, form] of candidates) {
      if (path === null || path === file.path || path === "index.html" || !paths.has(path)) continue;
      refs.push({ start, end: start + token.length, target: path, form });
      break;
    }
  }
  return refs;
}
async function hashAssets(input) {
  const files = new Map(input.files.map((f) => [f.path, f]));
  if (!files.has("index.html")) throw new AuthoringError("invalid_bundle", "index.html is missing at the top level.");
  const paths = new Set(files.keys());
  const texts = /* @__PURE__ */ new Map();
  const refs = /* @__PURE__ */ new Map();
  for (const file of input.files) {
    if (!TEXT.has(extensionOf(file.path))) continue;
    const text = decoder.decode(file.bytes);
    texts.set(file.path, text);
    refs.set(file.path, findReferences(file, text, paths));
  }
  const pending = /* @__PURE__ */ new Map();
  const dependents = /* @__PURE__ */ new Map();
  for (const path of paths) {
    if (path === "index.html") continue;
    const deps = new Set((refs.get(path) ?? []).map((r) => r.target));
    pending.set(path, deps);
    for (const dep of deps) dependents.set(dep, [...dependents.get(dep) ?? [], path]);
  }
  const order = [];
  const ready = [...pending].filter(([, deps]) => deps.size === 0).map(([path]) => path).sort();
  while (ready.length) {
    const path = ready.shift();
    order.push(path);
    for (const dependent of dependents.get(path) ?? []) {
      const deps = pending.get(dependent);
      deps.delete(path);
      if (deps.size === 0) ready.push(dependent);
    }
  }
  if (order.length < pending.size) {
    const stuck = [...pending].filter(([path, deps]) => deps.size > 0 && !order.includes(path)).map(([path]) => path).sort();
    throw new AuthoringError(
      "circular_assets",
      `These files reference each other in a cycle, so none of them can be named by its hash first: ${stuck.join(", ")}. Merge them into one file: with Vite, put them in one chunk with build.rollupOptions.output.manualChunks (e.g. manualChunks: (id) => id.includes("node_modules") ? "vendor" : undefined), or move the shared code into a module both import.`
    );
  }
  const names = /* @__PURE__ */ new Map();
  const output = [];
  const rewrite = (path) => {
    const file = files.get(path);
    const list = refs.get(path);
    if (!list?.length) return file.bytes;
    const text = texts.get(path);
    const html = isHtml(path);
    let out = "";
    let at = 0;
    for (const ref of list) {
      const name = names.get(ref.target);
      const original = text.slice(ref.start, ref.end);
      const replacement = html || ref.form === "absolute" ? `/assets/${name}` : ref.form === "root" ? `assets/${name}` : original.startsWith(".") ? `./${name}` : name;
      out += text.slice(at, ref.start) + replacement;
      at = ref.end;
    }
    return encoder2.encode(out + text.slice(at));
  };
  for (const path of order) {
    const bytes = rewrite(path);
    const name = `${await sha256Hex2(bytes)}.${extensionOf(path)}`;
    names.set(path, name);
    if (!output.some((f) => f.path === `assets/${name}`)) output.push({ path: `assets/${name}`, bytes });
  }
  output.push({ path: "index.html", bytes: rewrite("index.html") });
  const referenced = new Set([...refs.values()].flat().map((r) => r.target));
  return {
    bundle: { files: output.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0) },
    renamed: new Map([...names].map(([from, name]) => [from, `assets/${name}`])),
    unreferenced: [...names.keys()].filter((path) => !referenced.has(path)).sort()
  };
}
async function isHashedBundle(bundle) {
  for (const file of bundle.files) {
    if (file.path === "index.html") continue;
    const match = file.path.startsWith("assets/") ? ASSET_NAME.exec(file.path.slice("assets/".length)) : null;
    if (!match || match[1] !== await sha256Hex2(file.bytes)) return false;
  }
  return bundle.files.some((f) => f.path === "index.html");
}
async function revisionFiles(bundle) {
  const index = bundle.files.find((f) => f.path === "index.html");
  if (!index) throw new AuthoringError("invalid_bundle", "index.html is missing at the top level.");
  const assets = [];
  for (const file of bundle.files) {
    if (file.path === "index.html") continue;
    const match = ASSET_NAME.exec(file.path.slice("assets/".length));
    if (!file.path.startsWith("assets/") || !match) throw new AuthoringError("invalid_bundle", `${file.path} is not named assets/{sha256}.{ext}. Run hashAssets first.`);
    assets.push({ sha256: match[1], ext: match[2], bytes: file.bytes.byteLength });
  }
  return { html: { sha256: await sha256Hex2(index.bytes), bytes: index.bytes.byteLength }, assets };
}
function strayAbsolutePaths(html) {
  const found = /* @__PURE__ */ new Set();
  for (const match of html.matchAll(/\b(?:src|href)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi)) {
    const value = (match[1] ?? match[2] ?? match[3] ?? "").trim().replace(/[?#].*$/, "");
    if (!value.startsWith("/") || value.startsWith("//") || value === "/") continue;
    if (!value.startsWith("/assets/") || !ASSET_NAME.test(value.slice("/assets/".length))) found.add(value);
  }
  return [...found].sort();
}
async function revisionIssues(bundle) {
  const issues = [];
  const have = /* @__PURE__ */ new Set();
  let index;
  for (const file of bundle.files) {
    if (file.path === "index.html") {
      index = file;
      continue;
    }
    const match = file.path.startsWith("assets/") ? ASSET_NAME.exec(file.path.slice("assets/".length)) : null;
    if (!match) {
      issues.push({ path: file.path, message: "only index.html and assets/{sha256}.{ext} can be published; run `p2freestyle hash-assets dist/` (or use @playzip/vite-plugin)" });
      continue;
    }
    if (!Object.hasOwn(HOSTED_CONTENT_TYPES, match[2])) issues.push({ path: file.path, message: `.${match[2]} files are not allowed (allowed: ${Object.keys(HOSTED_CONTENT_TYPES).join(", ")})` });
    if (match[1] !== await sha256Hex2(file.bytes)) issues.push({ path: file.path, message: "the name is not the SHA-256 of the file's bytes; run `p2freestyle hash-assets dist/` after any change" });
    have.add(file.path.slice("assets/".length));
  }
  if (!index) return [...issues, { message: "index.html is missing at the top level" }];
  const html = decoder.decode(index.bytes);
  for (const match of html.matchAll(/\/assets\/([0-9a-f]{64}\.[a-z0-9]+)(?![A-Za-z0-9._-])/g)) {
    if (!have.has(match[1])) issues.push({ path: "index.html", message: `references /assets/${match[1]}, which is not in the build` });
  }
  for (const path of strayAbsolutePaths(html)) {
    issues.push({ path: "index.html", message: `references ${path}: only /assets/{sha256}.{ext} paths are served (the page itself is at /r/{revisionId}/)` });
  }
  return issues;
}

// ../authoring/src/embedded.ts
import { z as z7 } from "zod";
var EMBEDDED_METADATA_START = "<*$@!$P2FreestyleV1Metadata>";
var EMBEDDED_METADATA_END = "</*$@!$P2FreestyleV1Metadata>";
var EMBEDDED_SCHEMA_VERSION = "1.1.0";
var EMBEDDED_SCHEMA_VERSIONS = ["1.0.0", "1.1.0"];
var FIELDS_1_0 = ["schemaVersion", "name", "description", "desiredSlug", "optionalGameArt", "tags"];
var CAPABILITY_KEYS = Object.keys(CAPABILITY_FIELDS);
var FIELDS_1_1 = [...FIELDS_1_0, ...CAPABILITY_KEYS];
var fields10 = {
  name: CreateAnonymousGameRequest.shape.name,
  description: z7.string().optional(),
  tags: z7.array(tag.describe("lowercase letters, digits and single dashes, at most 24 characters")).optional(),
  desiredSlug: slug.optional(),
  optionalGameArt: z7.string().optional()
};
var EmbeddedSchema10 = z7.object({ schemaVersion: z7.literal("1.0.0"), ...fields10 }).strict();
var EmbeddedSchema11 = z7.object({ schemaVersion: z7.literal("1.1.0"), ...fields10, ...CAPABILITY_FIELDS }).strict();
var schemaFor = (version) => version === "1.0.0" ? EmbeddedSchema10 : EmbeddedSchema11;
var encoder3 = new TextEncoder();
var byteLength = (text) => encoder3.encode(text).byteLength;
function lineColumn(text, index) {
  const before = text.slice(0, index);
  const line = before.split("\n").length;
  return { line, column: index - (before.lastIndexOf("\n") + 1) + 1 };
}
var DATA_URL = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/\s]*={0,2}\s*)$/;
function decodeArt(url, limits, issues) {
  const match = DATA_URL.exec(url);
  if (!match) {
    issues.push({ path: "optionalGameArt", message: "must be a data URL starting with data:image/png;base64, data:image/jpeg;base64, or data:image/webp;base64," });
    return void 0;
  }
  const base64 = match[2].replace(/\s+/g, "");
  const approx = Math.floor(base64.length * 3 / 4) - (base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0);
  if (approx > limits.imageMaxBytes) {
    issues.push({ path: "optionalGameArt", message: `the image is ${formatBytes(approx)}; the game art can be at most ${formatBytes(limits.imageMaxBytes)}` });
    return void 0;
  }
  let bytes;
  try {
    const binary = atob(base64);
    bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  } catch {
    issues.push({ path: "optionalGameArt", message: "the base64 data cannot be decoded" });
    return void 0;
  }
  try {
    return checkImage("optionalGameArt", bytes, limits);
  } catch (error) {
    const first = error.issues?.[0];
    issues.push({ path: "optionalGameArt", message: first?.message ?? error.message });
    return void 0;
  }
}
function fieldIssues(value, limits) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return [{ message: "the embedded details must be a JSON object" }];
  const version = value.schemaVersion;
  if (version === void 0) return [{ path: "schemaVersion", message: `missing: use "schemaVersion": "${EMBEDDED_SCHEMA_VERSION}"` }];
  if (typeof version !== "string" || !EMBEDDED_SCHEMA_VERSIONS.includes(version)) {
    return [{ path: "schemaVersion", message: `${JSON.stringify(version)} is not a version this uploader reads: use "${EMBEDDED_SCHEMA_VERSION}"` }];
  }
  const parsed = schemaFor(version).safeParse(value);
  if (!parsed.success) {
    return parsed.error.issues.map((issue) => {
      let message = issue.message;
      if (issue.code === "unrecognized_keys") {
        const keys = `unknown field${issue.keys.length > 1 ? "s" : ""} ${issue.keys.map((k) => `"${k}"`).join(", ")}`;
        if (issue.path.length) message = `${keys} (allowed: ${allowedAt(issue.path)})`;
        else if (version === "1.0.0" && issue.keys.some((k) => CAPABILITY_KEYS.includes(k))) message = `${keys}: players, joinInProgress, modes and voice need "schemaVersion": "1.1.0"`;
        else message = `${keys} (allowed: ${(version === "1.0.0" ? FIELDS_1_0 : FIELDS_1_1).join(", ")})`;
      } else if (issue.path[0] === "desiredSlug") {
        message = SLUG_RULE;
      }
      return { ...issue.path.length ? { path: issue.path.join(".") } : {}, message };
    });
  }
  const { schemaVersion: _version, desiredSlug: _slug, optionalGameArt: _art, ...metadata } = parsed.data;
  return metadataIssues(metadata, limits);
}
function extractEmbeddedMetadata(html, limits = {}) {
  const all = { ...DEFAULT_METADATA_LIMITS, imageMaxBytes: DEFAULT_IMAGE_LIMITS.imageMaxBytes, ...limits };
  const start = html.indexOf(EMBEDDED_METADATA_START);
  if (start < 0) return { html, found: false, removedBytes: 0, issues: [] };
  const jsonStart = start + EMBEDDED_METADATA_START.length;
  const end = html.indexOf(EMBEDDED_METADATA_END, jsonStart);
  if (end < 0) {
    const at = lineColumn(html, start);
    return { html, found: true, removedBytes: 0, issues: [{ message: `the embedded details start at line ${at.line}, column ${at.column} but have no end marker ${EMBEDDED_METADATA_END}` }] };
  }
  const json2 = html.slice(jsonStart, end);
  let value;
  try {
    value = JSON.parse(json2);
  } catch (error) {
    const message = error.message.replace(/\s*\(line \d+ column \d+\)/, "");
    const position = /at position (\d+)/.exec(message);
    const where = position ? lineColumn(html, jsonStart + Number(position[1])) : void 0;
    return {
      html,
      found: true,
      removedBytes: 0,
      issues: [{ message: `the embedded details are not valid JSON${where ? ` (line ${where.line}, column ${where.column})` : ""}: ${message}` }]
    };
  }
  let removeFrom = start;
  let removeTo = end + EMBEDDED_METADATA_END.length;
  const opening = /<script\b[^>]*>\s*\/\*\s*$/i.exec(html.slice(0, start));
  const closing = /^\s*\*\/\s*<\/script\s*>/i.exec(html.slice(removeTo));
  if (opening && closing) {
    removeFrom = opening.index;
    removeTo += closing[0].length;
  }
  const stripped = html.slice(0, removeFrom) + html.slice(removeTo);
  const removedBytes = byteLength(html.slice(removeFrom, removeTo));
  const issues = fieldIssues(value, all);
  let cover;
  const art = value?.optionalGameArt;
  if (!issues.length && typeof art === "string") cover = decodeArt(art, all, issues);
  if (stripped.indexOf(EMBEDDED_METADATA_START, removeFrom) >= 0) {
    issues.push({ message: "the HTML has a second embedded details block; only one is allowed (the first was read)" });
  }
  const base = { html: stripped, found: true, removedBytes, issues };
  if (issues.length) return base;
  const { schemaVersion: _version, optionalGameArt: _art, ...metadata } = schemaFor(value.schemaVersion).parse(value);
  return { ...base, metadata, ...cover ? { cover } : {} };
}
var decoder2 = new TextDecoder("utf-8", { ignoreBOM: true });
function extractEmbeddedMetadataBytes(bytes, limits = {}) {
  const { html, ...rest } = extractEmbeddedMetadata(decoder2.decode(bytes), limits);
  return { ...rest, bytes: rest.removedBytes ? encoder3.encode(html) : bytes };
}
function throwEmbeddedIssues(extraction, file = "the HTML file") {
  throwIssues("invalid_metadata", `The game details embedded in ${file} cannot be used (nothing was published):`, extraction.issues);
}
function isSingleHtmlBundle(bundle) {
  return bundle.files.length === 1 && /\.html?$/i.test(bundle.files[0].path);
}

// ../authoring/src/client.ts
var POW_ATTEMPTS = 3;
function fetchUploader(fetchImpl = (input, init) => globalThis.fetch(input, init)) {
  return async (target, body, { signal }) => {
    const headers = Object.fromEntries(Object.entries(target.headers).filter(([name]) => name.toLowerCase() !== "content-length"));
    let response;
    try {
      response = await fetchImpl(target.url, { method: "PUT", headers, body, ...signal ? { signal } : {} });
    } catch (error) {
      throw new AuthoringError("network", `Could not upload ${target.path ?? target.key}: ${error.message}`, { cause: error });
    }
    await response.arrayBuffer().catch(() => void 0);
    if (!response.ok) throw new AuthoringError("upload_failed", `Uploading ${target.path ?? target.key} failed (${response.status}).`, { status: response.status });
  };
}
async function eachLimit(items, limit, fn) {
  let next = 0;
  let failed = false;
  const workers = Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, async () => {
    while (!failed && next < items.length) {
      const item = items[next++];
      try {
        await fn(item);
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  });
  await Promise.all(workers);
}
function retryAfter(header) {
  if (!header) return void 0;
  const value = header.trim();
  if (/^\d+$/.test(value)) return Number(value);
  const at = Date.parse(value);
  return Number.isNaN(at) ? void 0 : Math.max(0, Math.ceil((at - Date.now()) / 1e3));
}
var waitText = (seconds) => seconds < 120 ? `${seconds} s` : `${Math.ceil(seconds / 60)} min`;
var retryable = (error) => error instanceof AuthoringError && (error.code === "network" || error.status !== void 0 && error.status >= 500);
function createClient(options) {
  let server;
  try {
    server = new URL(options.server).origin;
  } catch {
    throw new AuthoringError("network", `Not a server URL: ${options.server}`);
  }
  const doFetch = options.fetch ?? ((input, init) => globalThis.fetch(input, init));
  const uploader = options.uploader ?? fetchUploader(doFetch);
  const concurrency = options.concurrency ?? 6;
  const { signal } = options;
  const solve = options.solvePow ?? solvePow;
  async function request(method, path, schema, body) {
    const headers = { accept: "application/json" };
    if (body !== void 0) headers["content-type"] = "application/json";
    if (options.credential) headers.authorization = `Bearer ${options.credential}`;
    let response;
    let json2 = void 0;
    for (let attempt = 0; ; attempt++) {
      try {
        response = await doFetch(`${server}${path}`, { method, headers, ...body !== void 0 ? { body: JSON.stringify(body) } : {}, ...signal ? { signal } : {} });
      } catch (error) {
        throw new AuthoringError("network", `Could not reach ${server}: ${error.message}`, { cause: error });
      }
      const text = await response.text();
      json2 = void 0;
      try {
        json2 = text ? JSON.parse(text) : void 0;
      } catch {
      }
      const challenge = response.status === 428 ? PowChallenge.safeParse(json2?.error?.pow) : void 0;
      if (!challenge?.success) break;
      if (attempt >= POW_ATTEMPTS) {
        throw new AuthoringError("pow", `${server} kept asking for a new proof of work for ${method} ${path}. Try again later.`, { status: 428 });
      }
      const solution = await solve(challenge.data, { signal, onProgress: options.onPowProgress });
      headers[POW_HEADER.toLowerCase()] = solution.header;
    }
    if (!response.ok) {
      const error = json2?.error;
      const retryAfterSeconds = retryAfter(response.headers.get("retry-after"));
      const message = error?.message ?? `${method} ${path} failed (${response.status}).`;
      throw new AuthoringError("api", retryAfterSeconds === void 0 ? message : `${message} (Try again in ${waitText(retryAfterSeconds)}.)`, {
        status: response.status,
        ...error?.code ? { apiCode: error.code } : {},
        ...retryAfterSeconds === void 0 ? {} : { retryAfterSeconds }
      });
    }
    if (!schema) return void 0;
    const parsed = schema.safeParse(json2);
    if (!parsed.success) throw new AuthoringError("api", `${server} sent an unexpected answer to ${method} ${path}. Is it a Phase Two Freestyle server?`, { status: response.status });
    return parsed.data;
  }
  async function upload(target, body) {
    for (let attempt = 0; ; attempt++) {
      try {
        return await uploader(target, body, signal ? { signal } : {});
      } catch (error) {
        if (attempt >= 2 || !retryable(error)) throw error;
        await new Promise((resolve4) => setTimeout(resolve4, 300 * (attempt + 1)));
      }
    }
  }
  const game = (gameId2) => `/v1/games/${encodeURIComponent(gameId2)}`;
  return {
    server,
    /** GET /v1/game-limits: what this server enforces, and whether hosting and uploads are on. */
    limits: () => request("GET", "/v1/game-limits", GameLimits),
    /** A game with no owner: returns its deploy token and the claim code for the person. */
    createAnonymousGame: (input) => request("POST", "/v1/games/anonymous", CreateAnonymousGameResponse, input),
    /** This endpoint never creates an anonymously listed game. */
    createUnlistedGame: (input) => request("POST", "/v1/games/anonymous/unlisted", CreateAnonymousGameResponse, input),
    /**
     * Starts registering a game hosted elsewhere (`p2freestyle register`): serve `proofFile` at
     * `proofUrl`, then the creator approves at `claimUrl`, signed in.
     */
    startClaim: (input) => request("POST", "/v1/claims", StartClaimResponse, input),
    /** A game owned by the agent key's user (with a deploy token), or by the signed-in user (web app, no token). */
    createGame: (input) => request("POST", "/v1/games", CreateGameResponse, input),
    getGame: (gameId2) => request("GET", game(gameId2), GameRecord),
    updateGame: (gameId2, patch) => request("PATCH", game(gameId2), GameRecord, patch),
    /** Uploads a cover or screenshot and returns its key, for updateGame({ coverKey | screenshotKeys }). */
    async uploadImage(gameId2, kind, image) {
      const presigned = await request("POST", `${game(gameId2)}/images`, PresignedUpload, { kind, contentType: image.contentType, size: image.bytes.byteLength });
      await upload(presigned, image.bytes);
      return presigned.key;
    },
    /** POST /v1/games/{id}/revisions: presigned PUTs for the HTML and the assets the game does not have yet. */
    createRevision: (gameId2, files) => request("POST", `${game(gameId2)}/revisions`, CreateRevisionResponse, files),
    /** PUTs `bytes` to a presigned upload with exactly its signed headers (retried twice). */
    upload: (target, bytes) => upload(target, bytes),
    /** POST /v1/games/{id}/revisions/{revisionId}/commit: verify, commit, make current (unless activate is false). */
    commitRevision: (gameId2, revisionId, body = {}) => request("POST", `${game(gameId2)}/revisions/${encodeURIComponent(revisionId)}/commit`, CommitRevisionResponse, body),
    /** GET /v1/games/{id}/revisions: committed revisions, newest first. */
    listRevisions: async (gameId2) => (await request("GET", `${game(gameId2)}/revisions`, RevisionsResponse)).revisions,
    /** PUT /v1/games/{id}/current: roll back (or forward) to a committed revision. */
    setCurrentRevision: (gameId2, revisionId) => request("PUT", `${game(gameId2)}/current`, GameRecord, { revisionId }),
    /**
     * Publishes a hashed bundle (index.html plus assets/{sha256}.{ext}, see hashAssets) as a new
     * revision: create, upload only what the server asks for (bounded concurrency, retries), commit.
     */
    async publishRevision(gameId2, bundle, opts = {}) {
      const files = await revisionFiles(bundle);
      const created = await request("POST", `${game(gameId2)}/revisions`, CreateRevisionResponse, files);
      const byName = new Map(bundle.files.map((file) => [file.path === "index.html" ? "r" : file.path.slice("assets/".length), file]));
      const targets = created.uploads.map((target) => {
        const name = target.key.includes("/r/") ? "r" : target.key.slice(target.key.lastIndexOf("/") + 1);
        const file = byName.get(name);
        if (!file) throw new AuthoringError("api", `The server asked for ${target.key}, which is not in the bundle.`);
        return { target: { ...target, path: file.path }, bytes: file.bytes };
      });
      const progress = {
        phase: "upload",
        filesDone: 0,
        filesTotal: targets.length,
        bytesDone: 0,
        bytesTotal: targets.reduce((n, t) => n + t.bytes.byteLength, 0),
        reused: files.assets.length + 1 - targets.length
      };
      opts.onProgress?.({ ...progress });
      await eachLimit(targets, concurrency, async ({ target, bytes }) => {
        await upload(target, bytes);
        progress.filesDone += 1;
        progress.bytesDone += bytes.byteLength;
        opts.onProgress?.({ ...progress });
      });
      opts.onProgress?.({ ...progress, phase: "publish" });
      const committed = await request("POST", `${game(gameId2)}/revisions/${created.revisionId}/commit`, CommitRevisionResponse, {
        capabilities: opts.capabilities ?? DEFAULT_GAME_CAPABILITIES,
        ...opts.activate === false ? { activate: false } : {},
        ...opts.gamePatch && { gamePatch: opts.gamePatch }
      });
      return { ...committed, uploaded: targets.length, reused: progress.reused };
    },
    /** Syncs the items p2freestyle.json declares (creates new ones; never overwrites price or status). */
    syncProducts: (gameId2, items) => request("PUT", `${game(gameId2)}/products`, SyncProductsResult, {
      // The declared fields the sync takes (images and draft/retired status are set in the creator dashboard).
      items: items.filter((i) => !i.retired).map(({ slug: slug2, name, description, priceBucks, scope, sortOrder }) => ({
        slug: slug2,
        name,
        priceBucks,
        ...description !== void 0 ? { description } : {},
        ...scope ? { scope } : {},
        ...sortOrder !== void 0 ? { sortOrder } : {}
      }))
    }),
    /** PUT /v1/games/{id}/slug. The old address redirects for a while. */
    changeSlug: (gameId2, slug2) => request("PUT", `${game(gameId2)}/slug`, GameRecord, { slug: slug2 }),
    /** Signed-in user (web app or friends panel): become the owner with a claim code. */
    claimGame: (code) => request("POST", "/v1/games/claim", GameRecord, { code }),
    /** Owner session or agent key only. */
    async deleteGame(gameId2) {
      await request("DELETE", game(gameId2), null);
    }
  };
}

// ../authoring/src/publish.ts
function slugWarningText(slug2, warning, given) {
  const why = warning === "taken" ? "is taken" : warning === "reserved" ? "is reserved" : `is not a valid slug (${SLUG_RULE})`;
  return `The slug "${slug2}" ${why}, so the game got ${given} instead. You can change it later.`;
}
function claimLink(url, code) {
  return `${url.replace(/#.*$/, "")}#${CLAIM_PARAM}=${encodeURIComponent(code)}`;
}
async function prepareRevision(bundle, notes) {
  let prepared = bundle;
  if (!await isHashedBundle(bundle)) {
    const result = await hashAssets(bundle);
    prepared = result.bundle;
    if (result.unreferenced.length && notes) {
      const shown = result.unreferenced.slice(0, 5).join(", ") + (result.unreferenced.length > 5 ? ` and ${result.unreferenced.length - 5} more` : "");
      notes.push(`Nothing references ${shown}: published under its hash, so only an import (\`import url from './x.png?url'\`) can reach it.`);
    }
  }
  throwIssues("invalid_bundle", "The game files cannot be published:", await revisionIssues(prepared));
  return prepared;
}
function checkPublishable(input, limits) {
  if (!limits.hostingEnabled) throw new AuthoringError("hosting_disabled", "This server does not host games.");
  validateBundle(input.bundle, limits);
  throwIssues("invalid_metadata", "The game metadata is not valid:", metadataIssues(input.metadata, limits));
  const images = [input.images?.cover, ...input.images?.screenshots ?? []].filter((i) => i !== void 0);
  for (const image of images) checkImage(image.path, image.bytes, limits);
  if ((input.images?.screenshots?.length ?? 0) > limits.screenshotsMax) {
    throw new AuthoringError("invalid_image", `At most ${limits.screenshotsMax} screenshots.`, { issues: [{ path: "screenshots", message: `at most ${limits.screenshotsMax}` }] });
  }
}
async function publish(options) {
  const { bundle, metadata, images = {}, credentials } = options;
  if (options.unlistedUntilClaimed && credentials && !("deployToken" in credentials)) {
    throw new AuthoringError("api", "Only an existing unlisted share can be updated with this command.");
  }
  const base = {
    server: options.server,
    ...options.fetch ? { fetch: options.fetch } : {},
    ...options.uploader ? { uploader: options.uploader } : {},
    ...options.concurrency ? { concurrency: options.concurrency } : {},
    ...options.signal ? { signal: options.signal } : {},
    ...options.solvePow ? { solvePow: options.solvePow } : {},
    ...options.onPowProgress ? { onPowProgress: options.onPowProgress } : {}
  };
  const anonymous = createClient(base);
  const limits = await anonymous.limits();
  checkPublishable({ bundle, metadata, images }, limits);
  const warnings = [];
  const revision = await prepareRevision(bundle, warnings);
  const revisionBytes = revision.files.reduce((n, f) => n + f.bytes.byteLength, 0);
  const revisionMax = credentials ? limits.revisionMaxBytes : limits.unclaimedRevisionMaxBytes;
  if (revisionBytes > revisionMax) {
    throw new AuthoringError("invalid_bundle", `The game is ${formatBytes(revisionBytes)}; ${credentials ? "a revision" : "an unclaimed game's revision"} can be at most ${formatBytes(revisionMax)}.`);
  }
  const details = {
    name: metadata.name,
    ...metadata.description !== void 0 ? { description: metadata.description } : {},
    ...metadata.tags !== void 0 ? { tags: metadata.tags } : {}
  };
  let client;
  let created;
  let gameId2;
  let deployToken;
  if (credentials && "deployToken" in credentials) {
    client = createClient({ ...base, credential: credentials.deployToken });
    gameId2 = credentials.gameId;
    deployToken = credentials.deployToken;
    if (options.unlistedUntilClaimed) {
      const existing = await client.getGame(gameId2);
      if (existing.claimed || !existing.unlistedUntilClaimed) {
        throw new AuthoringError("api", "This project is connected to a claimed or standard game. Sharing stopped before upload.");
      }
    }
  } else if (credentials?.gameId) {
    client = createClient({ ...base, ..."agentKey" in credentials ? { credential: credentials.agentKey } : {} });
    gameId2 = credentials.gameId;
  } else {
    const request = { ...details, ...options.desiredSlug !== void 0 ? { slug: options.desiredSlug } : {} };
    if (!credentials) {
      const game2 = options.unlistedUntilClaimed ? await anonymous.createUnlistedGame(details) : await anonymous.createAnonymousGame(request);
      if (options.unlistedUntilClaimed && !game2.unlistedUntilClaimed) {
        throw new AuthoringError("api", "The server did not confirm an unlisted share. No files were uploaded.");
      }
      created = { ...game2, claimLink: claimLink(game2.url, game2.claimCode) };
    } else {
      const owner = createClient({ ...base, ..."agentKey" in credentials ? { credential: credentials.agentKey } : {} });
      created = { ...await owner.createGame(request) };
    }
    gameId2 = created.gameId;
    deployToken = created.deployToken;
    client = deployToken ? createClient({ ...base, credential: deployToken }) : createClient({ ...base, ...credentials && "agentKey" in credentials ? { credential: credentials.agentKey } : {} });
    await options.onCreated?.(created);
    if (created.slugWarning && options.desiredSlug !== void 0) warnings.push(slugWarningText(options.desiredSlug, created.slugWarning, `"${created.slug}"`));
  }
  if (!created && options.desiredSlug !== void 0) {
    warnings.push(`The desired slug "${options.desiredSlug}" was ignored: it is used only when a game is created. Change an existing game's slug in its settings.`);
  }
  const patch = created ? {} : { ...details };
  const wantsImages = images.cover !== void 0 || (images.screenshots?.length ?? 0) > 0;
  if (wantsImages && !limits.uploadsEnabled) {
    warnings.push("The cover and screenshots were not uploaded: this server has image uploads turned off.");
  } else {
    if (images.cover) patch.coverKey = await client.uploadImage(gameId2, "cover", images.cover);
    if (images.screenshots?.length) {
      const keys = [];
      for (const shot of images.screenshots) keys.push(await client.uploadImage(gameId2, "screenshot", shot));
      patch.screenshotKeys = keys;
    }
  }
  const previous = limits.commitGamePatch ? void 0 : await client.getGame(gameId2);
  const capabilities = options.capabilities ?? metadataCapabilities(metadata);
  const published = await client.publishRevision(gameId2, revision, {
    capabilities,
    ...limits.commitGamePatch && { gamePatch: patch },
    ...options.onProgress ? { onProgress: options.onProgress } : {}
  });
  if (published.pageReady === false) warnings.push("The revision is saved. The server is retrying the public page, so the link may take a moment to work.");
  let game = published.game;
  if (!game) {
    const before = previous ?? await client.getGame(gameId2);
    game = { ...before, uploaded: true, hosting: before.hosting && {
      ...before.hosting,
      url: published.url,
      revisionId: published.revisionId,
      revisionNumber: published.number,
      frameUrl: published.frameUrl,
      publishedAt: published.publishedAt
    } };
    if (Object.keys(patch).length) {
      try {
        game = await client.updateGame(gameId2, patch);
      } catch {
        warnings.push("The revision is published, but this older server could not confirm the game page changes. Check the listing before editing it again.");
      }
    }
  }
  if (metadata.items?.length) {
    if (!game.claimed) {
      warnings.push("The items in p2freestyle.json were not synced: claim the game first, then publish again.");
    } else {
      try {
        const synced = await client.syncProducts(gameId2, metadata.items);
        for (const item of synced.items) for (const warning of item.warnings) warnings.push(`Item ${item.slug}: ${warning}.`);
      } catch (error) {
        warnings.push(`The items in p2freestyle.json were not synced: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }
  return {
    url: published.url,
    revisionId: published.revisionId,
    revisionNumber: published.number,
    frameUrl: published.frameUrl,
    uploaded: published.uploaded,
    reused: published.reused,
    gameId: gameId2,
    slug: game.hosting?.slug ?? created?.slug ?? "",
    created: created !== void 0,
    ...deployToken ? { deployToken } : {},
    ...created?.claimCode ? { claimCode: created.claimCode, claimUrl: created.claimUrl, claimLink: claimLink(published.url, created.claimCode), claimExpiresAt: created.claimExpiresAt } : {},
    publishedAt: published.publishedAt,
    ...published.pageReady === false ? { pageReady: false } : {},
    game,
    warnings,
    ...created?.slugWarning ? { slugWarning: created.slugWarning } : {}
  };
}

// ../authoring/src/node.ts
var MAX_WALK_FILES = 1e4;
var MAX_WALK_BYTES = 256 * 1024 * 1024;
async function readDirectoryBundle(dir, options = {}) {
  const root = resolve(dir);
  const rootStat = await stat(root).catch(() => null);
  if (!rootStat?.isDirectory()) throw new AuthoringError("invalid_bundle", `${dir} is not a folder.`);
  const files = [];
  let bytes = 0;
  async function visit(current) {
    const entries = await readdir(current, { withFileTypes: true });
    for (const entry of entries.sort((a, b) => a.name < b.name ? -1 : 1)) {
      if (entry.name.startsWith(".")) continue;
      const path = join(current, entry.name);
      const rel = relative(root, path).split(sep).join("/");
      let isDir = entry.isDirectory();
      let isFile = entry.isFile();
      if (entry.isSymbolicLink()) {
        const target = await stat(path).catch(() => null);
        isFile = target?.isFile() ?? false;
        isDir = false;
      }
      if (options.ignore?.(rel, isDir)) continue;
      if (isDir) {
        await visit(path);
      } else if (isFile) {
        const body = new Uint8Array(await readFile(path));
        bytes += body.byteLength;
        files.push({ path: rel, bytes: body });
        if (files.length > MAX_WALK_FILES || bytes > MAX_WALK_BYTES) {
          throw new AuthoringError("invalid_bundle", `${dir} holds far more than a game can publish (over ${files.length} files). Publish the build output folder.`);
        }
      }
    }
  }
  await visit(root);
  return createBundle(files);
}
async function readProjectMetadata(dir, limits = {}) {
  const file = join(resolve(dir), METADATA_FILE);
  let text;
  try {
    text = await readFile(file, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
  const metadata = parseMetadata(text, limits);
  const images = await loadMetadataImages(metadata, async (path) => new Uint8Array(await readFile(join(dirname(file), path))), limits);
  return { metadata, images, file };
}
var STORED_GAME_FILE = ".p2freestyle/game.json";
async function readStoredGame(projectDir) {
  const file = join(resolve(projectDir), STORED_GAME_FILE);
  let value;
  try {
    value = JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw new AuthoringError("invalid_metadata", `${STORED_GAME_FILE} is not valid JSON. Delete it to publish as a new game.`, { cause: error });
  }
  const game = value;
  if (!game || typeof game.server !== "string" || typeof game.gameId !== "string" || game.deployToken !== void 0 && typeof game.deployToken !== "string") {
    throw new AuthoringError("invalid_metadata", `${STORED_GAME_FILE} is missing server or gameId. Delete it to publish as a new game.`);
  }
  return game;
}
async function writeStoredGame(projectDir, game) {
  const root = resolve(projectDir);
  const dir = join(root, ".p2freestyle");
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, ".gitignore"), "# Deploy credentials for this game. Never commit them.\n*\n");
  const file = join(root, STORED_GAME_FILE);
  await writeFile(file, `${JSON.stringify(game, null, 2)}
`, { mode: 384 });
  await chmod(file, 384).catch(() => {
  });
  return { gitignoreUpdated: await ensureGitignored(root) };
}
async function ensureGitignored(root) {
  const file = join(root, ".gitignore");
  const text = await readFile(file, "utf8").catch(() => "");
  const covered = text.split(/\r?\n/).map((line) => line.trim()).some((line) => [".p2freestyle", ".p2freestyle/", "/.p2freestyle", "/.p2freestyle/", ".p2freestyle/*"].includes(line));
  if (covered) return false;
  await writeFile(file, `${text}${text && !text.endsWith("\n") ? "\n" : ""}.p2freestyle/
`);
  return true;
}

// src/project.ts
import { spawn } from "node:child_process";
import { existsSync as existsSync2 } from "node:fs";
import { join as join3, resolve as resolve3 } from "node:path";
import { fileURLToPath as fileURLToPath2 } from "node:url";

// src/game-server.ts
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname as dirname2, join as join2, resolve as resolve2 } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
var SCRIPT_EXT = import.meta.url.endsWith(".ts") ? ".ts" : ".js";
var RUNNER = fileURLToPath(new URL(`./vite-runner${SCRIPT_EXT}`, import.meta.url));
var VITE_CONFIGS = ["vite.config.js", "vite.config.mjs", "vite.config.ts", "vite.config.mts", "vite.config.cjs", "vite.config.cts"];
function readPackageJson(dir) {
  try {
    return JSON.parse(readFileSync(join2(dir, "package.json"), "utf8"));
  } catch {
    return null;
  }
}
function isViteProject(dir) {
  if (VITE_CONFIGS.some((file) => existsSync(join2(dir, file)))) return true;
  const pkg = readPackageJson(dir);
  if (!pkg) return false;
  return ["dependencies", "devDependencies"].some((field) => Boolean(pkg[field]?.vite));
}
var esmTarget = (value) => typeof value === "string" ? value : value ? esmTarget(value.import) ?? esmTarget(value.default) : void 0;
function findViteEntry(dir) {
  try {
    const require2 = createRequire(join2(resolve2(dir), "package.json"));
    const pkgPath = require2.resolve("vite/package.json");
    const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
    const target = esmTarget(pkg.exports?.["."]);
    return target ? pathToFileURL(join2(dirname2(pkgPath), target)).href : null;
  } catch {
    return null;
  }
}
function usesSdkSource(dir) {
  for (let current = resolve2(dir); ; current = dirname2(current)) {
    const sdk = join2(current, "node_modules", "@playzip", "sdk");
    if (existsSync(join2(sdk, "package.json"))) {
      try {
        return existsSync(join2(realpathSync(sdk), "src", "index.ts"));
      } catch {
        return false;
      }
    }
    if (dirname2(current) === current) return false;
  }
}

// src/args.ts
var UsageError = class extends Error {
  command;
  constructor(message, command) {
    super(message);
    this.name = "UsageError";
    this.command = command;
  }
};
var gameDir = { type: "string", value: "dir", description: "Game directory (default: current directory)" };
var json = { type: "boolean", description: "Print one JSON object instead of text" };
var serverOption = { type: "string", value: "url", description: "Phase Two Freestyle server (default: $P2FREESTYLE_SERVER, else the one in .p2freestyle/game.json, else https://play.zip)" };
var keyOption = { type: "string", value: "p2a_\u2026", description: "Agent key (default: $P2FREESTYLE_KEY), or a deploy token (p2d_\u2026) with --game" };
var gameOption = { type: "string", value: "id", description: "An existing game's ID (a UUID) to use with --key (default: the game in .p2freestyle/game.json)" };
var networkOptions = {
  latency: { type: "string", value: "ms", description: "Simulated players' one-way delay each way (round trip about twice this; default 0)" },
  jitter: { type: "string", value: "ms", description: "Each message's delay varies by up to this much either way (default 0)" },
  loss: { type: "string", value: "percent", description: "Messages lost, 0 to 100: unreliable ones never arrive, reliable ones a round trip later (default 0)" },
  bandwidth: { type: "string", value: "bytes/s", description: "Each simulated player's bandwidth each way; past 1 MiB queued, sends throw congested (default unlimited)" },
  seed: { type: "string", value: "n", description: "Seed for the random loss and jitter, to repeat a run exactly" }
};
var COMMANDS = {
  init: {
    summary: "Create a new multiplayer game from the dots template",
    usage: "p2freestyle init <dir> [--name my-game] [--json]",
    options: { name: { type: "string", value: "name", description: "Project name: package.json, page title and p2freestyle.json (default: from the directory name)" }, json }
  },
  dev: {
    summary: "Serve the game in local mode: no backend, no sign-in; host and add simulated players in one tab",
    usage: "p2freestyle dev [--port 5173] [--game-dir .] [--latency 80 --jitter 20 --loss 2]",
    options: {
      port: { type: "string", value: "n", description: "Port for the game dev server (default: a free port)" },
      "game-dir": gameDir,
      verbose: { type: "boolean", description: "Show the game dev server's output" },
      ...networkOptions
    }
  },
  playtest: {
    summary: "Play the game in local mode in one browser page (the host plus simulated players) and check that it works",
    usage: "p2freestyle playtest [--players 2] [--scenario file] [--latency 80 --jitter 20 --loss 2] [--json] [--headed] [--url game-url]",
    options: {
      ...networkOptions,
      players: { type: "string", value: "n", description: "Players, 2 to 16, the page's own included (default 2)" },
      scenario: { type: "string", value: "file", description: "Custom scenario module (default: the built-in scenario)" },
      json,
      headed: { type: "boolean", description: "Show the browser window" },
      url: { type: "string", value: "game-url", description: "Use a running `p2freestyle dev` game URL instead of starting one" },
      "game-dir": gameDir,
      timeout: { type: "string", value: "seconds", description: "Give up after this long (default 120)" },
      verbose: { type: "boolean", description: "Show the game dev server's output" }
    }
  },
  doctor: {
    summary: "Check the project setup and the SDK wiring",
    usage: "p2freestyle doctor [--game-dir .] [--playtest] [--json]",
    options: { "game-dir": gameDir, playtest: { type: "boolean", description: "Also run the default two-player playtest" }, json }
  },
  register: {
    summary: "Register a game hosted elsewhere; saves its game ID in p2freestyle.json for createPhaseTwoFreestyle({ gameId })",
    usage: 'p2freestyle register --origin https://mygame.example [--server url] [--name "My Game"] [--json]',
    options: {
      server: { type: "string", value: "url", description: "Phase Two Freestyle server (default: $P2FREESTYLE_SERVER, else https://play.zip)" },
      origin: { type: "string", value: "url", description: "Where your game is deployed, e.g. https://mygame.example" },
      name: { type: "string", value: "text", description: "Game name shown to players (default: package.json name)" },
      "game-id": { type: "string", value: "id", description: "Add this origin to an existing game (its UUID; default: p2freestyle.json's gameId, else a new game)" },
      "game-dir": gameDir,
      json
    }
  },
  publish: {
    summary: "Build the game and publish it on the Phase Two Freestyle server; prints the link (and a claim code for a new game)",
    usage: "p2freestyle publish [dir] [--unlisted] [--server url] [--key p2a_\u2026] [--json]",
    options: {
      server: serverOption,
      key: keyOption,
      game: gameOption,
      unlisted: { type: "boolean", description: "Share by link until the game is claimed. Refuses updates to standard or claimed games." },
      "skip-build": { type: "boolean", description: "Publish dist/ as it is, without running the build" },
      json
    }
  },
  rollback: {
    summary: "Make an earlier revision of the published game current again (every revision is kept); without --to, list them",
    usage: "p2freestyle rollback [--to <number|id>] [--game-dir .] [--server url] [--key p2a_\u2026] [--json]",
    options: {
      to: { type: "string", value: "number|id", description: "The revision to make current: its number (1, 2, 3 \u2026) or its ID" },
      "game-dir": { type: "string", value: "dir", description: "Project directory with .p2freestyle/game.json (default: current directory)" },
      server: serverOption,
      key: keyOption,
      game: gameOption,
      json
    }
  },
  "hash-assets": {
    summary: "Rename every file of a build to assets/{sha256}.{ext} and rewrite the references (for builds without @playzip/vite-plugin)",
    usage: "p2freestyle hash-assets [dir] [--json]",
    options: { json }
  },
  pack: {
    summary: "Build the game and write a zip to upload on the website (no network)",
    usage: "p2freestyle pack [dir] [-o game.zip] [--server url] [--json]",
    options: {
      output: { type: "string", short: "o", value: "file", description: "Zip to write (default: game.zip in the current directory)" },
      server: { type: "string", value: "url", description: "Phase Two Freestyle server the game will run on and whose website takes the zip (default: $P2FREESTYLE_SERVER, else https://play.zip)" },
      "skip-build": { type: "boolean", description: "Pack dist/ as it is, without running the build" },
      json
    }
  },
  game: {
    summary: "Show or change the published game's page: info, set, cover, screenshots, slug",
    usage: "p2freestyle game info | set [--name text] [--description text] [--tags a,b] | cover <file> | screenshots <files...> | slug <new-slug> [--json]",
    options: {
      name: { type: "string", value: "text", description: "set: the game name" },
      description: { type: "string", value: "text", description: "set: the description" },
      tags: { type: "string", value: "a,b", description: "set: comma-separated tags (lowercase words with dashes)" },
      "game-dir": { type: "string", value: "dir", description: "Project directory with .p2freestyle/game.json and p2freestyle.json (default: current directory)" },
      server: serverOption,
      key: keyOption,
      game: gameOption,
      json
    }
  }
};

// src/errors.ts
var CliError = class extends Error {
  code;
  apiCode;
  constructor(code, message, options = {}) {
    super(message);
    this.name = "CliError";
    this.code = code;
    this.apiCode = options.apiCode;
  }
};
function errorJson(error, usage) {
  if (error instanceof AuthoringError) {
    return {
      code: error.code,
      message: error.message,
      ...error.apiCode ? { apiCode: error.apiCode } : {},
      ...error.retryAfterSeconds !== void 0 ? { retryAfterSeconds: error.retryAfterSeconds } : {},
      ...error.issues.length ? { issues: error.issues } : {}
    };
  }
  if (error instanceof UsageError) return { code: "usage", message: error.message, ...usage ? { usage } : {} };
  if (error instanceof CliError) return { code: error.code, message: error.message, ...error.apiCode ? { apiCode: error.apiCode } : {} };
  return { code: "error", message: error instanceof Error ? error.message : String(error) };
}
async function jsonErrors(json2, out, fn) {
  try {
    return await fn();
  } catch (error) {
    if (!json2) throw error;
    out.stdout(JSON.stringify({ ok: false, error: errorJson(error) }));
    return 1;
  }
}

// src/project.ts
var BUILD_RUNNER = fileURLToPath2(new URL(`./vite-build${SCRIPT_EXT}`, import.meta.url));
function run(command, args, cwd, env, log) {
  return new Promise((done, fail) => {
    const child = spawn(command, args, { cwd, env: { ...process.env, ...env, FORCE_COLOR: "0" }, stdio: ["ignore", "pipe", "pipe"], shell: process.platform === "win32" });
    const recent = [];
    const pipe = (stream) => {
      let buffer = "";
      stream.setEncoding("utf8");
      stream.on("data", (chunk) => {
        buffer += chunk;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          recent.push(line);
          if (recent.length > 30) recent.shift();
          log(line);
        }
      });
    };
    pipe(child.stdout);
    pipe(child.stderr);
    child.on("error", fail);
    child.on("close", (code) => code === 0 ? done() : fail(new CliError("build_failed", `The build failed (exit ${code}).
${recent.join("\n")}`)));
  });
}
function buildEnv(server) {
  return server ? { VITE_P2FREESTYLE_SERVER: server } : {};
}
async function buildProject(dir, options) {
  if (!isViteProject(dir)) return { outDir: dir, vite: false };
  const outDir = join3(dir, "dist");
  if (!options.build) return { outDir, vite: true };
  const env = buildEnv(options.server);
  const vars = Object.entries(env).map(([k, v]) => `${k}=${v}`).join(", ");
  const script = readPackageJson(dir)?.scripts?.build?.trim();
  if (script && script !== "vite build") {
    options.log(`Building with "npm run build" (${vars})`);
    await run("npm", ["run", "build"], dir, env, options.log);
  } else {
    const entry = findViteEntry(dir);
    if (!entry) throw new CliError("not_installed", `Vite is not installed in ${dir}. Run "npm install" there first.`);
    options.log(`Building with Vite (${vars})`);
    const source = usesSdkSource(dir);
    await run(process.execPath, [...source ? ["--conditions=p2freestyle-source"] : [], BUILD_RUNNER, entry, source ? "1" : "0"], dir, env, options.log);
  }
  if (!existsSync2(join3(outDir, "index.html"))) throw new CliError("build_failed", `The build did not write ${join3(outDir, "index.html")}. Publish builds into dist/.`);
  return { outDir, vite: true };
}
var NOT_GAME_FILES = /* @__PURE__ */ new Set(["node_modules", "p2freestyle.json", "package.json", "package-lock.json"]);
async function readGameFiles(build) {
  const skipped = [];
  const bundle = await readDirectoryBundle(build.outDir, {
    ignore: (path, isDirectory) => {
      if (build.vite) return false;
      if (NOT_GAME_FILES.has(path.split("/")[0]) || path.endsWith(".zip")) return true;
      if (isDirectory || contentTypeOf(path)) return false;
      skipped.push(path);
      return true;
    }
  });
  return { bundle, skipped };
}
function skippedWarning(skipped) {
  if (!skipped.length) return [];
  const shown = skipped.length > 5 ? `${skipped.slice(0, 5).join(", ")} and ${skipped.length - 5} more` : skipped.join(", ");
  return [`Not published: ${shown} (not files a website serves; html, js, css, images, audio and the like are).`];
}
var EXAMPLE_METADATA = '{ "name": "Space Flags", "description": "Capture the flag in orbit", "tags": ["fps", "multiplayer"] }';
function gameDetails(dir, bundle, project) {
  if (isSingleHtmlBundle(bundle)) {
    const [file] = bundle.files;
    const extracted = extractEmbeddedMetadataBytes(file.bytes);
    if (extracted.found) {
      throwEmbeddedIssues(extracted, file.path);
      if (project) {
        throw new CliError("metadata_conflict", `${file.path} embeds the game's details and ${project.file} exists too. Keep one of them: remove the embedded block, or p2freestyle.json.`);
      }
      const metadata = extracted.metadata;
      const { desiredSlug, ...details } = metadata;
      return {
        bundle: createBundle([{ path: "index.html", bytes: extracted.bytes }]),
        metadata: details,
        images: { ...extracted.cover ? { cover: extracted.cover } : {}, screenshots: [] },
        embedded: { file: file.path, removedBytes: extracted.removedBytes, ...desiredSlug !== void 0 ? { desiredSlug } : {} }
      };
    }
    const single = createBundle([{ path: "index.html", bytes: file.bytes }]);
    if (project) return { bundle: single, metadata: project.metadata, images: project.images };
    throw new CliError("no_metadata", `No p2freestyle.json in ${dir}, and ${file.path} has no embedded game details. Create p2freestyle.json with at least the game's name, e.g.
  ${EXAMPLE_METADATA}
or embed the details in the HTML file (see "Single HTML file" in https://play.zip/docs/agents/publishing.md).`);
  }
  if (!project) throw new CliError("no_metadata", `No p2freestyle.json in ${dir}. Create one with at least the game's name, e.g.
  ${EXAMPLE_METADATA}`);
  return { bundle, metadata: project.metadata, images: project.images };
}
function embeddedSummary(details) {
  const embedded = details.embedded;
  if (!embedded) return void 0;
  const { metadata, images } = details;
  const parts = [`name "${metadata.name}"`];
  if (metadata.description) parts.push("a description");
  if (metadata.tags?.length) parts.push(`tags ${metadata.tags.join(", ")}`);
  if (metadata.players) parts.push(`players ${metadata.players.min}-${metadata.players.max}`);
  if (metadata.modes?.length) parts.push(`modes ${gameModes(metadata).map((m) => m.name).join(", ")}`);
  if (metadata.voice) parts.push("voice chat");
  if (images.cover) parts.push(`game art (${formatBytes(images.cover.bytes.byteLength)})`);
  if (embedded.desiredSlug) parts.push(`desired slug "${embedded.desiredSlug}"`);
  return `Read the game details embedded in ${embedded.file}: ${parts.join(", ")}. Removed ${formatBytes(embedded.removedBytes)} from index.html before upload.`;
}
function embeddedJson(details) {
  const embedded = details.embedded;
  if (!embedded) return void 0;
  return {
    file: embedded.file,
    removedBytes: embedded.removedBytes,
    name: details.metadata.name,
    ...details.metadata.description !== void 0 ? { description: details.metadata.description } : {},
    ...details.metadata.tags !== void 0 ? { tags: details.metadata.tags } : {},
    ...details.metadata.players !== void 0 ? { players: details.metadata.players } : {},
    ...details.metadata.joinInProgress !== void 0 ? { joinInProgress: details.metadata.joinInProgress } : {},
    ...details.metadata.modes !== void 0 ? { modes: details.metadata.modes } : {},
    ...details.metadata.voice !== void 0 ? { voice: details.metadata.voice } : {},
    ...embedded.desiredSlug !== void 0 ? { desiredSlug: embedded.desiredSlug } : {},
    gameArt: details.images.cover ? { contentType: details.images.cover.contentType, bytes: details.images.cover.bytes.byteLength } : null
  };
}
function isLoopbackServer(server) {
  try {
    const host = new URL(server).hostname;
    return host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host.endsWith(".localhost");
  } catch {
    return false;
  }
}
function serverOrigin(server) {
  let url;
  try {
    url = new URL(server);
  } catch {
  }
  if (!url || url.protocol !== "http:" && url.protocol !== "https:") {
    throw new CliError("bad_server", `P2FREESTYLE_SERVER must be a URL such as https://play.zip (got "${server}").`);
  }
  return url.origin;
}
async function chooseServer(dir, flag) {
  const stored = await readStoredGame(dir);
  const env = process.env.P2FREESTYLE_SERVER?.trim() || void 0;
  const server = serverOrigin(flag ?? env ?? stored?.server ?? DEFAULT_SERVER);
  if (!stored) return { server, stored: null, replacing: null };
  const storedServer = new URL(stored.server).origin;
  if (storedServer === server) return { server, stored, replacing: null };
  if (isLoopbackServer(storedServer)) return { server, stored: null, replacing: stored };
  throw new CliError("server_mismatch", `This project is published to ${storedServer} (.p2freestyle/game.json), not ${server}. Use --server ${storedServer}, or move .p2freestyle/game.json away to publish a separate game.`);
}
function resolveDir(dir) {
  const path = resolve3(dir);
  if (!existsSync2(path)) throw new CliError("not_found", `${dir} does not exist.`);
  return path;
}
function chooseKey(flag) {
  const key = flag ?? (process.env.P2FREESTYLE_KEY?.trim() || void 0);
  if (key !== void 0 && !/^p2[ad]_[A-Za-z0-9_-]{43}$/.test(key)) {
    throw new CliError("bad_key", "The key must be an agent key (p2a_\u2026) or a deploy token (p2d_\u2026), exactly as copied from the Phase Two Freestyle website.");
  }
  return key;
}

// src/source-scan.ts
import { readdir as readdir2, readFile as readFile2, stat as stat2 } from "node:fs/promises";
import { join as join4, relative as relative2 } from "node:path";
var SKIP = /* @__PURE__ */ new Set(["node_modules", "dist", "build", ".git", ".p2freestyle", "coverage", ".vite", "test-results", "playwright-report"]);
var SOURCE = /\.(?:[cm]?[jt]sx?|vue|svelte|html)$/;
var MAX_FILES = 2e3;
var MAX_BYTES = 1024 * 1024;
async function readSources(root) {
  const files = [];
  const envFiles = [];
  let truncated = false;
  async function visit(dir) {
    let entries;
    try {
      entries = await readdir2(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (files.length >= MAX_FILES) {
        truncated = true;
        return;
      }
      const path = join4(dir, entry.name);
      if (entry.isDirectory()) {
        if (!SKIP.has(entry.name) && !entry.name.startsWith(".")) await visit(path);
        continue;
      }
      if (!entry.isFile()) continue;
      const isEnv = /^\.env(\..+)?$/.test(entry.name);
      if (!isEnv && !SOURCE.test(entry.name)) continue;
      if ((await stat2(path)).size > MAX_BYTES) {
        truncated = true;
        continue;
      }
      const file = { path: relative2(root, path), text: await readFile2(path, "utf8") };
      (isEnv ? envFiles : files).push(file);
    }
  }
  await visit(root);
  return { files, envFiles, truncated };
}
function createCalls(files) {
  const calls = [];
  for (const file of files) {
    for (const match of file.text.matchAll(/createPhaseTwoFreestyle\s*(?:<[^>]*>)?\s*\(/g)) {
      let depth = 1;
      let i = match.index + match[0].length;
      const start = i;
      for (; i < file.text.length && depth > 0 && i - start < 4e3; i++) {
        const c = file.text[i];
        if (c === "(") depth++;
        else if (c === ")") depth--;
      }
      calls.push({ path: file.path, args: file.text.slice(start, i - 1) });
    }
  }
  return calls;
}
function literalGameId(files) {
  const ids = /* @__PURE__ */ new Set();
  for (const call of createCalls(files)) {
    const m = /gameId\s*:\s*(['"`])([^'"`$]+)\1/.exec(call.args);
    if (m) ids.add(m[2]);
  }
  return ids.size === 1 ? [...ids][0] : null;
}
function multiplayerCalls(files) {
  return files.filter((f) => /\.(?:host|matchmake|openPlatform)\s*\(/.test(f.text)).map((f) => f.path);
}

// src/commands/publish.ts
function explainAuthFailure(error, via) {
  if (error instanceof AuthoringError && error.code === "api" && error.apiCode === "unauthorized") {
    throw new AuthoringError("api", via === "stored" ? "The deploy token in .p2freestyle/game.json was refused (revoked or expired). Ask the game's owner for a new deploy token or use their agent key (P2FREESTYLE_KEY), or move .p2freestyle/game.json away to publish a new game." : "The key was refused (revoked, expired, or not for this server). Ask for a new agent key.", { status: error.status ?? 401, apiCode: "unauthorized" });
  }
  throw error;
}
var date = (ms) => new Date(ms).toISOString().slice(0, 10);
async function publishCommand(options, out) {
  return jsonErrors(options.json, out, async () => {
    const dir = resolveDir(options.dir);
    const project = await readProjectMetadata(dir);
    const { server, stored, replacing } = await chooseServer(dir, options.server);
    if (options.unlistedUntilClaimed && (options.key || options.game || replacing)) {
      throw new CliError("game_mismatch", "Use a new project or the stored credentials for this unlisted share.");
    }
    const key = options.unlistedUntilClaimed ? void 0 : chooseKey(options.key);
    if (replacing) out.stderr(`Replacing .p2freestyle/game.json, which was for another server (${replacing.server}).`);
    let credentials;
    if (stored) {
      if (options.game && options.game !== stored.gameId) throw new CliError("game_mismatch", `This project publishes game ${stored.gameId} (.p2freestyle/game.json), not ${options.game}.`);
      if (stored.deployToken) credentials = { deployToken: stored.deployToken, gameId: stored.gameId };
      else if (key?.startsWith("p2a_")) credentials = { agentKey: key, gameId: stored.gameId };
      else throw new CliError("missing_deploy_token", `.p2freestyle/game.json has no deploy token for game ${stored.gameId}. Set P2FREESTYLE_KEY to the owner's agent key.`);
    } else if (key?.startsWith("p2a_")) {
      credentials = { agentKey: key, ...options.game ? { gameId: options.game } : {} };
    } else if (key) {
      if (!options.game) throw new CliError("game_required", "A deploy token (p2d_\u2026) needs --game <id>: the game it belongs to.");
      credentials = { deployToken: key, gameId: options.game };
    } else if (options.game) {
      throw new CliError("key_required", "--game needs a key: set P2FREESTYLE_KEY (or --key) to an agent key that owns that game.");
    }
    const build = await buildProject(dir, { server, build: options.build, log: out.stderr });
    const files = await readGameFiles(build);
    const details = gameDetails(dir, files.bundle, project);
    const { bundle, metadata, images } = details;
    const desiredSlug = details.embedded?.desiredSlug;
    const summary = embeddedSummary(details);
    if (summary && !options.json) out.stderr(summary);
    const sources = (await readSources(dir)).files;
    const inCode = literalGameId(sources);
    const warnings = skippedWarning(files.skipped);
    if (multiplayerCalls(sources).length && !isMultiplayer(metadata)) {
      warnings.push('The code calls host, matchmake or openPlatform, but p2freestyle.json declares no "players" with a max above 1, so Phase Two lists this game as single player. Add e.g. "players": { "min": 1, "max": 8 } and publish again.');
    }
    let saved = stored;
    const save = async (game) => {
      saved = game;
      const { gitignoreUpdated } = await writeStoredGame(dir, game);
      if (gitignoreUpdated) out.stderr("Added .p2freestyle/ to .gitignore (it holds the deploy token).");
    };
    let result;
    try {
      result = await publish({
        ...options.unlistedUntilClaimed && { unlistedUntilClaimed: true },
        server,
        bundle,
        metadata,
        images,
        ...credentials ? { credentials } : {},
        ...desiredSlug !== void 0 ? { desiredSlug } : {},
        onCreated: (game) => save({
          server,
          gameId: game.gameId,
          slug: game.slug,
          url: game.url,
          ...game.deployToken ? { deployToken: game.deployToken } : {},
          ...game.claimCode ? { claimCode: game.claimCode, claimUrl: game.claimUrl, claimExpiresAt: game.claimExpiresAt } : {}
        }),
        onProgress: (p) => {
          if (p.phase === "upload" && p.filesDone === p.filesTotal) out.stderr(`Uploaded ${p.filesTotal} ${p.filesTotal === 1 ? "file" : "files"}${p.reused ? ` (${p.reused} unchanged ${p.reused === 1 ? "asset" : "assets"} reused)` : ""}.`);
        }
      });
    } catch (error) {
      explainAuthFailure(error, stored?.deployToken ? "stored" : "key");
    }
    warnings.push(...result.warnings);
    if (inCode && inCode !== result.gameId) {
      warnings.push(`The code calls createPhaseTwoFreestyle({ gameId: '${inCode}' }), but this game's ID is ${result.gameId}. Remove gameId from createPhaseTwoFreestyle() (hosted games are found from their address) and publish again, or multiplayer will not work online.`);
    }
    const previous = saved;
    const claimed = result.game.claimed;
    const claim = !claimed && previous?.claimCode ? { claimCode: previous.claimCode, claimUrl: previous.claimUrl, claimExpiresAt: previous.claimExpiresAt } : void 0;
    await save({
      server,
      gameId: result.gameId,
      slug: result.slug,
      url: result.url,
      ...result.deployToken ? { deployToken: result.deployToken } : previous?.deployToken ? { deployToken: previous.deployToken } : {},
      ...claim ?? {}
    });
    const link = claim ? claimLink(result.url, claim.claimCode) : void 0;
    if (options.json) {
      out.stdout(JSON.stringify({
        ...result.game.unlistedUntilClaimed && { unlistedUntilClaimed: true },
        ok: true,
        url: result.url,
        gameId: result.gameId,
        slug: result.slug,
        name: result.game.name,
        created: result.created,
        claimed,
        uploaded: result.uploaded,
        reused: result.reused,
        revisionId: result.revisionId,
        revisionNumber: result.revisionNumber,
        ...claim && link ? { claimLink: link, claimCode: claim.claimCode, claimUrl: claim.claimUrl, claimExpiresAt: claim.claimExpiresAt } : {},
        ...details.embedded ? { embedded: embeddedJson(details) } : {},
        ...result.slugWarning ? { slugWarning: result.slugWarning } : {},
        server,
        warnings
      }));
      return 0;
    }
    const lines = [`${result.created ? "Published" : "Updated"} "${result.game.name}" (revision #${result.revisionNumber}): ${result.url}`, ""];
    if (result.game.unlistedUntilClaimed) lines.push("Unlisted until claimed. Anyone with the play link can play. Keep the claim details private.");
    if (claim && link) {
      lines.push(
        "Private owner handoff. This link includes the claim code:",
        `  ${link}`,
        "",
        `  Claim code:  ${claim.claimCode}   (the game is deleted on ${date(claim.claimExpiresAt)} unless someone claims it)`,
        `  Claim page:  ${claim.claimUrl}`,
        `  Play link:   ${result.url}`,
        "",
        "The user signs in and enters the code (in the game, or on the claim page) to own the game."
      );
    } else if (claimed && result.created) {
      lines.push("The game belongs to the account of the agent key, so no claim code is needed. Give the user the link.");
    } else {
      lines.push(`Give the user the link: ${result.url}`);
    }
    if (saved) lines.push("", `Saved in ${relative3(process.cwd(), `${dir}/.p2freestyle/game.json`) || ".p2freestyle/game.json"} (gitignored). Run "p2freestyle publish" again to update this game, "p2freestyle rollback" to go back to an earlier revision.`);
    for (const warning of warnings) lines.push("", `Note: ${warning}`);
    out.stdout(lines.join("\n"));
    return 0;
  });
}

// src/share.ts
if (process.argv.length > 2) {
  console.error("Run playzip-share without arguments in the game directory. It returns JSON and keeps the game unlisted until claimed.");
  process.exitCode = 2;
} else {
  process.exitCode = await publishCommand({
    dir: ".",
    server: DEFAULT_SERVER,
    unlistedUntilClaimed: true,
    build: true,
    json: true
  }, { stdout: console.log, stderr: console.error });
}
