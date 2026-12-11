# Evidence intake guide

<!-- setup-data-project:guide-evidence-intake:start / Safe to remove if you don't want this generated section. -->

**Goal:** Describe what each original contains and save evidence with citations back to the source.

## Review and cite originals

Open the file assigned in [Sources](sources.md), using the source ID and context supplied with it.

Use answers already recorded in `sources/<source-id>/summary.md`. Check the assigned file for answers to the other questions below.

- How did the user get this copy?
- Who created, collected, or published it?
- Is there a link to the original source?
- How was it created, and what does it cover?

If you’re a sub-agent, tell the main agent which answers you found in the file, where you found them, and which questions still need the user’s input.

Return a description, a summary, citable passages, and located mentions of people, companies, places, and dates. Label uncertain readings and gaps. Preserve the original wording of quotations. Keep source text, reviewer summaries, and observations identifiable by their kind.

- **PDF.** Read the text and inspect page images for scans, handwriting, layout, or visuals. Verify uncertain OCR against the page. Cite the one-based PDF page or page range. Add the printed page label when it helps the user find the passage.
- **Photo.** Describe the visible evidence and transcribe relevant legible text. Cite a region the user can find, such as the lower-right corner containing a date stamp.
- **Audio and video.** Transcribe speech with start and end timestamps. Identify speakers where supported and label uncertain speakers. Timestamp relevant sounds and visual observations separately from speech. Record inaudible, obscured, or inaccessible intervals. Outline each minute of the recording in the timeline, including gaps, so the user can navigate to the precise time ranges.

Split long text into passages at paragraphs, sentences, or speaker turns. Aim for a short paragraph per passage and keep enough surrounding text to preserve meaning. Retain the original page range or timestamps for every passage.

If you’re a sub-agent, return the findings and any access gaps to the main agent. The main agent tells the user which files are still under review. If a file or part of it is inaccessible, identify what is missing and what capability is needed. The main agent asks whether to retry, get a usable copy or transcript, or proceed with the gap documented. Record the decision and the scope actually reviewed.

## Save the review

The main agent checks the reviews and confirms the source context in [Sources](sources.md#record-source-context) before updating the database, source notes, and index. On first intake, create `evidence.duckdb` in the project root using the full SDA package and `new SimpleDB({ file: "evidence.duckdb" })`. Reopen the same file for later work. Treat the database as the authoritative record for active evidence. Keep these tables and add investigation-specific tables when needed.

Record the original’s SHA-256 checksum with its source ID. If the bytes of a registered original changed, follow [Source replacement](#source-replacement) before updating its evidence. For manual edits to source notes, follow [Confirm corrections](#confirm-corrections).

| Table | Records |
| --- | --- |
| `sources` | `source_id`, project-relative `original_path`, `sha256`, `media_type`, `provenance`, `reporter_context`, and `review_status`. |
| `evidence` | `evidence_id`, `source_id`, `kind`, `text`, and original `locator`. Kinds include source text, summary, transcript, and timestamped observation. |
| `mentions` | `mention_id`, `evidence_id`, precise `locator`, `kind`, `wording`, optional `normalized_value`, and `date_role` for dates. |
| `identity_decisions` | `mention_id_a`, `mention_id_b`, `decision`, and the user's `note` if supplied. |

Use `source_id`, `evidence_id`, and `mention_id` as the keys for their respective tables. Keep one identity decision per pair of mentions. Record what each date means, such as an event date, a document date, or a deadline. Preserve the precision supported by the original. Expose `people`, `companies`, and `dates` as named views of the corresponding mentions with their source IDs and original locators. Use these views to reuse reviewed evidence in timelines, charts, and analysis.

Add the source description, summary, cited evidence, and review limits to `sources/<source-id>/summary.md` alongside the recorded context. Add `transcript.md` and `timeline.md` there for recordings when applicable. Keep evidence IDs and locators visible beside passages so corrections can be matched to the database. Save each source’s database changes together, write its Markdown from the same review, then update the index. Check that file links work and source IDs, locators, and review status agree before marking a source ready. If a save is interrupted, reconcile the files and database by source ID before resuming. Track the index, source Markdown, methodology, and code in Git. Keep originals, the evidence database, caches, and credentials out of Git.

Before staging evidence-related changes, verify each private path with `git check-ignore -- <path>`, including database spill files under `evidence.duckdb.tmp/`. Stage the intended files by name and flag any private path that Git does not report as ignored.

## Configure embeddings

If no embedding model is configured at first intake, ask the user whether they want semantic search and record their choice in `methodology/methodology.md`. Continue with the other search methods while setup is pending. When enabled and configured, use `aiEmbeddings()` during intake. If enabled later, backfill from the saved passages. Reuse embeddings when the passage and model are unchanged, and refresh them when the text or model changes.

## Confirm corrections

When you find manual evidence edits in source Markdown, use Git diffs and the database to identify the change. Show the user the before and after at the original locator, check them against the original when possible, and ask for confirmation before accepting the edit into active evidence. Apply the confirmed change to the database and Markdown, update affected mentions and search data, and rerun or flag affected findings and outputs. Update the affected sections of `methodology/methodology.md`.

## Source replacement

When changed bytes arrive for a registered source, ask whether to retain both versions or replace the old original. Give the new copy its own source ID in [Sources](sources.md) before reviewing it. If the user keeps both, retain separate originals and citations for each. If the old bytes were overwritten, tell the user and ask for the old copy if they want to retain it.

If the user chooses replacement, remove the old file, source folder, index entry, evidence records, and derived search data from the active investigation using the old ID. Recheck identity decisions and active findings that use the old source. Remove decisions that depend on withdrawn mentions or confirm them again using active evidence. Revise or flag affected findings and rerun affected analyses and outputs. Update the affected sections of `methodology/methodology.md`. Preserve earlier Git milestones and chat replies. Use the active source registry to check whether a historical citation is still available before relying on it.

## Return to Sources

Evidence intake is complete when the required originals are ready (or the user has agreed to proceed with gaps) and the index and source notes reflect the reviews and their limits. Return to [Sources](sources.md) for the stage completion check.

<!-- setup-data-project:guide-evidence-intake:end / End of generated section. -->
