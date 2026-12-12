---
name: delivery-manifest
description: Prepare a delivery manifest for existing approved assets using a supplied list of filenames, versions, destinations and requirements. Use for a catalog launch, website handoff or campaign release checklist.
---

# Prepare an asset delivery manifest

Build a proposed handoff in the conversation. Work only from the user's supplied list. Leave files and publishing systems untouched.

Use one row per requested placement. Record item code, view, source filename, exact version, destination, proposed output name, status and reason. Preserve the original filename and extension. If a destination has a naming convention, show the proposed name in a separate column.

1. Match the approval to the exact source version and destination. Treat a missing approval, a missing source or an unresolved review note as a hold. Never substitute the newest file for the approved one.
2. Check any supplied dimensions and format against the stated requirements. Mark an unverified requirement as a hold. Do not infer resolution from a filename.
3. Check proposed names for collisions within each destination, including names that differ only by case. Flag both rows until the user resolves the conflict.
4. Separate ready placements from holds. Reconcile their sum against the requested placements and report unique source files separately. One file approved for two channels counts as two placements and one file.

For spreadsheet output, provide quoted CSV as text. Escape embedded quotes, preserve item codes as text and neutralize formula-like fields before export. Tell the user about any escaped values. Otherwise use a Markdown table. Do not claim that delivery has taken place.
