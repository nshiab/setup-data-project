# Working with evidence

<!-- setup-data-project:guide-investigative:start / Safe to remove if you don't want this generated section. -->

**Goal:** Find reviewed evidence and verify claims against the originals.

## Search and confirm identities

Read [SDA tips](sda-tips.md) before querying the database with SDA. Work on a scratch copy or write results to a separate table when a method modifies its input. Search active evidence and return passages with their source IDs and original locators.

- **Exact lookup.** Use equality filters (`filter()`) for a known ID or exact field value.
- **Literal search.** Use `searchText()` for a known word or phrase in the saved text. On SDA versions without it, use a literal substring condition with `filter()`, such as `filter("contains(lower(text), 'city council')")`. Lowercase the search term for a case-insensitive match and double any single quotes in the SQL literal.
- **Fuzzy matching.** Use `fuzzyJoin()` on mentions for spelling variants and candidate identity matches.
- **Ranked keyword search.** Use `bm25()` with the evidence ID as the unique row key. Refresh the full-text index after changes that affect the indexed text or rows.
- **Semantic search.** When enabled and configured, use `aiVectorSimilarity()` for passages that use different wording, or `hybridSearch()` to combine vector similarity and BM25. Use the same model for passages and queries.

When an ambiguous match affects the work, show the cited mentions side by side and ask whether they refer to the same person, company, place, or other entity. Record the decision as `confirmed`, `different`, or `to check` with the cited mention IDs. Use confirmed decisions in joins and keep unresolved matches as candidates.

## Verify claims and citations

Use the source index to find originals and the source ID to find their notes at `sources/<source-id>/summary.md`. Check consequential claims against the original and cite the source ID and usable location next to each claim. Use a link to the original where the interface supports it. For new material, return to [Sources](sources.md). Return to [Analysis](analysis.md) to record findings and their limitations.

## Confirm corrections

For manual edits, follow [Confirm corrections](evidence-intake.md#confirm-corrections).

## Source replacement

If a registered original has changed, follow [Source replacement](source-replacement.md).

<!-- setup-data-project:guide-investigative:end / End of generated section. -->
