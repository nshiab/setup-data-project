# Data intake guide

<!-- setup-data-project:guide-data-intake:start / Safe to remove if you don't want this generated section. -->

**Goal:** Describe what each dataset contains and save an initial profile in its source notes.

## Collect inputs

Keep source data and supporting documentation in `sda/data/`. Copy attachments and save pasted content there before using it. Choose a format that fits pasted material, such as CSV for tables, JSON for nested records, or Markdown for a prose data dictionary. The main agent tells the user where each file was saved, explains the format chosen for pasted content, and asks for a usable copy if a file is inaccessible.

The main agent gathers the reporter’s answers in [Sources](sources.md#collect-and-review-sources) before delegating intake.

Check for supporting documentation, such as a data dictionary, codebook, or methodology PDF. Open source links the user provides and follow relevant links for context. As a sub-agent, report missing materials, new sources, and follow-up questions to the main agent.

The main agent asks the user for missing material, explains what it finds and why it could help, and asks permission before downloading copies to `sda/data/`. When the user shares more material or the review finds a new source, the main agent returns to [Sources](sources.md) to route each new input through its intake guide.

## Explore each dataset

Inspect the available datasets and documentation. Read [SDA profiling tips](sda-tips.md#profile-a-dataset) for guidance on using the library. Load tabular files ([loadData()](../docs/simple-data-analysis/docs/classes/SimpleTable/loadData.md)) or geospatial files ([loadGeoData()](../docs/simple-data-analysis/docs/classes/SimpleTable/loadGeoData.md)) and preview a few rows ([log()](../docs/simple-data-analysis/docs/classes/SimpleTable/log.md)).

When citing individual records, preserve their unique source keys or original record numbers before filtering or sorting. Count records from 1, excluding the header.

Record these details in the initial profile of each dataset.

- The number of rows and columns, what each row represents, and the time, place, or population covered where known.
- Each column’s name, type, meaning, and units where applicable. Use the source documentation for definitions and flag any that are unclear.
- Numeric and date ranges, representative values for categorical columns, and missing-value counts for each column. Note documented codes for missing or suppressed values.

Flag any files or fields you couldn’t inspect. If you’re a sub-agent, return the profile and open questions to the main agent.

## Save source notes

As the main agent, check the source index at `sources/README.md` for the dataset. Reuse its source ID if it already has an entry. Otherwise, assign an ID unique across the index. Give the dataset a short description and review status in the index, with links to the saved file and `sources/<source-id>/summary.md`.

Save the initial profile in the summary. Include who collected or supplied the dataset, how the reporter obtained it, local paths, source links, and supporting documentation.

Data intake is complete when the inputs are saved, the profile and any gaps are recorded in the source notes, and the index links to them. Return to [Sources](sources.md) for the stage completion check.

<!-- setup-data-project:guide-data-intake:end / End of generated section. -->
