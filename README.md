# aims-agent

**Generate images and videos with AI agents.** `aims-agent` makes [AI Media Studio (AIMS)](https://app.ai-media-studio.com) available to Claude Code, Cursor, Codex, Claude Desktop, and any MCP or HTTP agent — through an **MCP server**, a **CLI**, and **Agent Skills**, all backed by workspace API keys.

Website: [ai-media-studio.com](https://www.ai-media-studio.com) · Developer overview: [ai-media-studio.com/developers](https://www.ai-media-studio.com/developers) · Model prices: [ai-media-studio.com/ai-model-prices](https://www.ai-media-studio.com/ai-model-prices)

> Turn a prompt into a finished image or video, right from your agent:
> *"Make a 16:9 image of a red panda astronaut, then a 6-second video panning across it."*

- 🧩 **MCP server** — hosted HTTP with browser approval, or local `@ai-media-studio/mcp` with `npx`
- 🖥️ **CLI** — `@ai-media-studio/cli`, the `aims` command
- 🛠️ **Skills** — drop-in Claude Code skills for generating & editing media
- 🔌 **Plain HTTP** — it's just `POST /api/v1/...` with a Bearer token

Everything authenticates with ordinary workspace API keys. Browser login creates a key after an **owner/admin** approves the workspace connection; manual keys are still supported. Revoke any connection under **AIMS → Workspace Settings → API** (API Keys).

---

## Quick start

Pick whichever fits your agent. They all use the same workspace credits and models.

### 1. Skills (one-liner)

Pull every AIMS skill into your agent:

```bash
npx skills add liebhardt-io/aims-agent
```

Then just ask in natural language: *"Make a 1:1 image of a minimalist mountain logo with AIMS."*

### 2. Claude Code plugin (skills + MCP together)

```bash
claude plugin marketplace add liebhardt-io/aims-agent
claude plugin install aims@aims
```

This installs the skills **and** registers the hosted `aims` MCP server at `https://app.ai-media-studio.com/mcp`. Authenticate through your client's browser approval flow — no Node process or API-key environment variable is needed for the hosted connection. A workspace owner/admin must approve access.

### 3. MCP server

```bash
claude mcp add --transport http aims https://app.ai-media-studio.com/mcp
```

Use `/mcp` in Claude Code to authenticate in your browser, then: *"Use aims to generate a video of waves at sunset."* See [`packages/mcp`](packages/mcp/README.md) for hosted configuration (including VS Code's distinct `servers` format) and the optional local stdio server, `npx -y @ai-media-studio/mcp`.

### 4. CLI

```bash
npm install -g @ai-media-studio/cli
aims login
aims image "a red panda astronaut, studio lighting" -a 16:9 --json
aims video "drone shot over snowy mountains at sunrise" -d 6 --json
```

Interactive login opens a browser for workspace approval. Use `aims login --web --no-browser` to explicitly start browser login without a terminal and open the printed URL yourself, `aims login --paste` for the old interactive key prompt, or `aims login --key aims_xxx` for automation. Explicit/global `--key` and `AIMS_API_KEY` take priority over browser login. See [`packages/cli`](packages/cli/README.md).

### 5. Plain HTTP

```bash
curl -X POST https://app.ai-media-studio.com/api/v1/images/generate \
  -H "Authorization: Bearer $AIMS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "prompt": "a serene japanese garden in autumn", "aspect_ratio": "16:9" }'
```

Full reference: [`reference/api.md`](reference/api.md).

---

## What's in here

```
aims-agent/
├── AGENTS.md        how coding agents should call the CLI and MCP
├── packages/
│   ├── core/        shared API client + types (internal — bundled into mcp & cli, not published)
│   ├── mcp/         @ai-media-studio/mcp  — MCP server (bin: aims-mcp)
│   └── cli/         @ai-media-studio/cli  — CLI (bin: aims)
├── skills/          Agent Skills (generate image / generate video / edit image)
├── reference/       api.md · authentication.md · models.md · prompting.md
├── .claude-plugin/  plugin.json + marketplace.json (Claude Code plugin)
└── .mcp.json        project-scoped MCP config
```

## Capabilities

| | MCP tool | CLI | HTTP |
| --- | --- | --- | --- |
| Upload source image | `upload_image` | `aims upload <file> --json` | `POST /uploads` |
| Text-to-image | `generate_image` | `aims image --json` | `POST /images/generate` |
| Image-to-image edit | `edit_image` | `aims edit --json` | `POST /images/generate` + `image_urls` |
| Text/image/reference/start-and-end-frame video | `generate_video` | `aims video --json` | `POST /videos/generate` |
| List models | `list_models` | `aims models --json` | `GET /models` |
| Account & credits | `get_account` | `aims whoami --json` | `GET /images/generate` |
| Status of a generation | `get_media` | `aims media <id> --json` | `GET /media/{id}` |
| Revoke the key in use | | `aims logout --revoke` | `DELETE /keys/current` |

> **Note:** Image-to-video and reference-to-video use dedicated model ids ending in `/image-to-video` or `/reference-to-video`. Pass `image_url` (or `image_urls`) together with that model id. Use `list_models` / `aims models` / `GET /models` to discover them; this repo names no model ids because the lineup changes.

Discover live models and pricing any time — see [`reference/models.md`](reference/models.md). Prompting tips in [`reference/prompting.md`](reference/prompting.md).

Upload local source images with `aims upload <file>` before editing or image-to-video. MCP `upload_image` accepts supplied `image_base64` contents and reads no local files. Uploads require `media:write` and accept raster images up to 20 MiB. Use the returned workspace URL as the reference; arbitrary external image URLs are not accepted.

Generating needs a paid plan. If a generation is still running when a request returns (`status: "generating"`), it is charged if it completes: check it with `get_media` or `aims media <id>` instead of generating it again. Pass `max_credits` (CLI `--max-credits`) to refuse any call that would cost more than you approved; a refused call charges nothing.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `AIMS_API_KEY` | — | Your `aims_` key for CLI/local stdio (unless saved by login). Not needed for hosted MCP browser approval. |
| `AIMS_BASE_URL` | `https://app.ai-media-studio.com/api/v1` | Override the API base URL; must be `https` except on localhost. `AIMS_API_BASE_URL` is accepted as an alias. |
| `AIMS_MAX_CREDITS` | none | Default `max_credits` for every CLI and local MCP generation. |

The CLI persists a validated key at `~/.aims/config.json` (mode `600`) after browser or manual login. Without a key, `aims login` defaults to browser login only in an interactive terminal; non-TTY callers must opt in with `--web` or supply a key. Browser login uses a five-minute loopback callback and S256 PKCE, never prints the token, and saves nothing on cancellation or failure. Hosted MCP clients manage their own credential storage. All these connections are ordinary workspace API keys, sharing workspace credits and revocable under **Workspace Settings → API**. `aims logout` removes only the local saved key; `aims logout --revoke` also revokes it on the server.

See [AGENTS.md](AGENTS.md) for the agent-oriented CLI/MCP contract (`--json`, `--stdin`, `--dry-run`, `aims-mcp --list-tools`).

## Develop

```bash
pnpm install
pnpm build        # builds core → mcp → cli (topological order)
pnpm typecheck
pnpm test         # local HTTP and MCP stdio integration tests, no paid API calls

# run locally
AIMS_API_KEY=aims_xxx node packages/mcp/dist/index.js   # MCP server (stdio)
node packages/cli/dist/index.js whoami                  # CLI
```

### Amp orbs

`.agents/setup` uses the orb's preinstalled Node.js (>=20), ensures the pnpm
version pinned in `package.json`, installs dependencies with the frozen lockfile,
and builds all packages. Amp snapshots this environment for reuse by fresh orbs;
when setup reruns after repository changes, pnpm reuses its cached dependencies.
Run `.agents/setup` locally in an orb to verify or repair the environment.

No resume script or persistent services are needed: builds and tests require no
API key and use local HTTP fixtures. For live AIMS calls, provide `AIMS_API_KEY`
through Amp secrets; setup never authenticates or stores credentials.

## Publishing

`@ai-media-studio/core` is internal and **bundled** into the published packages (it is marked private and is not published). Only `@ai-media-studio/mcp` and `@ai-media-studio/cli` go to npm:

```bash
pnpm -r build
pnpm -r publish --access public --no-git-checks   # core is private → skipped
```

The GitHub-based installs (`npx skills add …`, `claude plugin marketplace add …`) work directly from this repo without npm.

## License

[Apache-2.0](LICENSE)
