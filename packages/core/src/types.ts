/**
 * Shared types for the AIMS (AI Media Studio) public API.
 *
 * Mirrors the contract of:
 *   POST /api/v1/images/generate
 *   POST /api/v1/videos/generate
 *   GET  /api/v1/images/generate   (account/health + image model discovery)
 *   GET  /api/v1/videos/generate   (account/health + video model discovery)
 *   GET  /api/v1/models            (combined model discovery)
 */

export type ApiKeyScope =
  | "image:generate"
  | "video:generate"
  | "media:read"
  | "media:write"

export interface AimsClientOptions {
  /** AIMS API key (starts with `aims_`). */
  apiKey: string
  /** API base URL. Defaults to https://app.ai-media-studio.com/api/v1 */
  baseUrl?: string
  /** Per-request timeout in ms. Generation can take minutes. Default 600000. */
  timeoutMs?: number
  /** Custom fetch implementation (defaults to global fetch). */
  fetch?: typeof fetch
}

export interface ImageUploadResult {
  success: boolean
  id: string
  url: string
}

export interface ImageGenerateParams {
  /** Required text description of the image. */
  prompt: string
  /** Model id. Omit for the API default; `listModels` marks it with `default: true`. */
  model?: string
  /** Number of images to generate (1-8). Default 1. */
  n?: number
  /** Pixel size on models that take one, e.g. "1024x1024", "1536x1024". */
  size?: string
  /** Aspect ratio: auto, 21:9, 16:9, 3:2, 4:3, 5:4, 1:1, 4:5, 3:4, 2:3, 9:16. Takes precedence over size. */
  aspect_ratio?: string
  /** Output resolution (model dependent): 0.5K, 1K, 2K, 4K. */
  resolution?: string
  /** Output format. Default png. */
  output_format?: "png" | "jpeg" | "webp"
  /** Image quality (model dependent): low, medium, high, auto, standard, hd. */
  quality?: string
  /** Seed for deterministic output. */
  seed?: number | string
  /** Safety tolerance level "1" (strictest) to "6" (least strict). */
  safety_tolerance?: string
  /** Style preset slug, e.g. "anime-style". */
  style_slug?: string
  /** Reference image URLs (http/https) for image-to-image editing. Max 10. */
  image_urls?: string[]
  /** Allow model web search for the current generation (model dependent). */
  enable_web_search?: boolean
  /** Limit each prompt round to a single generation, on models that support it. */
  limit_generations?: boolean
  /** Return media inline (model dependent). */
  sync_mode?: boolean
  /** Make the generated image publicly shareable; response includes share_url. */
  make_public?: boolean
  /** Refuse the request (400 MAX_CREDITS_EXCEEDED, nothing charged) when it would cost more credits. */
  max_credits?: number
}

export interface GeneratedImage {
  id: string
  url: string | null
  share_url?: string
  /** "generating" means still running: it is charged if it completes, so check it with getMedia instead of regenerating. */
  status: "completed" | "failed" | "generating" | string
  error?: string
  credits_refunded?: number
}

export interface ImageGenerateResult {
  success: boolean
  images: GeneratedImage[]
  credits_used: number
  credits_remaining: number
  style_applied?: string
}

export interface VideoGenerateParams {
  /** Required text description of the video. */
  prompt: string
  /** Model id. Omit for the API default; `listModels` marks it with `default: true`. */
  model?: string
  /** Requested duration in seconds. Snaps to the model's nearest supported value. */
  duration?: number | string
  /** Output aspect ratio, e.g. 16:9 or 9:16. */
  aspect_ratio?: string
  /** Enable audio generation when supported by the model. */
  audio?: boolean
  /** Single source image URL for image-to-video models. */
  image_url?: string
  /** Reference image URLs for reference-to-video models. */
  image_urls?: string[]
  /** Start frame for image-to-video models (same as image_url). */
  first_frame_url?: string
  /** End frame, with image_url, for image-to-video models that support one. */
  last_frame_url?: string
  /** Source video URL for extend-video models. No current model extends videos. */
  extend_video_url?: string
  /** Classifier-free guidance scale (model dependent). */
  cfg_scale?: number
  /** Negative prompt (model dependent). */
  negative_prompt?: string
  /** Resolution (model dependent). */
  resolution?: string
  /** Provider prompt enhancement (model dependent). */
  enhance_prompt?: boolean
  /** Provider auto-fix (model dependent). */
  auto_fix?: boolean
  /** Seed for deterministic output (model dependent). */
  seed?: number | string
  /** Safety tolerance level "1" to "6". */
  safety_tolerance?: string
  /** Make the generated video publicly shareable; response includes share_url. */
  make_public?: boolean
  /** Refuse the request (400 MAX_CREDITS_EXCEEDED, nothing charged) when it would cost more credits. */
  max_credits?: number
}

export interface GeneratedVideo {
  id: string
  url: string | null
  share_url?: string
  status: "completed" | "failed" | string
  model: string
  duration: number
  aspect_ratio: string
  audio: boolean
  credits_refunded?: number
  error?: string
}

export interface VideoGenerateResult {
  success: boolean
  video: GeneratedVideo
  credits_used: number
  credits_remaining: number
}

export interface MediaStatusResult {
  success: boolean
  media: {
    id: string
    type: string
    status: "completed" | "failed" | "generating" | string
    /** Set once the generation completed. */
    url: string | null
    share_url?: string
    error?: string
    model?: string
    created_at: string
    updated_at: string
  }
}

export interface ModelInfo {
  /** Model id to pass as `model`. */
  id: string
  /** Human-readable label. */
  name: string | null
  /** Model type, e.g. text2img, img2img, text2video, img2video. */
  model_type: string
  /** Base credit cost (per image for image models, per second for video models); resolution, quality and audio can change it. */
  credit_cost: number | null
  description?: string | null
  default_advanced_settings?: Record<string, unknown> | null
  available_settings?: Record<string, unknown> | null
  /** The model family; its text, image and edit endpoints share it. */
  family?: string
  /** True for the model the API uses when a request names none. */
  default?: boolean
  /** What the model is best at, as AI Media Studio's model guide says. Null when the guide does not cover it. */
  best_for?: string | null
  /** Short guide label, such as "Best value". */
  tag?: string | null
  /** Guide position; 1 is the model AI Media Studio recommends first. */
  rank?: number | null
}

export type GenerationQuote = {
  model: string
  credits_required: number
  credits_available: number
  credits_used: 0
  resolution?: string | null
} & (
  | { kind: "image" | "edit"; n: number; quality: string; size?: string }
  | { kind: "video"; duration: number; audio: boolean }
) & (
  | { can_generate: true; blocked_by: null }
  | { can_generate: false; blocked_by: "PAID_PLAN_REQUIRED" | "MAX_CREDITS_EXCEEDED" | "INSUFFICIENT_CREDITS" }
)

export interface AccountStatus {
  generation_access?: Record<"image" | "video", "ready" | "MISSING_SCOPE" | "ACCESS_UNAVAILABLE" | "PAID_PLAN_REQUIRED" | "INSUFFICIENT_CREDITS">
  status: string
  workspace_id: string
  credits_available: number
  scopes: ApiKeyScope[]
  available_models: ModelInfo[]
}

export interface ModelsResult {
  status: string
  workspace_id: string
  /** The models the API uses when a request names none. */
  defaults?: { image?: string; video?: string }
  image_models: ModelInfo[]
  video_models: ModelInfo[]
}
