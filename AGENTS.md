# AGENTS.md

How coding agents should use AI Media Studio (AIMS) from this repo.

## Prefer non-interactive flags

Never wait for a prompt. Pass every input as a flag or env var.

```bash
aims login --key "$AIMS_API_KEY"
aims whoami --json
aims models --type image --json
aims image "a red panda astronaut, studio lighting" --aspect-ratio 16:9 --json
aims video "drone shot over snowy mountains" --duration 6 --json
```

Missing key? Fail and show the user:

```text
aims login --key <aims_key>
export AIMS_API_KEY=<aims_key>
```

Do not run bare `aims login` from an agent: interactive no-key login opens a browser, while non-TTY no-key login refuses. Only start `aims login --web --no-browser` when the user explicitly wants browser approval, then give them the printed URL. `--web` opts in without a TTY; `--no-browser` prevents automatic opening; `--paste` keeps the prior interactive key prompt. Command-local/global `--key` and `AIMS_API_KEY` take priority. Browser login uses S256 PKCE, random state, and a five-minute ephemeral loopback callback; failure or cancellation never saves a key. Keys are validated with `GET /images/generate` and saved with mode `0600`. `--web` and `--paste` ignore `AIMS_API_KEY`.

## Discover incrementally

```bash
aims --help
aims image --help
aims-mcp --help
aims-mcp --list-tools
```

Every `--help` includes copy-pasteable Examples.

## JSON and pipes

- `--json` (or `AIMS_OUTPUT=json`) prints machine-readable JSON on stdout.
- `--print url` prints only completed result URL(s), one per line, for chaining.
- Progress goes to stderr. `--quiet` silences it.
- `--stdin` reads the prompt from stdin. `-` as the prompt does the same.
- `--dry-run` prints the request body and exits 0 without spending credits.

```bash
echo "a red panda astronaut" | aims image --stdin --json
model=$(aims models --type video --print url | grep /image-to-video | head -1)
url=$(aims image "a red panda astronaut" --print url) &&
  aims video "slow cinematic push-in" --model "$model" --image-url "$url" --duration 5 --json
```

Image failures, including partial batches, exit 1 after printing results. Keep completed images and retry only images with `status: "failed"`; images still `generating` are reported separately. Download errors retain the generated URLs; download those URLs again instead of regenerating.

Upload local source images with `aims upload ./photo.png --print url`. MCP `upload_image` takes supplied raw `image_base64` contents and an optional `filename`; it reads no local files. Uploads require `media:write` and accept raster images up to 20 MiB. Use the returned workspace URL for image references; arbitrary external image URLs are not accepted.

## MCP

Prefer the hosted HTTP server: **https://app.ai-media-studio.com/mcp**. The plugin and project `.mcp.json` use it without key environment variables. An OAuth-capable client handles browser approval. Approval requires a workspace **owner/admin**; every CLI/MCP connection is an ordinary workspace API key revocable under **Workspace Settings → API** (API Keys), sharing workspace credits and scopes. `aims logout` removes only the local saved key; `aims logout --revoke` also revokes it on the server.

Optional local stdio server: `npx -y @ai-media-studio/mcp` (`aims-mcp` when installed). Register with `AIMS_API_KEY` or a prior browser/manual `aims login`. It forwards to the hosted server, so both offer the same tools and the same current models. Claude-style config uses `mcpServers`; VS Code's `.vscode/mcp.json` uses `servers` instead. See `packages/mcp/README.md` for separate examples.

Tools return JSON: `url`, `id`, `credits_used`, `credits_remaining`.

1. `get_account` if you need credits/scopes.
2. `list_models` to pick a live model id.
3. `upload_image` for local source images, then `generate_image` / `edit_image` / `generate_video`.
4. `get_media` for a generation that is still running.
5. Return hosted URLs and credit usage to the user.

## Results you must not retry

- `status: "generating"` (an image in an HTTP 202 batch, or a video error with `media_id`): still running and charged if it completes. Check it with `aims media <id> --json` or MCP `get_media`; never generate it again.
- 402 `PAID_PLAN_REQUIRED`: the workspace needs a paid plan, even with credits left. 402 without a code: not enough credits.
- 400 `MAX_CREDITS_EXCEEDED`: refused before charging; the price is in `required`.
- 410: the model is discontinued. Pick a current one with `list_models`.
- CLI code `CLIENT_TIMEOUT`: no answer in time; the generation may still complete and be charged.

The CLI prints the HTTP status, the `code`, any `media_id`, and a hint for each of these on stderr, and in JSON with `--json`.

## Price checks and folders

Check `generation_access` before uploading. Use `quote_generation` with the exact settings inside `request`, including `kind` (image, edit or video). Put the optional `max_credits` at the top level. The CLI equivalent is `--quote --json`. Stop if `can_generate` is false. Honor the approved price using `max_credits` on the paid call.

Run `aims batch --help` before a folder job. Without stage flags it plans locally. Get upload and spend approval before `--sample`. Review the first result and wait for approval before `--approve-rest`. Keep the same arguments and private output folder on resume.

## Models

This repo names no model ids, prices or recommendations: they change faster than npm releases. Read them live with `list_models`, `aims models --json` or `GET /api/v1/models`. Each model carries `default` (what the API uses when you omit `model`), `best_for`, `tag`, `rank` (1 is the first recommendation) and a base `credit_cost`. Video credits are per second. See `reference/models.md`.

For a start and end frame, pass `image_url` and `last_frame_url` to an image-to-video model that supports one. CLI flags use hyphens; repeated `--image-urls` flags supply reference images. MCP returns `isError: true` on partial or total image failures, retaining per-image results.

## Idempotency and cost

- `aims login --key` is safe to retry (overwrites `~/.aims/config.json`).
- Generation is **not** idempotent: each call spends credits. Use `--dry-run` to preview, and `--max-credits` (or `AIMS_MAX_CREDITS`; MCP `max_credits`) to refuse anything above the price the user approved.
- `aims logout --yes` skips the confirmation (non-TTY already skips it).
