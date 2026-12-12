---
name: social-campaign
description: Adapt a photo into coordinated post images and optional motion clips in AI Media Studio.
---

# Prepare a social campaign

Agree on channels, formats and a total budget. Keep product details intact and reserve space for overlays. Use kind edit and edit_image with image_urls. Review the first composition. Quote an optional clip separately using kind video and generate_video with the approved image_url. Return links organized by channel and format.

## Work with the connected AI Media Studio server

Check get_account for workspace access. Use list_models for current compatible models. If disconnected, ask the user to connect through the client. Never request secrets in chat. Use workspace references. For a new attachment, ask permission before calling upload_image with client-supplied bytes. If the client cannot supply bytes, ask for a workspace image.

Use quote_generation with kind, prompt, model and settings inside request. Set any max_credits limit at the top level. Show credits_required and stop if can_generate is false or the user only requested a plan.

After approval, use the same settings on the generation tool without kind. Set max_credits to the approved cost or a lower remaining limit. Track the full budget across calls, including pending jobs. Use get_media for pending IDs. Never repeat an unresolved job. Return completed links and credit usage. Keep results private unless the user explicitly requests sharing.
