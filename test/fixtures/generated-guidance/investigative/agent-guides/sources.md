# Sources

<!-- setup-data-project:guide-sources:start / Safe to remove if you don't want this generated section. -->

**Goal:** Prepare the sources, agree with the user on what each one contains and covers, and document what it can support.

## Collect and review sources

Start with material shared by the user.

Open source links the user shares and look for supporting documentation such as a data dictionary, codebook, or methodology PDF. Ask for missing material or a usable copy when needed. If you or a sub-agent find material that could help, explain why to the user and ask for permission to add it to the project. Follow the same process described in this guide for any new material the user approves.

Check each file against the source index at `sources/README.md` using its path relative to `sda/data/`, such as `permits/2024.csv`. A source ID is a stable, unique label such as `S001` that identifies the source in its notes and citations. If you find a match, confirm with the user that it’s the same copy and reuse its ID. If the same file moves, keep its ID and update its path wherever it’s recorded.

If the intended save path already contains a different file, tell the user and ask whether to give the new file a different name, replace the existing file, or skip the import. Wait for the user’s choice before changing either file. If the user chooses to replace registered evidence, follow [Source replacement](evidence-intake.md#source-replacement).

For each new file you import, reserve a unique ID in the index and create `sources/<source-id>/` for its `summary.md`. Save the file directly in `sda/data/`, preserving its bytes. If you rename it, record its original filename in the source notes. For pasted data, choose a format that fits, such as CSV for a table or JSON for nested records. Tell the user where the files were saved and explain any format choices.

When sub-agents are available, assign one sub-agent per file with the relevant intake guide as context.

- [Data intake](data-intake.md) for datasets.
- [Evidence intake](evidence-intake.md) for all other files.

Give each sub-agent the saved file path, source ID, and any context the user has already shared. Include any supporting documentation. Have the sub-agent open and process the file and return findings and follow-up questions.

## Record source context

After reviewing the intake findings, confirm the context found in each file with the user and ask for any missing answers. Share the dataset overviews and ask the user to confirm or correct what each dataset contains and covers. Record the answers and any gaps in `sources/<source-id>/summary.md`. Identify context supplied by the user.

Update each entry in `sources/README.md` with its source ID, file path relative to `sda/data/`, short description, review status, and links to the saved file and summary. Add a source to `methodology/methodology.md` only when it’s selected to answer a question.

The Sources stage is complete when the available inputs have been reviewed, the user has confirmed the dataset overviews or agreed to proceed with gaps, and the index and source notes are up to date. Continue to [Questions](questions.md).

<!-- setup-data-project:guide-sources:end / End of generated section. -->
