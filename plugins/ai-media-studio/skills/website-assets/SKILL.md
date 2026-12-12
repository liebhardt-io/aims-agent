---
name: website-assets
description: Plan and generate coordinated website images in AI Media Studio for hero sections, cards and social previews.
---

# Prepare website assets

Map missing images to their intended page slots, both desktop and mobile. Leave room for live text. Use kind image and generate_image. For approved image references use kind edit and edit_image with image_urls. Review one hero before creating other sizes. Return intended filenames, crops, links and alt text.

## Work with the connected AI Media Studio server

Check get_account for workspace access. Use list_models for current compatible models. If disconnected, ask the user to connect through the client. Never request secrets in chat. Use workspace references. For a new attachment, ask permission before calling upload_image with client-supplied bytes. If the client cannot supply bytes, ask for a workspace image.

Use quote_generation with kind, prompt, model and settings inside request. Set any max_credits limit at the top level. Show credits_required and stop if can_generate is false or the user only requested a plan.

After approval, use the same settings on the generation tool without kind. Set max_credits to the approved cost or a lower remaining limit. Track the full budget across calls, including pending jobs. Use get_media for pending IDs. Never repeat an unresolved job. Return completed links and credit usage. Keep results private unless the user explicitly requests sharing.
