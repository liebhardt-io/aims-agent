# AI Media Studio for agents

Turn a folder of photos into matching team portraits. Get a price before each edit, review one sample, then save the approved set beside your project.

[Use a Claude brief in Studio](https://www.ai-media-studio.com/claude?utm_source=github&utm_medium=readme&utm_campaign=claude_briefs) · [Try the portrait example](https://www.ai-media-studio.com/agent#team-portraits) · [Connect an agent](https://www.ai-media-studio.com/agent#setup) · [Model prices](https://www.ai-media-studio.com/ai-model-prices)

| Three different selfies | | |
| --- | --- | --- |
| ![Kitchen selfie](https://www.ai-media-studio.com/images/demos/headshot/woman--original.webp) | ![Outdoor selfie](https://www.ai-media-studio.com/images/demos/headshot/man--original.webp) | ![Low-light selfie](https://www.ai-media-studio.com/images/demos/headshot/young--original.webp) |
| ![First portrait](https://www.ai-media-studio.com/images/demos/headshot/team-woman--nano-banana-2-1.webp) | ![Second portrait](https://www.ai-media-studio.com/images/demos/headshot/team-man--nano-banana-2-1.webp) | ![Third portrait](https://www.ai-media-studio.com/images/demos/headshot/team-young--nano-banana-2-1.webp) |

[October 2026 Studio test](https://www.ai-media-studio.com/professional-headshot-ai) using synthetic source photos. Notice the thinner beard in the third portrait. Compare the results before using them on a site.

Installation is free. Generation requires paid access and uses your existing workspace credits. An owner or admin approves the connection in a browser. Revoke access under **Workspace Settings → API**.

## Choose where to start

**Review a team photo list in Claude.** Add [Asset Review by AI Media Studio](https://claude.ai/customize/plugins/id/93441b3f-81f4-44e8-93eb-a6f034a394c7%40anthropic-plugin-directory?via=directory) and ask “Show me a sample team portrait review using fictional data.” The directory edition works in chat without a Studio account or credits.

**Edit a folder in Studio.** Use the [team headshots workflow](skills/aims-team-headshots/SKILL.md) with the direct AIMS integration. Start with “Plan matching team portraits for my folder. Check access, explain the cost and wait for permission before uploading or spending.” For local photos, use the [CLI folder guide](packages/cli/README.md#edit-a-folder-and-review-one-sample).

## Start with a price check

Connect the hosted server in your agent, or use one of these commands. In Claude Code, run `/mcp` to sign in.

```bash
claude mcp add --transport http aims https://app.ai-media-studio.com/mcp
```

```bash
codex mcp add aims --url https://app.ai-media-studio.com/mcp
codex mcp login aims
```

> Use aims to check my account and quote a 1K product photo of a ceramic cup. Do not upload or generate anything.

The hosted server returns the available credits, the requested price and any access issue. A quote does not reserve credits. Send `max_credits` on each approved generation.

## Pick a workflow

| Task | What to ask |
| --- | --- |
| [Team portraits](skills/aims-team-headshots/SKILL.md) | Plan matching headshots for the photos in this folder. Wait for my approval before sending them. |
| [Product photos](skills/aims-product-photos/SKILL.md) | Clean up these listing photos. Keep the labels intact and show one sample first. |
| [Website assets](skills/aims-website-assets/SKILL.md) | Find placeholder images on my homepage and quote replacements at the right aspect ratios. |
| [Social campaign](skills/aims-social-campaign/SKILL.md) | Plan a square post and a vertical clip from this product shot. Show the separate costs. |

For local folders, sign in with the [CLI and run a batch](packages/cli/README.md#edit-a-folder-and-review-one-sample). For chat, provide workspace URLs or use an attachment-capable client. The hosted MCP server cannot open paths on your computer.

### Install the Codex plugin

Add the GitHub marketplace and install the skills with the hosted server.

```bash
codex plugin marketplace add liebhardt-io/aims-agent
codex plugin add aims@aims
```

For local testing, add the unpacked plugin folder as the marketplace source. Start with the price check above. The hosted quote tool requires Studio MCP 1.1.0 or later.

## Quick start

Pick whichever fits your agent. They all use the same workspace credits and models.

### 1. Skills (one-liner)

Pull every AIMS skill into your agent:

```bash
npx skills add liebhardt-io/aims-agent
```

Connect the hosted server or sign in with the CLI first. Try *"Make a 1:1 image of a minimalist mountain logo with AIMS."*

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
aims image "a ceramic cup, studio lighting" -a 16:9 --quote --json
aims video "drone shot over snowy mountains at sunrise" -d 6 --quote --json
```

Interactive login opens a browser for workspace approval. Use `aims login --web --no-browser` to explicitly start browser login without a terminal and open the printed URL yourself, `aims login --paste` for the old interactive key prompt, or `aims login --key aims_xxx` for automation. Explicit/global `--key` and `AIMS_API_KEY` take priority over browser login. See [`packages/cli`](packages/cli/README.md).

### 5. Plain HTTP

```bash
curl -X POST https://app.ai-media-studio.com/api/v1/images/quote \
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
├── skills/          Agent Skills for generation and project workflows
├── reference/       api.md · authentication.md · models.md · prompting.md
├── .claude-plugin/  plugin.json + marketplace.json (Claude Code plugin)
└── .mcp.json        project-scoped MCP config
```

## Capabilities

| | MCP tool | CLI | HTTP |
| --- | --- | --- | --- |
| Price a request | `quote_generation` | `aims image`, `edit` or `video` with `--quote` | `POST /images/quote` or `/videos/quote` |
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

## Claude directory edition

[Asset Review by AI Media Studio](plugins/ai-media-studio/README.md) is a separate, skills-only plugin. Start with a sample review or ask for a copyable editing brief. Use notes to shortlist photos, plan restorations, check print sizes or draft alt text. Teams can plan portraits, request new hire photos, check crops, review product details and catalog coverage, resolve feedback and prepare delivery lists. It has no connector, account access or credit charges. Its version is independent of the CLI and direct integrations.

Validate only that folder for the directory with `claude plugin validate plugins/ai-media-studio --profile directory`.

## Package and validate the plugins

Run `pnpm pack:plugins` with the zip utility installed. The marketplace archive in `dist/` contains the Claude and Codex manifests and the seven skills. The marketplace archive is for direct installation. The Codex archive contains the remote OAuth configuration and skills for submission. Packaging neither publishes the plugin nor grants workspace access.

Deploy Studio with the quote endpoints before distributing these clients. A CLI older than 0.7.0 cannot run batch jobs or request quotes.

## Publishing

`@ai-media-studio/core` is internal and **bundled** into the published packages (it is marked private and is not published). Only `@ai-media-studio/mcp` and `@ai-media-studio/cli` go to npm:

```bash
pnpm -r build
pnpm -r publish --access public --no-git-checks   # core is private → skipped
```

The GitHub-based installs (`npx skills add …`, `claude plugin marketplace add …`) work directly from this repo without npm.

## License

[Apache-2.0](LICENSE)
