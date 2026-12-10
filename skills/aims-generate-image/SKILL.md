---
name: aims-generate-image
description: Generate images from a text prompt with AI Media Studio (AIMS). Use when the user asks to create, generate, draw, design, render, or make an image, picture, photo, logo, illustration, icon, banner, or thumbnail — or to turn a description into a visual.
---

# Generate images with AI Media Studio (AIMS)

Create images via the AIMS API. There are three ways to call it — **prefer the first one that is available**:

1. **MCP tool** `generate_image` — if the `aims` MCP server is connected. Pass `prompt` plus any of `model`, `aspect_ratio`, `size`, `n`, `resolution`, `output_format`, `quality`, `style_slug`, `seed`, `image_urls`, `make_public`. The tool returns JSON (`url`, `id`, `credits_used`).
2. **CLI** `aims image "<prompt>" --json`, if the `aims` CLI is installed (`aims login --key` or `AIMS_API_KEY`). Do not run bare `aims login` (it opens a browser); use `aims login --key`, or run `aims login --web --no-browser` only when the user wants browser approval and give them the printed URL.
3. **HTTP** — `POST https://app.ai-media-studio.com/api/v1/images/generate` with `Authorization: Bearer $AIMS_API_KEY`.

## Inputs to gather

- **prompt** (required): a vivid, specific description. Include subject, style, lighting, composition, mood.
- **model** (optional): see recommended models below. Omit it to use the API default, `google/nano-banana-3`.
- **aspect_ratio** (optional): `1:1`, `16:9`, `9:16`, `4:5`, `3:2`, etc. It takes precedence over `size`.
- **size** (optional): pixel dimensions for GPT Image models, e.g. `1024x1024`, `1536x1024`.
- **resolution** (optional): `1K`, `2K` or `4K` for Nano Banana 3.
- **n** (optional): number of variations, 1–8 (Nano Banana and GPT Image models return at most 4). Default 1.
- **output_format** (optional): `png`, `jpeg`, or `webp`. Default `png`.
- **quality** (optional): `low`, `medium`, `high`, or `auto` (model dependent).
- **style_slug** (optional): style preset slug, e.g. `anime-style`.
- **seed** (optional): integer seed for deterministic/reproducible output.
- **image_urls** (optional): workspace-hosted source image URLs. Upload local files with `upload_image` or `aims upload <file>` first. Use the `aims-edit-image` skill for the upload and editing workflow.

## Recommended models (credits are per image)

Prices as of 10 December 2026; `list_models` returns the live list.

- `google/nano-banana-3` — Nano Banana 3, Google's newest, for new images and edits. 10 at 1K, 15 at 2K, 34 at 4K. **The default when you omit `model`.**
- `openai/gpt-image-2.6/flare/text-to-image` — GPT Image 2.6 Flare, the best pick for readable text (posters, labels, menus) and restyles that keep a face recognizable. 5, 9 or 15 at low, medium or high quality. `openai/gpt-image-2.6/sunburst/text-to-image` has more detail at the same price.
- `meta/muse-image/text-to-image` — Muse Image, the cheapest (2), good for quick drafts.
- `blackforestlabs/flux-3/text-to-image` — FLUX 3 Image (10, about 1 MP).

Discover what's live for the workspace with the `list_models` MCP tool, `aims models --type image`, or `GET /api/v1/images/generate`.

## Steps

1. Turn the user's request into a strong prompt. Ask for clarification only if the request is ambiguous (subject, style, or aspect ratio).
2. Pick a model. Omit `model` for Nano Banana 3 unless the user needs crisp text (use `openai/gpt-image-2.6/flare/text-to-image`) or cheap drafts (`meta/muse-image/text-to-image`).
3. Call the API (MCP tool > CLI > HTTP).
4. Return the resulting image URL(s) to the user. Report `credits_used` and `credits_remaining`.
5. Inspect per-image outcomes. Partial and total failures set MCP `isError` or CLI exit 1 while retaining completed results. Retry only images with `status: "failed"`.

## Results you must not retry

- **`status: "generating"`** (an image in an HTTP 202 batch, or a video error with `media_id`): still running, and charged if it completes. Never generate it again. Check it later with MCP `get_media`, `aims media <id>`, or `GET /api/v1/media/{id}` (scope `media:read`).
- **402 with code `PAID_PLAN_REQUIRED`**: the workspace has no paid plan, even if it still has credits. Send the user to https://app.ai-media-studio.com/billing.
- **402 without a code**: not enough credits for this request.
- **400 with code `MAX_CREDITS_EXCEEDED`**: nothing was charged; the price is in `required`.
- **410**: the model is discontinued; pick a current one with `list_models`.
- **No response in time** (CLI code `CLIENT_TIMEOUT`): the generation may still complete and be charged; check the workspace before repeating it.

## HTTP example

```bash
curl -X POST https://app.ai-media-studio.com/api/v1/images/generate \
  -H "Authorization: Bearer $AIMS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "a red panda astronaut floating in a nebula, cinematic studio lighting",
    "model": "google/nano-banana-3",
    "aspect_ratio": "16:9",
    "n": 1
  }'
```

Response (abridged):

```json
{
  "success": true,
  "images": [{ "id": "…", "url": "https://cdn.ai-media-studio.com/…/image.png", "status": "completed" }],
  "credits_used": 10,
  "credits_remaining": 9990
}
```

## CLI example

```bash
aims image "a minimalist logo of a mountain, flat vector" -m meta/muse-image/text-to-image -a 1:1 --json
```

## Notes

- Each generation spends workspace credits; failed images are automatically refunded. Pass `max_credits` to cap one call.
- Set `make_public: true` to get a public `share_url`.
- Image URLs are served from `cdn.ai-media-studio.com`. To save locally, use the CLI `--output` flag or fetch the URL.
