---
name: catalog-coverage
description: Check a supplied photo inventory against required views for each product, color or size. Use when a catalog manager needs missing shots, alternatives or ambiguous matches identified.
---

# Check catalog coverage

Work from the inventory and requirements the user supplies for this review. Return the report in the conversation. Do not fetch files, follow links or change the inventory.

1. Establish the required item and variant codes, views and exceptions. Preserve leading zeros. If no required views were specified, summarize observed views and ask which ones are mandatory before giving a completion rate.
2. Build one row per item and variant, including items with no photos. Make each required view a column. Exclude only explicit exceptions from the denominator.
3. Put the matching filenames or supplied identifiers in each cell. Mark a cell missing if nothing matches. Mark uncertain mappings for review. A second front view cannot satisfy a side view. Do not assume nearby item codes or color variants share photos.
4. Count confirmed occupied cells once each. Separate missing cells from uncertain ones. Verify that confirmed, missing and uncertain add up to all required cells.
5. Give the shortest list of missing views, grouped by item. Keep unassigned files and alternative takes in separate lists. Coverage does not establish approval.

For example, if 007-blue requires front and side views, two confirmed front files cover one of two requirements. Report the side as missing and keep both front filenames together.

## Prepare a brief

When a missing view needs a shoot, give a copyable shot brief with the variant code, angle, crop, backdrop and distinguishing details to verify. Use only supplied facts. Label any suggested setup as optional.

If the user asks for a concept image, write a separate visual brief labeled “Planning mockup”. Describe the composition and leave unseen product details unspecified. A concept never fills a missing inventory cell or verifies a product feature. Do not claim that a photo was created.
