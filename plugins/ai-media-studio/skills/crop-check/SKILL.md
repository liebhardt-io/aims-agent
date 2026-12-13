---
name: crop-check
description: Check whether an existing photo can fill one or more requested pixel sizes without upscaling or clipping a specified safe area. Use for avatar, banner, catalog and responsive website crops.
---

# Check crop feasibility

Use only dimensions and placement notes supplied in chat. Give a numerical plan without modifying any files. Treat dimensions as width by height after orientation. Ask for missing dimensions only when needed. A ratio alone permits a framing estimate but cannot establish output resolution.

## Find the largest exact crop

For each placement reduce the target width and height to the smallest whole-number ratio a to b. Divide source width by a and source height by b. Round the smaller result down to a whole number k. The largest exact crop is a times k wide and b times k high.

If k is zero, report no exact whole-pixel crop and stop for that placement. Reject zero, negative or fractional pixel dimensions. A crop smaller than the requested output needs upscaling. Do not assume upscaling, stretching or padding is acceptable.

Subtract the crop from the source to find pixel loss on each axis. For a centered crop split the loss equally, putting any odd pixel on the right or bottom. Report the crop origin from the top left. An exact fit removes zero pixels.

## Check the subject area

Use a supplied safe rectangle only when its bounds and units are clear. Express its edges as distances from the top left, with right and bottom exclusive. Verify it lies inside the source. For each axis the earliest valid crop origin is the larger of zero and the far edge minus crop length. The latest is the smaller of the near edge and source length minus crop length. If either interval is empty, report "no safe origin" for that placement. If you show centered offsets for comparison, label them as an example that clips the subject. Otherwise choose the whole-pixel origin closest to center within each interval. For a required center crop, flag any subject bounds that fall outside that crop even if a shift would help.

Without subject bounds, flag framing for visual review. For a circular avatar, a square fit alone cannot confirm corner visibility. Flag the circular mask for review.

Return one row per placement with largest crop, origin, pixels removed, resolution verdict and framing verdict. Keep the two verdicts separate. Suggest another source or placement for blocked rows.

Example: A 1600 by 1200 source for an 800 by 800 square allows a 1200 by 1200 crop. The centered origin is 200, 0. If the safe area starts at x 80 and ends at x 1100, shift the origin to 80, 0. The output fits without enlargement.

## Prepare a brief

If a crop is feasible and the user wants the edit, give one copyable brief per requested shape with the computed size, origin and protected area. If the crop clips the subject, propose padding or extending only the background when the user allows it. Require a framing check at the final size. Do not treat extra background as restored subject detail. If the user only wants the calculation, finish with the verdict.
