# Source replacement

<!-- setup-data-project:guide-source-replacement:start / Safe to remove if you don't want this generated section. -->

**Goal:** Resolve the file conflict with the user and keep the source records current.

Show the user the conflicting path and wait for their choice before changing either file.

When the path matches an entry in the index, ask the user which option they want.

- **Skip the import.** If the user confirms it’s the same copy, keep the existing source ID and update its recorded paths if it moved.
- **Rename the old file as a dated version.** Rename the old file to an unused dated filename agreed with the user. Keep its source ID and update its path in the index and other records. Save the incoming file under its original name.
- **Rename the incoming file.** Agree on an unused filename with the user and save the incoming file under that name. Keep the existing file and its source ID.

If a different file occupies the path without an index entry, ask whether to replace it or skip the import.

If the indexed file was already overwritten and the user wants to keep both versions, ask for the earlier copy before proceeding.

Give any newly imported file a new source ID and process it using the intake steps in [Sources](sources.md).

The conflict is resolved when the user’s choice has been carried out and the index and any affected records reflect it.

<!-- setup-data-project:guide-source-replacement:end / End of generated section. -->
