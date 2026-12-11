# Sources

<!-- setup-data-project:guide-sources:start / Safe to remove if you don't want this generated section. -->

**Goal:** Prepare the sources, agree with the reporter on what each one contains and covers, and document what it can support.

## Collect and review sources

Start with material shared by the reporter.

The main agent asks the reporter about each source before delegating intake. Skip questions the reporter has already answered.

- How did you get this copy?
- Who created, collected, or published it?
- Can you share a link to the original source?
- Is there anything else I should know about how it was created or what it covers?

Use one intake guide per file.

- [Data intake](data-intake.md) for datasets.
- [Evidence intake](evidence-intake.md) for all other files.

Save datasets in `sda/data/` before delegating. Copy attachments there and choose formats that fit pasted material, such as CSV for a table or JSON for nested records. Tell the reporter where the files were saved and explain any format choices. Reuse the dataset’s source ID if it already has an entry in `sources/README.md`. Otherwise, reserve a unique ID in the index before delegating.

Open source links the reporter shares and look for supporting documentation such as a data dictionary, codebook, or methodology PDF. Ask for missing material or a usable copy when needed. Explain why any newly found material could help and ask the reporter’s permission before downloading it. Route new material the reporter shares or a sub-agent finds through Sources.

When sub-agents are available, assign one per file and give each the relevant guide, saved file path, source ID, and the reporter’s answers. Include any supporting documentation. Sub-agents return findings and follow-up questions to the main agent.

## Record source context

The main agent checks the dataset summaries, shares the overviews with the reporter, and asks them to confirm or correct what each dataset contains and covers. Update the source notes with their answers. Record each dataset’s ID, short description, review status, and links to the saved file and summary in the source index.

Track all available sources in the source index at `sources/README.md` and its linked notes. Add a source to `methodology/methodology.md` only when it’s selected to answer a question.

The Sources stage is complete when the available inputs have been reviewed, the reporter has confirmed the dataset overviews or agreed to proceed with gaps, and the index and source notes are up to date. Continue to [Questions](questions.md).

<!-- setup-data-project:guide-sources:end / End of generated section. -->
