---
name: aims-generate-video
description: Generate videos from a text prompt (or a source image) with AI Media Studio (AIMS). Use when the user asks to create, generate, animate, or make a video, clip, animation, or motion shot — including text-to-video and image-to-video.
---

# Generate videos with AI Media Studio (AIMS)

Create videos via the AIMS API. **Prefer the first available method:**

1. **MCP tool** `generate_video` if the `aims` MCP server is connected. Pass `prompt` and the selected model's source fields: `image_url` for image-to-video, plus `last_frame_url` for an end frame, or `image_urls` for reference-to-video. Returns JSON with the video URL and credit usage.
2. **CLI** `aims video "<prompt>" --duration 6 --json`, if the `aims` CLI is installed (`aims login --key` or `AIMS_API_KEY`). Do not run bare `aims login` (it opens a browser); use `aims login --key`, or run `aims login --web --no-browser` only when the user wants browser approval and give them the printed URL.
3. **HTTP** — `POST https://app.ai-media-studio.com/api/v1/videos/generate` with `Authorization: Bearer $AIMS_API_KEY`.

## Before spending

Check `get_account` for access and `list_models` for current options. Get permission before uploading. Call `quote_generation` with the exact settings, prompt and `kind: "video"` inside `request`. Keep `max_credits` at the top level. The CLI equivalent is `aims video` with `--quote --json`. For HTTP, use the same body at `POST /api/v1/videos/quote`. Stop on a blocked quote or a planning-only request. Get authorization for spend and pass the approved price as `max_credits` on generation. Honor any lower user cap.

## Inputs to gather

- **prompt** (required): describe the scene, motion, camera movement, and mood.
- **model** (optional): see "Choosing a model" below. Omit it to use the API default.
- **duration** (optional): seconds. The API snaps to the model's nearest supported value.
- **aspect_ratio** (optional): `16:9` (landscape) or `9:16` (vertical/social).
- **audio** (optional): enable generated audio on models with a sound switch. Some models always add sound.
- **image_url** (optional): a source image for **image-to-video** models.
- **image_urls** (optional): reference image URLs for **reference-to-video** models.
- **last_frame_url** (optional): an end frame, sent with `image_url` to an image-to-video model that supports one.
- **resolution** (optional): output resolution when supported (e.g. `720p`, `1080p`).
- **negative_prompt** (optional): elements to avoid, when the model supports it.
- **make_public** (optional): make the result publicly shareable (returns a `share_url`).
- **max_credits** (optional): the most this call may cost. Pass the price you confirmed with the user; a longer or sharper clip than expected is then refused and nothing is charged (CLI `--max-credits` or `AIMS_MAX_CREDITS`).

## Choosing a model (credits are charged PER SECOND)

Models, prices and strengths change, so this skill names none. Read them live:

- MCP `list_models` with `type: "video"`, CLI `aims models --type video --json`, or `GET /api/v1/models?type=video`.
- Each model has an `id`, a `name`, a base `credit_cost` per second, `best_for` (what it does best), a short `tag`, a `rank` (1 is the model AI Media Studio recommends first) and `default` (true for the model the API uses when you omit `model`).
- An id's last segment says what it does: `/text-to-video`, `/image-to-video` (pass `image_url`) or `/reference-to-video` (pass `image_urls`). The endpoints of one model share its `family`.

Omit `model` for text-to-video unless the user names one or another model's `best_for` fits the request clearly better. For a source image, pick an `/image-to-video` id, preferring the default's `family`. Never invent an id.

Upload local source images with MCP `upload_image` (raw base64 contents) or `aims upload <file> --print url` and use the returned workspace URL. Uploads require the `media:write` scope and accept raster images up to 20 MiB; arbitrary external image URLs are not accepted.

> Cost: `credit_cost` × seconds. Sound and higher resolutions can cost more than the base rate, so pass `max_credits` with the price you confirmed. Confirm with the user before generating long or expensive clips.

## Steps

1. Build a strong prompt (subject, motion, camera, lighting, mood).
2. Pick a model as described in "Choosing a model", and a sensible `duration`.
3. Warn the user that video generation can take a few minutes and spends credits per second.
4. Call the API (MCP tool > CLI > HTTP).
5. Return the video URL. Report `credits_used` and `credits_remaining`.

## Results you must not retry

- **`status: "generating"`** (an image in an HTTP 202 batch, or a video error with `media_id`): still running, and charged if it completes. Never generate it again. Check it later with MCP `get_media`, `aims media <id>`, or `GET /api/v1/media/{id}` (scope `media:read`).
- **402 with code `PAID_PLAN_REQUIRED`**: the workspace has no paid plan, even if it still has credits. Explain the missing access and stop.
- **402 without a code**: not enough credits for this request.
- **400 with code `MAX_CREDITS_EXCEEDED`**: nothing was charged; the price is in `required`.
- **410**: the model is discontinued; pick a current one with `list_models`.
- **No response in time** (CLI code `CLIENT_TIMEOUT`): the generation may still complete and be charged; check the workspace before repeating it.

## HTTP example

```bash
curl -X POST https://app.ai-media-studio.com/api/v1/videos/generate \
  -H "Authorization: Bearer $AIMS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "a cinematic drone shot flying over snowy mountains at sunrise",
    "duration": 6,
    "aspect_ratio": "16:9"
  }'
```

Image-to-video:

```bash
curl -X POST https://app.ai-media-studio.com/api/v1/videos/generate \
  -H "Authorization: Bearer $AIMS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "slow cinematic reveal, gentle camera push-in",
    "model": "IMAGE_TO_VIDEO_ID_FROM_LIST_MODELS",
    "duration": 5,
    "image_url": "WORKSPACE_URL_FROM_UPLOAD"
  }'
```

## CLI example

```bash
aims video "a timelapse of clouds over a city skyline" -d 6 -a 16:9 --json
```

## Notes

- The response `video.url` is a direct, hosted MP4 URL.
- Set `make_public: true` for a public `share_url`.
- A failed video is refunded automatically. A video still generating is not failed: see above.
