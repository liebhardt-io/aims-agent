# @ai-media-studio/cli

Command-line tool to generate images and videos with [AI Media Studio (AIMS)](https://app.ai-media-studio.com). Built for humans **and** coding agents: every input is a flag, `--help` includes examples, stdout is machine-useful.

## Install

```bash
npm install -g @ai-media-studio/cli
```

## Authenticate

```bash
aims login                       # interactive: opens the browser
aims login --web --no-browser    # explicit browser login; print URL only
aims login --paste               # interactive: paste an existing key
aims login --key aims_xxx        # non-interactive / automation
```

Browser login asks you to sign in and select a workspace. Approval requires a workspace **owner/admin** and creates an ordinary workspace API key, not a separate kind of credential. All CLI and hosted MCP connections can be revoked under **Workspace Settings → API** (API Keys), and share the workspace's credits and key scopes.

The CLI validates the key with `GET /images/generate` before saving it to `~/.aims/config.json` (mode `600`); the token is never printed. Command-local `--key`, global `--key`, then `AIMS_API_KEY` take priority over browser login. Other commands also read the saved key. `aims logout` deletes the local credential only; `aims logout --revoke` also revokes the key on the server. Browser login names the key `AIMS CLI on <host> (<date>)`.

If no explicit/environment key is available, interactive login defaults to the browser. Without a TTY, login exits immediately unless `--web` is supplied; `--paste` requires a TTY. `--no-browser` disables automatic opening but still prints the approval URL to stderr. Open it in a browser on the same machine as the CLI (or forward its loopback callback when using a remote machine). A random state and S256 PKCE protect the authorization-code flow; the callback binds to an ephemeral `127.0.0.1` port and times out after five minutes. Cancellation, incorrect state, or failed exchange/validation leaves saved config unchanged.

Discovery uses `/.well-known/oauth-authorization-server` on the origin of the resolved API base URL (`--base-url`, environment, saved config, then production).

## Usage

```bash
# Account / discovery (the default model first, then the recommended ones)
aims whoami --json
aims models --type image
aims models --type image --json
aims config path

# Images
aims image "a red panda astronaut, studio lighting" -a 16:9 --json
aims image "logo of a mountain, flat vector" -a 1:1 --output ./out
echo "a red panda astronaut" | aims image --stdin --json

# Image-to-image editing
source_url=$(aims upload ./photo.jpg --print url) &&
  aims edit "make it a night scene with neon" --image-url "$source_url" --json

# Videos (credits are per second)
aims video "drone shot over snowy mountains at sunrise" -d 6 --json

# Start and end frames, using URLs uploaded to this workspace and an image-to-video model
model=$(aims models --type video --print url | grep /image-to-video | head -1)
aims video "transition between scenes" -m "$model" \
  --image-url "$START_URL" --last-frame-url "$END_URL" --json

# Check the current cost without generating. A blocked quote exits 1.
aims image "sunlit coffee mug" --quote --json
aims edit "warm white backdrop" --image-url "$SOURCE_URL" --quote --json
aims video "waves at sunset" --duration 6 --quote --json

# Preview the payload locally, or cap an approved generation
aims image "a red panda astronaut" --dry-run --json
aims video "waves at sunset" -d 6 --max-credits 130 --json

# Check a generation that was still running
aims media <media-id> --json
aims media <media-id> --output ./out
```

### Global flags

- `--key <key>` — API key (overrides env/config)
- `--base-url <url>` — API base URL (default `https://app.ai-media-studio.com/api/v1`)
- `--json` — print JSON (same as `--print json`)
- `--print text|json|url` — `url` prints result URL(s) only, one per line
- `--quiet` — suppress progress on stderr

`AIMS_OUTPUT=json` is equivalent to `--json`. `AIMS_MAX_CREDITS` sets a default `--max-credits` for every generation. The base URL must use `https` except on localhost.

Run `aims --help` or `aims <command> --help` for examples.

`aims upload <file>` accepts PNG, JPEG, WebP, GIF, AVIF, HEIC, and BMP files up to 20 MiB and requires `media:write`. Use the returned workspace URL as an image reference. Arbitrary external image URLs are not accepted.

Without `--model`, the API picks its default model; `aims models` marks it `(default)` and says what every model is best for. This package names no model ids because the lineup changes. For reference-to-video models, repeat `--image-urls <url>` for each reference. For a start and end frame, pass `--image-url` and `--last-frame-url` to an image-to-video model that supports one.

## Agent notes

- Progress messages go to **stderr**. stdout is the result.
- Exit `2` means usage error (missing flags); exit `1` means API/runtime error. Errors print the HTTP status, any `code` and `media_id`, and a hint on what to do next.
- A generation still `generating` when the request returns is charged if it completes. Check it with `aims media <id>` (exit `1` until it completed) instead of generating it again.
- Partial and total image failures exit `1` after printing the result. JSON retains per-image errors and completed URLs; `--print url` retains completed URLs. Check the exit code before chaining another generation.
- Download failures exit `1` while preserving the generation result, `saved` paths, and `download_errors` in JSON. Retry the download using its URL instead of regenerating paid media.
- `aims login --key` is idempotent. Generation is not: use `--dry-run` first if unsure.
- Chain successful results with `--print url`: `url=$(aims image "mountains" --print url) && aims video "pan across" --model "$model" --image-url "$url" --json`, with `$model` an `/image-to-video` id from `aims models --type video --print url`.

## Edit a folder and review one sample

Use CLI 0.7.0 or later and an AIMS server with quote support. The local plan reads non-hidden photos in one folder, skips symlinks and subdirectories, and lists the files in name order. It sends nothing and needs no credentials. Pick a live edit model with `aims models --type image --json`. Set `MODEL` to that ID. Choose an empty output folder.

```bash
aims batch ./photos "Warm white backdrop, soft light, keep faces unchanged" \
  --model "$MODEL" --output ./team --budget 60 --json
```

1. Check the files and per-photo limit. A budget of 60 across five images caps **each** at 12 credits. An explicit `--max-credits` or `AIMS_MAX_CREDITS` may lower it. This is a ceiling. The server quotes the actual edit after upload.
2. With permission to send photos and spend credits, repeat with `--sample`. Review the first result beside the original. The CLI needs image generation, media read and media write permissions.
3. After approval, replace `--sample` with `--approve-rest`. The command saves separate PNGs and reports cumulative credits for this run.

Keep the output folder and its hidden `.aims` directory together and private. Repeat the same stage after a pending result or a failed download. The CLI checks the existing media ID. If an attempt has no ID, inspect the workspace before starting another job. New output folders, deleted receipts and other agents have independent budgets. There is no workspace-wide project lock.

## Prefer MCP?

Connect your MCP client to **https://app.ai-media-studio.com/mcp** and approve access in the browser; no API-key environment variable is needed. See the [MCP README](https://github.com/liebhardt-io/aims-agent/blob/main/packages/mcp/README.md) for client-specific configuration. The optional local [`@ai-media-studio/mcp`](https://www.npmjs.com/package/@ai-media-studio/mcp) stdio server shares the CLI's saved key or `AIMS_API_KEY`.

Apache-2.0
