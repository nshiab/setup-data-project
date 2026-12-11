import { join } from "node:path";
import { AGENT_GUIDE_DIRECTORY } from "./ensureAgentGuides.ts";
import { ensureManagedSection } from "./ensureManagedSection.ts";

export const QUESTIONS_GUIDE_PATH = `${AGENT_GUIDE_DIRECTORY}/questions.md`;
export const ANALYSIS_GUIDE_PATH = `${AGENT_GUIDE_DIRECTORY}/analysis.md`;

export function ensureInvestigativeWorkflow(directory: string) {
  ensureManagedSection({
    path: join(directory, QUESTIONS_GUIDE_PATH),
    name: "guide-questions",
    content: `**Goal:** Agree on focused questions and how to answer them with the available sources.

## Agree on the questions

Build on what the reporter wants to find out. Use the index at \`sources/README.md\` and its linked notes to see what material is available. Agree on the people, places, periods, or events each question covers. Break a broad question into parts when each part needs a different check. Plan each question separately and use both approaches below when the answer needs both interpretation and measurement.

For a focused question or standalone file task, a short plan is enough. Use the reporter’s request as the agreed scope when it’s clear. Record the question or requested result, the relevant sources, and how you’ll verify it in \`methodology/methodology.md\` before starting Analysis.

## Qualitative questions

Identify the sources or passages to review and what would support or weaken each claim. Decide which claims need independent corroboration. If accounts disagree, plan how to compare them against the originals and explain any disagreement the sources leave unresolved.

## Quantitative questions

Define what to count or measure, the unit, the population or records in scope, and the time period. Specify the denominator for comparisons that use rates or shares. Check that the available fields and coverage support the measure. Agree on how to handle missing values, repeated records, and exclusions that could affect the result.

## Record the plan

If a gap limits the answer, explain what the available sources can support and agree with the reporter on whether to narrow the question or seek more material. Start a focused web search when the reporter requests or agrees to it. Return to [Sources](sources.md) to bring in new material.

In \`methodology/methodology.md\`, give each question its own numbered heading, such as \`Question 1\`. Keep its wording consistent across outputs. Under **Method**, record the relevant sources and fields, the approach, and how you will verify the answer. Use **Indicators** for agreed measures and **Limitations** for gaps, uncertainties, and their effects on the answer.

In the methodology’s **Sources** section, list only the sources selected for an agreed question. Link to their source notes for provenance, coverage, and other details.

This stage is complete when the reporter has agreed to each question and its approach, and the plan, selected sources, and limitations are recorded in \`methodology/methodology.md\`. Continue to [Analysis](analysis.md).`,
    createContent: (section) => `# Questions\n\n${section}`,
  });

  ensureManagedSection({
    path: join(directory, ANALYSIS_GUIDE_PATH),
    name: "guide-analysis",
    content: `**Goal:** Find and verify answers using the sources and checks agreed with the reporter.

## Find answers

Use the agreed plan in \`methodology/methodology.md\` to choose the approach and checks.

- **Evidence search.** Open [Working with evidence](investigative.md) to search reviewed sources, check whether mentions refer to the same entity, or verify and cite a claim against its original.
- **Calculations.** Open [Data processing](data-processing.md) to clean, join, or calculate from files in \`sda/data/\`, tables in \`evidence.duckdb\`, or both. Use reproducible code for calculations.

Use both approaches when the question requires them. For example, check categories derived from passages against the originals before counting how often each appears. For a focused lookup in reviewed evidence, verify the relevant passage and answer directly in chat with its citation.

## Verify the answers

Check consequential claims against the originals. For calculations, check the results against the agreed definitions and verification steps. Show conflicting evidence with its citations and explain what remains unresolved. If a limitation supports only a partial answer, state what the sources establish and what is still uncertain.

Return to [Sources](sources.md) to review new or revised material. Return to [Questions](questions.md) when a finding or gap changes the question, measure, or method. Update affected findings after the sources or plan change.

## Record the findings

In \`methodology/methodology.md\`, record each answer under its question’s **Findings**. Include supporting citations, verification results, and limitations that affect the answer. For a focused lookup or standalone file task, add a short note with the result, how you checked it, and any relevant citation.

Update **Sources** and the relevant **Method** if the inputs used to answer a question differ from the plan. For a focused question, add the sources used in the answer and link to their notes.

This stage is complete when each question has a verified answer or a recorded reason it remains open, and the findings, citations, and limitations are in \`methodology/methodology.md\`. For a planned deliverable, continue to [Presentation](presentation.md).`,
    createContent: (section) => `# Analysis\n\n${section}`,
  });
}
