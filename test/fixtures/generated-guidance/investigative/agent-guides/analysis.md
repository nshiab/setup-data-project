# Analysis

<!-- setup-data-project:guide-analysis:start / Safe to remove if you don't want this generated section. -->

**Goal:** Find and verify answers using the sources and checks agreed with the reporter.

## Find answers

Use the agreed plan in `methodology/methodology.md` when there is one. For a focused question or standalone file task, use the requested outcome to choose the approach and checks.

- **Evidence search.** Open [Working with evidence](investigative.md) to search reviewed sources, check whether mentions refer to the same entity, or verify and cite a claim against its original.
- **Calculations.** Open [Data processing](data-processing.md) to clean, join, or calculate from files in `sda/data/`, tables in `evidence.duckdb`, or both. Use reproducible code for calculations.

Use both approaches when the question requires them. For example, check categories derived from passages against the originals before counting how often each appears. For a focused lookup in reviewed evidence, verify the relevant passage and answer directly in chat with its citation.

## Verify the answers

Check consequential claims against the originals. For calculations, check the results against the agreed definitions and verification steps. Show conflicting evidence with its citations and explain what remains unresolved. If a limitation supports only a partial answer, state what the sources establish and what is still uncertain.

Return to [Sources](sources.md) to review new or revised material. Return to [Questions](questions.md) when a finding or gap changes the question, measure, or method. Update affected findings after the sources or plan change.

## Record the findings

In `methodology/methodology.md`, record each answer under its question’s **Findings**. Include supporting citations, verification results, and limitations that affect the answer. For a focused lookup or standalone file task, add a short note with the result, how you checked it, and any relevant citation.

Update **Sources** and the relevant **Method** if the inputs used to answer a question differ from the plan. For a focused question, add the sources used in the answer and link to their notes.

This stage is complete when each question has a verified answer or a recorded reason it remains open, and the findings, citations, and limitations are in `methodology/methodology.md`. For a planned deliverable, continue to [Presentation](presentation.md).

<!-- setup-data-project:guide-analysis:end / End of generated section. -->
