# Models

This repo names no model ids, prices or recommendations. AI Media Studio changes its lineup more often than this repo is released, so every agent reads the models live:

- MCP: `list_models` tool (optional `type`: `image` or `video`)
- CLI: `aims models`, `aims models --type image|video`, `--json` for every field
- HTTP: `GET /api/v1/models` (optional `?type=image|video`), or `GET /api/v1/images/generate` / `GET /api/v1/videos/generate`

## What discovery returns

Each model has:

| Field | Meaning |
| --- | --- |
| `id` | The value to pass as `model`. |
| `name` | Display name. |
| `model_type` | What the endpoint does, e.g. `text2img`, `img2video`. |
| `credit_cost` | Base price: per image for image models, **per second** for video models. |
| `family` | The model family. Its text, image-to-video, reference and edit endpoints share it. |
| `default` | `true` for the model the API uses when a request names none. |
| `best_for` | What the model does best, from AI Media Studio's model guide. `null` when the guide does not cover it. |
| `tag` | A short guide label, such as "Best value". |
| `rank` | Guide position; 1 is the model AI Media Studio recommends first. |
| `default_advanced_settings` | The settings the model uses unless you pass others, such as `resolution`. |

`GET /api/v1/models` also returns `defaults`: `{ "image": …, "video": … }`.

## Choosing a model

1. Omit `model` unless the user names one or the request needs something the default is not `best_for`.
2. Otherwise prefer the lowest `rank` whose `best_for` fits: readable text, the lowest price, keeping a face recognizable, sound, camera motion.
3. Never invent an id. A model that left the lineup answers 410; list again and pick a current one.

## Ids

- Every image model also edits. Passing `image_urls` switches the request to the model's edit endpoint, so you rarely need an edit id.
- A video id ends in what it does: `/text-to-video`, `/image-to-video` (pass `image_url`, and `last_frame_url` for an end frame where the model supports one) or `/reference-to-video` (pass `image_urls`).

## Estimating cost

- Image: `credit_cost` × `n`. Higher `resolution` or `quality`, and larger sizes, can cost more.
- Video: `credit_cost` × seconds. Higher resolutions and sound can cost more.
- `credit_cost` is the base rate. To keep a call within what the user approved, pass `max_credits`: a higher price is refused with 400 `MAX_CREDITS_EXCEEDED` and nothing is charged.
