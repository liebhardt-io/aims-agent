---
name: aims-generate-image
description: Generate images from a text prompt with AI Media Studio (AIMS). Use when the user asks to create, generate, draw, design, render, or make an image, picture, photo, logo, illustration, icon, banner, or thumbnail — or to turn a description into a visual.
---

# Generate images with AI Media Studio (AIMS)

Create images via the AIMS API. There are three ways to call it — **prefer the first one that is available**:

1. **MCP tool** `generate_image` — if the `aims` MCP server is connected. Pass `prompt` plus any of `model`, `aspect_ratio`, `size`, `n`, `resolution`, `output_format`, `quality`, `style_slug`, `seed`, `image_urls`, `make_public`. The tool returns JSON (`url`, `id`, `credits_used`).
2. **CLI** `aims image "<prompt>" --json`, if the `aims` CLI is installed (`aims login --key` or `AIMS_API_KEY`). Do not run bare `aims login` (it opens a browser); use `aims login --key`, or run `aims login --web --no-browser` only when the user wants browser approval and give them the printed URL.
3. **HTTP** — `POST https://app.ai-media-studio.com/api/v1/images/generate` with `Authorization: Bearer $AIMS_API_KEY`.

## Before spending

Check `get_account` for access and `list_models` for current options. Get permission before uploading. Call `quote_generation` with the exact settings, prompt and `kind: "image"` inside `request`. Keep `max_credits` at the top level. The CLI equivalent is `aims image` with `--quote --json`. For HTTP, use the same body at `POST /api/v1/images/quote`. Stop on a blocked quote or a planning-only request. Get authorization for spend and pass the approved price as `max_credits` on generation. Honor any lower user cap.

## Inputs to gather

- **prompt** (required): a vivid, specific description. Include subject, style, lighting, composition, mood.
- **model** (optional): see "Choosing a model" below. Omit it to use the API default.
- **aspect_ratio** (optional): `1:1`, `16:9`, `9:16`, `4:5`, `3:2`, etc. It takes precedence over `size`.
- **size** (optional): pixel dimensions on models that take them, e.g. `1024x1024`, `1536x1024`.
- **resolution** (optional): `1K`, `2K` or `4K` on models that take it. A model's `default_advanced_settings` in discovery shows the settings it uses.
- **n** (optional): number of variations, 1–8 (some models return at most 4). Default 1.
- **output_format** (optional): `png`, `jpeg`, or `webp`. Default `png`.
- **quality** (optional): `low`, `medium`, `high`, or `auto` (model dependent).
- **style_slug** (optional): style preset slug, e.g. `anime-style`.
- **seed** (optional): integer seed for deterministic/reproducible output.
- **image_urls** (optional): workspace-hosted source image URLs. Upload local files with `upload_image` or `aims upload <file>` first. Use the `aims-edit-image` skill for the upload and editing workflow.

## Choosing a model

Models, prices and strengths change, so this skill names none. Read them live:

- MCP `list_models` with `type: "image"`, CLI `aims models --type image --json`, or `GET /api/v1/models?type=image`.
- Each model has an `id`, a `name`, a base `credit_cost` per image, `best_for` (what it does best), a short `tag`, a `rank` (1 is the model AI Media Studio recommends first) and `default` (true for the model the API uses when you omit `model`).

Omit `model` unless the user names one or another model's `best_for` fits the request clearly better (readable text, the lowest price, keeping a face recognizable). Never invent an id.

## Steps

1. Turn the user's request into a strong prompt. Ask for clarification only if the request is ambiguous (subject, style, or aspect ratio).
2. Pick a model as described in "Choosing a model". Usually that means omitting `model`.
3. Call the API (MCP tool > CLI > HTTP).
4. Return the resulting image URL(s) to the user. Report `credits_used` and `credits_remaining`.
5. Inspect per-image outcomes. Partial and total failures set MCP `isError` or CLI exit 1 while retaining completed results. Retry only images with `status: "failed"`.

## Results you must not retry

- **`status: "generating"`** (an image in an HTTP 202 batch, or a video error with `media_id`): still running, and charged if it completes. Never generate it again. Check it later with MCP `get_media`, `aims media <id>`, or `GET /api/v1/media/{id}` (scope `media:read`).
- **402 with code `PAID_PLAN_REQUIRED`**: the workspace has no paid plan, even if it still has credits. Explain the missing access and stop.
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
    "aspect_ratio": "16:9",
    "n": 1
  }'
```

Response (abridged):

```json
{
  "success": true,
  "images": [{ "id": "…", "url": "https://cdn.ai-media-studio.com/…/image.png", "status": "completed" }],
  "credits_used": 12,
  "credits_remaining": 9988
}
```

## CLI example

```bash
aims image "a minimalist logo of a mountain, flat vector" -a 1:1 --json
```

## Notes

- Each generation spends workspace credits; failed images are automatically refunded. Pass `max_credits` to cap one call.
- Set `make_public: true` to get a public `share_url`.
- Image URLs are served from `cdn.ai-media-studio.com`. To save locally, use the CLI `--output` flag or fetch the URL.
