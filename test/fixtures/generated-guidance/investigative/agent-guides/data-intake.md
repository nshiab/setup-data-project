# Data intake guide

<!-- setup-data-project:guide-data-intake:start / Safe to remove if you don't want this generated section. -->

**Goal:** Save the inputs and confirm with the user what each dataset contains, where it came from, and what it covers.

## Collect inputs

Keep source data and supporting documentation in `sda/data/`. Copy attachments and save pasted content there before using it. Choose a format that fits pasted material, such as CSV for tables, JSON for nested records, or Markdown for a prose data dictionary. Tell the user where you saved each file and explain the format you chose for pasted content. If a file is inaccessible, ask the user to add it to the workspace.

Ask the user the following questions about each dataset. Skip any they’ve already answered.

- How did you get this copy of the data?
- Who collected or published it?
- Can you share a link to the source?
- Is there anything else I should know about how the data was collected or what it covers?

Ask for any missing datasets the user mentioned or supporting documentation they have, such as a data dictionary, codebook, or methodology PDF. Tell them they can paste the material, share links, or attach files in chat. Try to open any source link the user provides and follow relevant links on that page to gather context about the data.

When the user shares more material or you find another relevant source, send the material or links to the main agent if you’re a sub-agent. The main agent explains what it found and why it could help, and asks the user’s permission before downloading copies to `sda/data/`. The main agent returns to [Sources](sources.md) to route each new input through its intake guide.

## Confirm what the data contains

The main agent follows the [review assignment in Sources](sources.md#collect-and-review-sources) for dataset inspection.

Inspect the available datasets and documentation. Read [SDA tips](sda-tips.md) for guidance on using the library. Load tabular files ([loadData()](../docs/simple-data-analysis/docs/classes/SimpleTable/loadData.md)) or geospatial files ([loadGeoData()](../docs/simple-data-analysis/docs/classes/SimpleTable/loadGeoData.md)) and preview a few rows ([log()](../docs/simple-data-analysis/docs/classes/SimpleTable/log.md)).

When citing individual records, preserve their unique source keys or original record numbers before filtering or sorting. Count records from 1, excluding the header.

Give the user a brief, plain-language overview of each dataset. Describe what a row or record represents, what information it contains, and its coverage where known. Flag uncertain details and any datasets you couldn’t inspect. Ask the user to confirm or correct the overview.

## Save source notes

As the main agent, check the source index at `sources/README.md` for the dataset. Reuse its source ID if it already has an entry. Otherwise, assign an ID unique across the index. Give the dataset a short description and review status in the index, with links to the saved file and `sources/<source-id>/summary.md`.

In the summary, record who collected or supplied the dataset, how the reporter obtained it, what a record represents, and what the data covers. Include local paths, source links, supporting documentation, and any gaps or limits. Update the notes as the reporter provides or confirms source details.

Data intake is complete when the inputs are saved, the reporter has confirmed what each dataset represents or agreed to proceed with gaps, and the index and source notes are up to date. Return to [Sources](sources.md) for the stage completion check.

<!-- setup-data-project:guide-data-intake:end / End of generated section. -->
