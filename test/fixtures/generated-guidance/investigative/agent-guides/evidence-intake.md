# Evidence intake guide

<!-- setup-data-project:guide-evidence-intake:start / Safe to remove if you don't want this generated section. -->

**Goal:** Register, review, and save each new original before using it as evidence.

## Register originals

Setup creates the source index at `sources/README.md`. It lists each registered original’s source ID and review status, with links to the original file and its source notes.

1. Check the index for existing registrations and take in unregistered originals added to `sda/data/` or attached in chat. If an older project has an `originals/` folder, check it for unregistered files too. Keep registered originals at their recorded paths and reuse their registration if the same source arrives again unchanged. Assign each new original a stable, unique ID and record its SHA-256 checksum. Move dropped files or copy chat attachments to `sda/data/<source-id>/<filename>`, preserving the bytes and filename. If the bytes of a registered original change, follow [Source replacement](#source-replacement). For manual edits to source notes, follow [Confirm corrections](#confirm-corrections).
2. Record who created or supplied each file, how the reporter obtained it, source links, and any context the reporter provides. Ask about material gaps in one chat reply. Mark any unknown context or provenance and label reporter notes as such. Add the source to the index with its ID, a short description, links to the original and its source folder, and review status.
3. Spawn one sub-agent per original file, with the capabilities to inspect that file. Run reviews in parallel as slots become available. Give each sub-agent its assigned original, relevant reporter context, and the review instructions below. If delegation is unavailable, review the file directly when you have the required capabilities. The main agent checks each review for coverage and usable citations, then writes the database, source Markdown, and index. Tell the reporter which files are still under review. Wait for active reviews to finish or for the reporter to set the affected files aside before giving substantive answers.
4. If a review fails or part of a file is inaccessible, state which file and part failed and which capability is needed. Ask the reporter whether to retry, supply a usable copy or transcript, or continue with the gap documented. Record the decision and the scope actually reviewed.

## Review and cite originals

Return a description, a summary, citable passages, and located mentions of people, companies, places, and dates. Label uncertain readings and gaps. Preserve the original wording of quotations. Keep source text, reviewer summaries, and observations identifiable by their kind.

- **PDF.** Read the text and inspect page images for scans, handwriting, layout, or visuals. Verify uncertain OCR against the page. Cite the one-based PDF page or page range. Add the printed page label when it helps the reporter find the passage.
- **Photo.** Describe the visible evidence and transcribe relevant legible text. Cite a region the reporter can find, such as the lower-right corner containing a date stamp.
- **CSV.** Review headers and representative records, and use [SDA tips](sda-tips.md) for calculations. Preserve original record numbers (one-based data records excluding the header) and any identifying fields before filtering or sorting. Cite record numbers or unique original record keys.
- **Audio and video.** Transcribe speech with start and end timestamps. Identify speakers where supported and label uncertain speakers. Timestamp relevant sounds and visual observations separately from speech. Record inaudible, obscured, or inaccessible intervals. Outline each minute of the recording in the timeline, including gaps, so the reporter can navigate to the precise time ranges.

Split long text into passages at paragraphs, sentences, or speaker turns. Aim for a short paragraph per passage and keep enough surrounding text to preserve meaning. Retain the original page range or timestamps for every passage.

## Save the review

On first intake, create `evidence.duckdb` in the project root using the full SDA package and `new SimpleDB({ file: "evidence.duckdb" })`. Reopen the same file for later work. Treat the database as the authoritative record for active evidence. Keep these tables and add investigation-specific tables when needed.

| Table | Records |
| --- | --- |
| `sources` | `source_id`, project-relative `original_path`, `sha256`, `media_type`, `provenance`, `reporter_context`, and `review_status`. |
| `evidence` | `evidence_id`, `source_id`, `kind`, `text`, and original `locator`. Kinds include source text, summary, transcript, and timestamped observation. |
| `mentions` | `mention_id`, `evidence_id`, precise `locator`, `kind`, `wording`, optional `normalized_value`, and `date_role` for dates. |
| `identity_decisions` | `mention_id_a`, `mention_id_b`, `decision`, and the reporter's `note` if supplied. |

Use `source_id`, `evidence_id`, and `mention_id` as the keys for their respective tables. Keep one identity decision per pair of mentions. Record what each date means, such as an event date, a document date, or a deadline. Preserve the precision supported by the original. Expose `people`, `companies`, and `dates` as named views of the corresponding mentions with their source IDs and original locators. Use these views to reuse reviewed evidence in timelines, charts, and analysis.

Write `sources/<source-id>/summary.md` with the source description, context, summary, cited evidence, and review limits. Add `transcript.md` and `timeline.md` there for recordings when applicable. Keep evidence IDs and locators visible beside passages so corrections can be matched to the database. Save each source’s database changes together, write its Markdown from the same review, then update the index. Check that file links work and source IDs, locators, and review status agree before marking a source ready. If a save is interrupted, reconcile the files and database by source ID before resuming. Track the index, source Markdown, methodology, and code in Git. Keep originals, the evidence database, caches, and credentials out of Git.

In the **Sources** section near the top of `methodology/methodology.md`, summarize the source context confirmed with the reporter, the evidence coverage, and gaps or review limits that affect the investigation. Link to `sources/README.md` for the source records and update the summary as sources are reviewed.

Before staging evidence-related changes, verify each private path with `git check-ignore -- <path>`, including database spill files under `evidence.duckdb.tmp/`. Stage the intended files by name and flag any private path that Git does not report as ignored.

## Configure embeddings

If no embedding model is configured at first intake, ask the reporter whether they want semantic search and record their choice in `methodology/methodology.md`. Continue with the other search methods while setup is pending. When enabled and configured, use `aiEmbeddings()` during intake. If enabled later, backfill from the saved passages. Reuse embeddings when the passage and model are unchanged, and refresh them when the text or model changes.

## Confirm corrections

When you find manual evidence edits in source Markdown, use Git diffs and the database to identify the change. Show the reporter the before and after at the original locator, check them against the original when possible, and ask for confirmation before accepting the edit into active evidence. Apply the confirmed change to the database and Markdown, update affected mentions and search data, and rerun or flag affected findings and outputs. Update the affected sections of `methodology/methodology.md`.

## Source replacement

When changed bytes arrive for a registered source, ask whether to retain both versions or replace the old original. Give the new content a fresh ID and review it using [Register originals](#register-originals). If the reporter keeps both, retain separate originals and citations for each. If the old bytes were overwritten, tell the reporter and ask for the old copy if they want to retain it.

If the reporter chooses replacement, remove the old file, source folder, index entry, evidence records, and derived search data from the active investigation using the old ID. Recheck identity decisions and active findings that use the old source. Remove decisions that depend on withdrawn mentions or confirm them again using active evidence. Revise or flag affected findings and rerun affected analyses and outputs. Update the affected sections of `methodology/methodology.md`. Preserve earlier Git milestones and chat replies. Use the active source registry to check whether a historical citation is still available before relying on it.

## Return to Sources

Evidence intake is complete when the required originals are ready (or the reporter has agreed to proceed with gaps) and the source context and review limits are recorded in `methodology/methodology.md`. Return to [Sources](sources.md) for the stage completion check.

<!-- setup-data-project:guide-evidence-intake:end / End of generated section. -->
