# Data intake guide

<!-- setup-data-project:guide-data-intake:start / Safe to remove if you don't want this generated section. -->

**Goal:** Describe what the assigned dataset contains and save its initial profile in the source notes.

## Explore the dataset

Inspect the assigned dataset and its supporting documentation. Read [SDA profiling tips](sda-tips.md#profile-a-dataset) for guidance on using the library. Load tabular files ([loadData()](../docs/simple-data-analysis/docs/classes/SimpleTable/loadData.md)) or geospatial files ([loadGeoData()](../docs/simple-data-analysis/docs/classes/SimpleTable/loadGeoData.md)) and preview a few rows ([log()](../docs/simple-data-analysis/docs/classes/SimpleTable/log.md)).

Use answers already recorded in `sources/<source-id>/summary.md`. Check the assigned file for answers to the other questions below.

- How did the user get this copy?
- Who created, collected, or published it?
- Is there a link to the original source?
- How was it created, and what does it cover?

If you’re a sub-agent, tell the main agent which answers you found in the file, where you found them, and which questions still need the user’s input.

When citing individual records, preserve their unique source keys or original record numbers before filtering or sorting. Count records from 1, excluding the header.

Record these details in the initial profile.

- The number of rows and columns, what each row represents, and the time, place, or population covered where known.
- Each column’s name, type, meaning, and units where applicable. Use the source documentation for definitions and flag any that are unclear.
- Numeric and date ranges, representative values for categorical columns, and missing-value counts for each column. Note documented codes for missing or suppressed values.

Flag any fields you couldn’t inspect and any limits on what the profile covers.

## Save source notes

Add the profile to `sources/<source-id>/summary.md` using the ID supplied by the main agent in [Sources](sources.md). Keep the recorded source context and add the path to the saved file and any supporting documentation you used.

Return the summary path and any missing material, new source links, or follow-up questions to the main agent. Data intake is complete when the profile and its gaps are recorded and the main agent has the summary path.

<!-- setup-data-project:guide-data-intake:end / End of generated section. -->
