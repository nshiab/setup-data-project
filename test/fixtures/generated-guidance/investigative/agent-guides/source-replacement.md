# Source replacement

<!-- setup-data-project:guide-source-replacement:start / Safe to remove if you don't want this generated section. -->

**Goal:** Resolve the file conflict with the user and keep the source records current.

For a match in the index, confirm with the user whether it’s the same copy. If it is, reuse its source ID, update its recorded paths if it moved, and skip the import.

For a different file, show the user the conflicting path and ask whether to rename the incoming file, replace the existing file, or skip the import. Wait for their choice before changing either file. If the existing file was already overwritten, tell the user and ask for the earlier copy if they choose to keep it.

- **Rename the incoming file.** Agree on an unused name and return to [Sources](sources.md) to import it with a new source ID.
- **Replace the existing file.** Save the replacement at the approved path. If the previous file was registered, remove its index entry, source notes, evidence records, and search data from the active investigation using its old ID. Use [Sources](sources.md) to register and review the replacement with a new source ID. Recheck affected identity decisions, findings, analyses, and outputs. Record the changes in `methodology/methodology.md`.
- **Skip the import.** Keep the existing source and continue with [Sources](sources.md).

The conflict is resolved when the user’s choice has been carried out and the index and any affected records reflect it.

<!-- setup-data-project:guide-source-replacement:end / End of generated section. -->
