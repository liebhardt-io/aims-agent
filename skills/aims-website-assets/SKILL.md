---
name: aims-website-assets
description: Replace website placeholders or prepare a coordinated set of hero, card and social preview images in a website project using AI Media Studio.
---

# Prepare website assets

Inspect the target page and asset conventions. List the missing slots, rendered ratios at desktop and mobile widths, and where text overlays an image. Reuse existing work when it fits. Leave unrelated media, logos and customer photos alone.

Propose a short visual brief and a named output for each slot. Quote one representative hero first. Generate it only when approved. Show the actual crop and wait for style approval before generating the other slots. Keep headings and interface text in the page markup. Reuse an approved workspace result as a reference only if requested.

For local projects download to new project paths with `--output` or save a completed URL directly. Verify the file type and dimensions. Update references and descriptive alt text when requested. Test the page at both widths. In a chat without file access, provide an asset map with filenames, links, alt text and intended crops.

## Cost and recovery

Check `get_account` and `list_models` on AIMS. Use live IDs. For each output call `quote_generation` with a nested `request` containing `kind` (image, edit or video), prompt and the exact settings. Set the optional cap at the top level. For local projects the equivalent is `aims image`, `aims edit` or `aims video` with `--quote --json`. Confirm the model, settings, total estimate and approved spending limit. Stop if blocked. If the user only asked for a plan, stop before uploading or spending.

With approval, call the corresponding `generate_image`, `edit_image` or `generate_video` tool with the same arguments excluding `kind`. Set `max_credits` to the approved cost or a lower remaining limit. Track the total including pending charges. Pause when costs or scope change. Save each media ID and result before the next request. Use `get_media` for pending IDs and recover failed downloads from completed URLs. Never retry an unresolved generation.

Report the files or private links, any missing outputs and credits spent. Do not publish, deploy or message anyone without permission.
