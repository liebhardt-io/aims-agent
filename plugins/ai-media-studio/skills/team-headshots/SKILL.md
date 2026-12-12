---
name: team-headshots
description: Prepare matching team portraits for a website or directory with AI Media Studio.
---

# Prepare team portraits

Use one source per person with permission. Agree on a consistent crop, wardrobe, background and lighting. Use kind edit and edit_image with one URL per call in image_urls. Preserve expression, age, facial proportions and skin texture. Show the first portrait beside the original. Wait for review before processing the remaining people.

## Work with the connected AI Media Studio server

Check get_account for workspace access. Use list_models for current compatible models. If disconnected, ask the user to connect through the client. Never request secrets in chat. Use workspace references. For a new attachment, ask permission before calling upload_image with client-supplied bytes. If the client cannot supply bytes, ask for a workspace image.

Use quote_generation with kind, prompt, model and settings inside request. Set any max_credits limit at the top level. Show credits_required and stop if can_generate is false or the user only requested a plan.

After approval, use the same settings on the generation tool without kind. Set max_credits to the approved cost or a lower remaining limit. Track the full budget across calls, including pending jobs. Use get_media for pending IDs. Never repeat an unresolved job. Return completed links and credit usage. Keep results private unless the user explicitly requests sharing.
