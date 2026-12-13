---
name: print-size
description: Check whether a photo has enough pixels for a physical print, album page or poster. Use for print dimensions in inches or centimeters, effective pixels per inch and maximum size at a requested resolution.
---

# Check print resolution

Use dimensions supplied in chat. Work in width by height after orientation. Ask for missing units or dimensions that change the answer. Reject nonpositive values and fractional source pixels. Do not infer the available pixels from a resolution tag or a printer's dots per inch.

Convert centimeters to inches by dividing by 2.54 and millimeters by 25.4. Use the full printed area. Add bleed on each edge only if specified and excluded from the supplied dimensions.

For each size, report the fit, effective pixels per inch (PPI) and whether it meets the user's target without enlarging.

- For an edge-to-edge print, divide source width by print width in inches and source height by print height in inches. The smaller value sets the effective PPI. If ratios differ, say which axis loses content. Subject placement still needs review.
- To keep the whole image, use the larger PPI value. Divide each pixel dimension by it to give the actual image size. State where margins remain. If the user gave no preference and the ratios differ, show both options.
- For a target PPI, round each required pixel dimension up. Compare before rounding the displayed PPI. Divide the source dimensions by the target for the largest uncropped print at the original ratio. If the target is missing, report effective PPI and ask for the lab's requirement. Avoid a universal quality cutoff.

For example, 3000 by 2000 pixels at 12 by 8 inches yields 250 PPI. A 300 PPI target needs 3600 by 2400 pixels. The original fits 10 by about 6.67 inches at that target.

## Prepare a brief

When a print falls short and the user accepts enlargement, give a short brief for a test print. Include the original pixel dimensions, minimum output dimensions, approved crop and details to preserve. Ask for a check of the exported dimensions and a small proof at final scale. Avoid promising that enlargement restores lost detail. If enlargement was ruled out, keep the smaller size or larger source recommendation.
