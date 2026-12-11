# Sources

<!-- setup-data-project:guide-sources:start / Safe to remove if you don't want this generated section. -->

**Goal:** Prepare the sources, agree with the user on what each one contains and covers, and document what it can support.

## Collect and review sources

Start with material shared by the user. In older projects, also check `originals/` for material awaiting intake.

Open source links the user shares and look for supporting documentation such as a data dictionary, codebook, or methodology PDF. Ask for missing material or a usable copy when needed. If you or a sub-agent find material that could help, explain why to the user and ask for permission to add it to the project. Follow the same process described in this guide for any new material the user approves.

Check each file against the source index at `sources/README.md`. If you find a match, confirm with the user that it’s the same copy and reuse its source ID. For a new file, reserve a unique ID in the index and create `sources/<source-id>/` for its notes.

Save new files in `sda/data/<source-id>/`, preserving their bytes and filenames. Keep files already in the project at their current paths. For pasted data, choose a format that fits, such as CSV for a table or JSON for nested records. Tell the user where the files were saved and explain any format choices.

Check the source notes, available documentation, and the user’s earlier messages for answers to these questions. Ask the user to fill any gaps.

- How did you get this copy?
- Who created, collected, or published it?
- Can you share a link to the original source?
- Is there anything else I should know about how it was created or what it covers?

Record the answers and any gaps in `sources/<source-id>/summary.md`. Identify context supplied by the user.

Use one intake guide per file and, when sub-agents are available, assign one sub-agent to follow it.

- [Data intake](data-intake.md) for datasets.
- [Evidence intake](evidence-intake.md) for all other files.

Give each sub-agent the selected guide, saved file path, source ID, and the user’s answers. Include any supporting documentation. Have the sub-agent open and process the file and return findings and follow-up questions.

## Record source context

The main agent checks the dataset summaries, shares the overviews with the user, and asks them to confirm or correct what each dataset contains and covers. Update the source notes with their answers.

Update each entry in `sources/README.md` with its source ID, short description, review status, and links to the saved file and summary. Add a source to `methodology/methodology.md` only when it’s selected to answer a question.

The Sources stage is complete when the available inputs have been reviewed, the user has confirmed the dataset overviews or agreed to proceed with gaps, and the index and source notes are up to date. Continue to [Questions](questions.md).

<!-- setup-data-project:guide-sources:end / End of generated section. -->
