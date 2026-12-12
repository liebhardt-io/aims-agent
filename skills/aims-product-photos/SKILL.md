---
name: aims-product-photos
description: Prepare a catalog of product images for a store or marketplace with AI Media Studio. Use when several items need the same background, framing or product listing treatment.
---

# Prepare product photos

Ask for the destination and merchandising requirements that affect the shot. Preserve item identifiers in filenames. Use one source per item, a consistent camera angle, background and margin. Keep the original label, logo, variant color, materials, dimensions and silhouette. Compare those details with the input and flag drift or unreadable text. If you cannot inspect the result, ask for a human review before processing more products.

Start with "Replace only the background with a plain white sweep and a soft contact shadow. Keep the product, its proportions and the printed label unchanged. Show the complete item." For branded scenes, approve the clean product shot first. Quote additional scenes separately.

## Edit a local folder

For a uniform set, check `aims batch --help` for availability. Confirm the selected input folder, output folder, instruction and total budget. Get a current edit model ID from `aims models --type image --json`. Keep the original photos private. Use only a folder the user authorized for this job.

```sh
aims batch "$input" "$instruction" --model "$model" --output "$output" --budget "$budget" --json
```

This lists the local files and divides the budget evenly, rounding down to a whole credit per photo. Check the planned files and cap with the user. Confirm `aims whoami --json` shows image access and both media scopes. A local plan does not check the price. Each live step uploads, quotes, and caps each edit before spending.

1. With permission to upload and spend within those limits, repeat the same command with `--sample`. Show the result beside the original. Wait for review.
2. Only after approval of the sample and remaining spend, replace `--sample` with `--approve-rest`. Keep the folder, options and instruction unchanged.
3. Preserve the output folder including its private `.aims` receipts. Repeat the same stage to recover a pending edit or download. An unresolved attempt without an ID needs a workspace check. Never start a fresh run to bypass it.

## Use hosted MCP

Check `get_account` and `list_models` first. Use one workspace URL per edit. Only use `upload_image` for authorized attachment bytes supplied by the client. A local path alone will not work.

Call `quote_generation` with `request` containing `kind: "edit"`, the prompt, one URL in `image_urls`, the chosen model and settings. Put `max_credits` at the top level. Stop if blocked or outside the total. After approval, pass the same settings to `edit_image` without `kind`, with `max_credits` at most the approved quote. Review one sample before continuing. Track total spend including pending jobs. Use `get_media` for pending IDs. Never retry a timeout blindly.

Report completed files or private links, items needing review, and credits used. Keep publishing separate unless the user requested it.
