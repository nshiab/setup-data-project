# Investigative guide

<!-- setup-data-project:guide-investigative:start / Safe to remove if you don't want this generated section. -->

Search the evidence database to answer the reporter’s questions. Use the source index to find originals and source notes. Check consequential claims against the original and cite the source ID and usable location next to each claim. Use a link to the original where the interface supports it. For new originals, follow the [Evidence intake guide](evidence-intake.md).

## Search and confirm identities

Use SDA and work on a scratch copy or write results to a separate table when a method modifies its input. Search active evidence and return passages with their source IDs and original locators.

- **Exact lookup.** Use equality filters (`filter()`) for a known ID or exact field value.
- **Literal search.** Use `searchText()` for a known word or phrase in the saved text. On SDA versions without it, use a literal substring condition with `filter()`, such as `filter("contains(lower(text), 'city council')")`. Lowercase the search term for a case-insensitive match and double any single quotes in the SQL literal.
- **Fuzzy matching.** Use `fuzzyJoin()` on mentions for spelling variants and candidate identity matches.
- **Ranked keyword search.** Use `bm25()` with the evidence ID as the unique row key. Refresh the full-text index after changes that affect the indexed text or rows.
- **Semantic search.** When enabled and configured, use `aiVectorSimilarity()` for passages that use different wording, or `hybridSearch()` to combine vector similarity and BM25. Use the same model for passages and queries.

When an ambiguous match affects the work, show the cited mentions side by side and ask whether they refer to the same person, company, place, or other entity. Record the decision as `confirmed`, `different`, or `to check` with the cited mention IDs. Use confirmed decisions in joins and keep unresolved matches as candidates.

## Confirm corrections

When you find manual evidence edits in source Markdown, use Git diffs and the database to identify the change. Show the reporter the before and after at the original locator, check them against the original when possible, and ask for confirmation before accepting the edit into active evidence. Apply the confirmed change to the database and Markdown, update affected mentions and search data, and rerun or flag affected findings and outputs.

## Source replacement

When changed bytes arrive for a registered source, ask whether to retain both versions or replace the old original. Give the new content a fresh ID and review it with the [Evidence intake guide](evidence-intake.md). If the reporter keeps both, retain separate originals and citations for each. If the old bytes were overwritten, tell the reporter and ask for the old copy if they want to retain it.

If the reporter chooses replacement, remove the old file, source folder, index entry, evidence records, and derived search data from the active investigation using the old ID. Recheck identity decisions and active findings that use the old source. Remove decisions that depend on withdrawn mentions or confirm them again using active evidence. Revise or flag affected findings and rerun affected analyses and outputs. Preserve earlier Git milestones and chat replies. Use the active source registry to check whether a historical citation is still available before relying on it.

## Analyze and present

For tabular analysis, read [SDA tips](sda-tips.md). Use [Methodology](methodology.md) for research questions and methods, [Data processing](data-processing.md) for reproducible calculations, and [Presentation](presentation.md) for verified outputs. Use the [Evidence intake guide](evidence-intake.md) for originals when those guides discuss source intake.

<!-- setup-data-project:guide-investigative:end / End of generated section. -->
