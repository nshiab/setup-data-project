import { join } from "node:path";
import { AGENT_GUIDE_DIRECTORY, SDA_TIPS_FILENAME } from "./ensureAgentGuides.ts";
import { ensureManagedSection, readManagedSection } from "./ensureManagedSection.ts";

const EVIDENCE_INTAKE_GUIDE_FILENAME = "evidence-intake.md";
const INVESTIGATIVE_GUIDE_FILENAME = "investigative.md";
const SOURCES_GUIDE_FILENAME = "sources.md";
export const EVIDENCE_INTAKE_GUIDE_PATH = `${AGENT_GUIDE_DIRECTORY}/${EVIDENCE_INTAKE_GUIDE_FILENAME}`;
export const INVESTIGATIVE_GUIDE_PATH = `${AGENT_GUIDE_DIRECTORY}/${INVESTIGATIVE_GUIDE_FILENAME}`;
export const SOURCES_GUIDE_PATH = `${AGENT_GUIDE_DIRECTORY}/${SOURCES_GUIDE_FILENAME}`;

const INTAKE_SECTION = "guide-evidence-intake";
const GUIDE_SECTION = "guide-investigative";
const SOURCES_SECTION = "guide-sources";

export function hasInvestigativeGuidance(directory: string): boolean {
  if (
    readManagedSection(join(directory, SOURCES_GUIDE_PATH), SOURCES_SECTION) !== undefined ||
    readManagedSection(join(directory, INVESTIGATIVE_GUIDE_PATH), GUIDE_SECTION) !== undefined ||
    readManagedSection(join(directory, EVIDENCE_INTAKE_GUIDE_PATH), INTAKE_SECTION) !== undefined
  )
    return true;
  const instructions = readManagedSection(join(directory, "AGENTS.md"), "agents") ?? "";
  return (
    instructions.includes(`](${SOURCES_GUIDE_PATH})`) ||
    instructions.includes(`](${INVESTIGATIVE_GUIDE_PATH})`)
  );
}

export function ensureInvestigativeGuides(directory: string) {
  ensureManagedSection({
    path: join(directory, SOURCES_GUIDE_PATH),
    name: SOURCES_SECTION,
    content: `**Goal:** Prepare the sources, agree with the user on what each one contains and covers, and document what it can support.

## Collect and review sources

Start with material shared by the user.

Save datasets in \`sda/data/\`. Copy dataset attachments there and choose a format that fits pasted data, such as CSV for a table or JSON for nested records. Tell the user where the files were saved and explain any format choices.

Open source links the user shares and look for supporting documentation such as a data dictionary, codebook, or methodology PDF. Ask for missing material or a usable copy when needed. If you or a sub-agent find material that could help, explain why to the user and ask for permission to add it to the project. Follow the same process described in this guide for any new material the user approves.

Check the source index at \`sources/README.md\` and its linked notes. For a dataset, reuse its existing source ID or reserve a unique ID in the index. For other files, use [Register originals](${EVIDENCE_INTAKE_GUIDE_FILENAME}#register-originals) to identify the source ID.

Check the source material, existing notes, and the user’s earlier messages for answers to these questions. Ask the user to fill any gaps.

- How did you get this copy?
- Who created, collected, or published it?
- Can you share a link to the original source?
- Is there anything else I should know about how it was created or what it covers?

Record the answers and any gaps in \`sources/<source-id>/summary.md\` before delegating intake.

Use one intake guide per file and, when sub-agents are available, assign one sub-agent to follow it.

- [Data intake](data-intake.md) for datasets.
- [Evidence intake](${EVIDENCE_INTAKE_GUIDE_FILENAME}) for all other files.

Give each sub-agent the selected guide, saved file path, source ID, and the user’s answers. Include any supporting documentation. Sub-agents return findings and follow-up questions to the main agent.

## Record source context

The main agent checks the dataset summaries, shares the overviews with the user, and asks them to confirm or correct what each dataset contains and covers. Update the source notes with their answers. Record each dataset’s ID, short description, review status, and links to the saved file and summary in the source index.

Track all available sources in the source index at \`sources/README.md\` and its linked notes. Add a source to \`methodology/methodology.md\` only when it’s selected to answer a question.

The Sources stage is complete when the available inputs have been reviewed, the user has confirmed the dataset overviews or agreed to proceed with gaps, and the index and source notes are up to date. Continue to [Questions](questions.md).`,
    createContent: (section) => `# Sources\n\n${section}`,
  });

  ensureManagedSection({
    path: join(directory, EVIDENCE_INTAKE_GUIDE_PATH),
    name: INTAKE_SECTION,
    content: `**Goal:** Describe what each original contains and save evidence with citations back to the source.

## Register originals

Setup creates the shared source index at \`sources/README.md\`. The index lists each source’s ID and review status, with links to the original file and its source notes. Evidence intake adds entries for originals, and Data intake adds entries for datasets.

The main agent gathers source context in [Sources](${SOURCES_GUIDE_FILENAME}#collect-and-review-sources), registers originals, and handles questions and approvals with the user. If you’re a sub-agent, follow [Review and cite originals](#review-and-cite-originals) and return your findings and follow-up questions to the main agent.

1. Check the index for existing registrations of files assigned to Evidence intake. In older projects, check \`originals/\` for files awaiting Evidence intake too. Keep registered originals at their recorded paths and reuse their registration if the same source arrives again unchanged. Assign each new original a stable, unique ID and record its SHA-256 checksum. Move dropped files or copy chat attachments to \`sda/data/<source-id>/<filename>\`, preserving the bytes and filename. If the bytes of a registered original change, follow [Source replacement](#source-replacement). For manual edits to source notes, follow [Confirm corrections](#confirm-corrections).
2. Check that \`sources/<source-id>/summary.md\` contains the answers gathered in Sources, including who created or supplied the file, how the user obtained it, and any source links. Mark unknown context or provenance and label user notes as such. Add the source to the index with its ID, a short description, links to the original and its source folder, and review status.
3. The main agent follows the [review assignment in Sources](${SOURCES_GUIDE_FILENAME}#collect-and-review-sources) for each original, using the review instructions below. Tell the user which files are still under review. Wait for active reviews to finish or for the user to set the affected files aside before giving substantive answers.
4. If a review fails or part of a file is inaccessible, state which file and part failed and which capability is needed. The main agent asks the user whether to retry, supply a usable copy or transcript, or continue with the gap documented. Record the decision and the scope actually reviewed.

## Review and cite originals

Return a description, a summary, citable passages, and located mentions of people, companies, places, and dates. Label uncertain readings and gaps. Preserve the original wording of quotations. Keep source text, reviewer summaries, and observations identifiable by their kind.

- **PDF.** Read the text and inspect page images for scans, handwriting, layout, or visuals. Verify uncertain OCR against the page. Cite the one-based PDF page or page range. Add the printed page label when it helps the user find the passage.
- **Photo.** Describe the visible evidence and transcribe relevant legible text. Cite a region the user can find, such as the lower-right corner containing a date stamp.
- **Audio and video.** Transcribe speech with start and end timestamps. Identify speakers where supported and label uncertain speakers. Timestamp relevant sounds and visual observations separately from speech. Record inaudible, obscured, or inaccessible intervals. Outline each minute of the recording in the timeline, including gaps, so the user can navigate to the precise time ranges.

Split long text into passages at paragraphs, sentences, or speaker turns. Aim for a short paragraph per passage and keep enough surrounding text to preserve meaning. Retain the original page range or timestamps for every passage.

## Save the review

The main agent checks the reviews before updating the database, source notes, and index. On first intake, create \`evidence.duckdb\` in the project root using the full SDA package and \`new SimpleDB({ file: "evidence.duckdb" })\`. Reopen the same file for later work. Treat the database as the authoritative record for active evidence. Keep these tables and add investigation-specific tables when needed.

| Table | Records |
| --- | --- |
| \`sources\` | \`source_id\`, project-relative \`original_path\`, \`sha256\`, \`media_type\`, \`provenance\`, \`reporter_context\`, and \`review_status\`. |
| \`evidence\` | \`evidence_id\`, \`source_id\`, \`kind\`, \`text\`, and original \`locator\`. Kinds include source text, summary, transcript, and timestamped observation. |
| \`mentions\` | \`mention_id\`, \`evidence_id\`, precise \`locator\`, \`kind\`, \`wording\`, optional \`normalized_value\`, and \`date_role\` for dates. |
| \`identity_decisions\` | \`mention_id_a\`, \`mention_id_b\`, \`decision\`, and the user's \`note\` if supplied. |

Use \`source_id\`, \`evidence_id\`, and \`mention_id\` as the keys for their respective tables. Keep one identity decision per pair of mentions. Record what each date means, such as an event date, a document date, or a deadline. Preserve the precision supported by the original. Expose \`people\`, \`companies\`, and \`dates\` as named views of the corresponding mentions with their source IDs and original locators. Use these views to reuse reviewed evidence in timelines, charts, and analysis.

Add the source description, summary, cited evidence, and review limits to \`sources/<source-id>/summary.md\` alongside the recorded context. Add \`transcript.md\` and \`timeline.md\` there for recordings when applicable. Keep evidence IDs and locators visible beside passages so corrections can be matched to the database. Save each source’s database changes together, write its Markdown from the same review, then update the index. Check that file links work and source IDs, locators, and review status agree before marking a source ready. If a save is interrupted, reconcile the files and database by source ID before resuming. Track the index, source Markdown, methodology, and code in Git. Keep originals, the evidence database, caches, and credentials out of Git.

Before staging evidence-related changes, verify each private path with \`git check-ignore -- <path>\`, including database spill files under \`evidence.duckdb.tmp/\`. Stage the intended files by name and flag any private path that Git does not report as ignored.

## Configure embeddings

If no embedding model is configured at first intake, ask the user whether they want semantic search and record their choice in \`methodology/methodology.md\`. Continue with the other search methods while setup is pending. When enabled and configured, use \`aiEmbeddings()\` during intake. If enabled later, backfill from the saved passages. Reuse embeddings when the passage and model are unchanged, and refresh them when the text or model changes.

## Confirm corrections

When you find manual evidence edits in source Markdown, use Git diffs and the database to identify the change. Show the user the before and after at the original locator, check them against the original when possible, and ask for confirmation before accepting the edit into active evidence. Apply the confirmed change to the database and Markdown, update affected mentions and search data, and rerun or flag affected findings and outputs. Update the affected sections of \`methodology/methodology.md\`.

## Source replacement

When changed bytes arrive for a registered source, ask whether to retain both versions or replace the old original. Give the new content a fresh ID and review it using [Register originals](#register-originals). If the user keeps both, retain separate originals and citations for each. If the old bytes were overwritten, tell the user and ask for the old copy if they want to retain it.

If the user chooses replacement, remove the old file, source folder, index entry, evidence records, and derived search data from the active investigation using the old ID. Recheck identity decisions and active findings that use the old source. Remove decisions that depend on withdrawn mentions or confirm them again using active evidence. Revise or flag affected findings and rerun affected analyses and outputs. Update the affected sections of \`methodology/methodology.md\`. Preserve earlier Git milestones and chat replies. Use the active source registry to check whether a historical citation is still available before relying on it.

## Return to Sources

Evidence intake is complete when the required originals are ready (or the user has agreed to proceed with gaps) and the index and source notes reflect the reviews and their limits. Return to [Sources](${SOURCES_GUIDE_FILENAME}) for the stage completion check.`,
    createContent: (section) => `# Evidence intake guide\n\n${section}`,
  });

  ensureManagedSection({
    path: join(directory, INVESTIGATIVE_GUIDE_PATH),
    name: GUIDE_SECTION,
    content: `**Goal:** Find reviewed evidence and verify claims against the originals.

## Search and confirm identities

Read [SDA tips](${SDA_TIPS_FILENAME}) before querying the database with SDA. Work on a scratch copy or write results to a separate table when a method modifies its input. Search active evidence and return passages with their source IDs and original locators.

- **Exact lookup.** Use equality filters (\`filter()\`) for a known ID or exact field value.
- **Literal search.** Use \`searchText()\` for a known word or phrase in the saved text. On SDA versions without it, use a literal substring condition with \`filter()\`, such as \`filter("contains(lower(text), 'city council')")\`. Lowercase the search term for a case-insensitive match and double any single quotes in the SQL literal.
- **Fuzzy matching.** Use \`fuzzyJoin()\` on mentions for spelling variants and candidate identity matches.
- **Ranked keyword search.** Use \`bm25()\` with the evidence ID as the unique row key. Refresh the full-text index after changes that affect the indexed text or rows.
- **Semantic search.** When enabled and configured, use \`aiVectorSimilarity()\` for passages that use different wording, or \`hybridSearch()\` to combine vector similarity and BM25. Use the same model for passages and queries.

When an ambiguous match affects the work, show the cited mentions side by side and ask whether they refer to the same person, company, place, or other entity. Record the decision as \`confirmed\`, \`different\`, or \`to check\` with the cited mention IDs. Use confirmed decisions in joins and keep unresolved matches as candidates.

## Verify claims and citations

Use the source index to find originals and source notes. Check consequential claims against the original and cite the source ID and usable location next to each claim. Use a link to the original where the interface supports it. For new material, return to [Sources](${SOURCES_GUIDE_FILENAME}). Return to [Analysis](analysis.md) to record findings and their limitations.

## Confirm corrections

For manual edits, follow [Confirm corrections](${EVIDENCE_INTAKE_GUIDE_FILENAME}#confirm-corrections).

## Source replacement

For changed originals, follow [Source replacement](${EVIDENCE_INTAKE_GUIDE_FILENAME}#source-replacement).`,
    createContent: (section) => `# Working with evidence\n\n${section}`,
  });
}
