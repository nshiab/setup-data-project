# Data intake guide

<!-- setup-data-project:guide-data-intake:start / Safe to remove if you don't want this generated section. -->

**Goal:** Describe what the assigned dataset contains and save its initial profile in the source notes.

## Explore the dataset

Read [SDA tips](sda-tips.md) to understand how the library works and how to use it to explore the dataset. Review the supporting documentation alongside the data.

Use terminal commands for quick checks. For the full profile, write a short SDA script in `.sda-cache/intake/<source-id>/`. Run it from that directory with Node.js and pass the absolute path to the saved dataset. Use an in-memory `SimpleDB` and close it after profiling. `npm run sda:clean` clears the scratch directory.

If `sources/<source-id>/summary.md` exists, read it and use any answers already recorded there. Otherwise, create it. Check the assigned file for answers to the other questions below.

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
- Numeric distributions and category counts.
- Counts of exact duplicate rows and repeated keys where each key should be unique.
- Coverage gaps and concentrations of missing values.

Flag any fields you couldn’t inspect and any limits on what the profile covers.

## Save source notes

Write the profile directly in `sources/<source-id>/summary.md` using the assigned source ID. Keep the recorded source context and add the path to the saved file and any supporting documentation you used.

If you’re a sub-agent, send the summary path to the main agent and flag any missing material, new source links, or follow-up questions. Data intake is complete when the profile and its gaps are recorded and the main agent has reviewed the summary.

<!-- setup-data-project:guide-data-intake:end / End of generated section. -->
