---
name: aims-social-campaign
description: Adapt an approved image or product photo into a coordinated set of social posts, ad creatives and optional motion clips with AI Media Studio.
---

# Prepare a social campaign

Agree on channels, dimensions, deliverables and a total credit limit. Start with one master visual. Use an existing workspace image or upload an authorized local source through `aims upload`. Keep label text and logos legible. Reserve margins for the overlay and place exact text in an editable design where possible.

Show the first visual alongside the original. Wait for approval before proposing channel variants. Quote each crop or edit and show the total. If motion was requested, select an image-to-video model using the approved frame as `image_url`. Confirm the resolved seconds, expected audio and price separately. Save by channel, format and version with a short manifest.

## Cost and recovery

Check `get_account` and `list_models` on AIMS. Use live IDs. For each output call `quote_generation` with a nested `request` containing `kind` (image, edit or video), prompt and the exact settings. Set the optional cap at the top level. For local projects the equivalent is `aims image`, `aims edit` or `aims video` with `--quote --json`. Confirm the model, settings, total estimate and approved spending limit. Stop if blocked. If the user only asked for a plan, stop before uploading or spending.

With approval, call the corresponding `generate_image`, `edit_image` or `generate_video` tool with the same arguments excluding `kind`. Set `max_credits` to the approved cost or a lower remaining limit. Track the total including pending charges. Pause when costs or scope change. Save each media ID and result before the next request. Use `get_media` for pending IDs and recover failed downloads from completed URLs. Never retry an unresolved generation.

Report the files or private links, any missing outputs and credits spent. Do not publish, deploy or message anyone without permission.
