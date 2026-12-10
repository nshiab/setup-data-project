import { join } from "node:path";
import { AGENT_GUIDE_DIRECTORY, ensureAgentGuides } from "./ensureAgentGuides.ts";
import type { PackageDocs } from "./fetchPackageDocs.ts";
import { ensureInvestigativeGuide, INVESTIGATIVE_GUIDE_PATH } from "./ensureInvestigativeGuide.ts";
import { ensureManagedSection } from "./ensureManagedSection.ts";
import { getInstalledPackageConfigs } from "./packageRegistry.ts";
import type { Runtime } from "./getRuntime.ts";
import { sdaDocumentation } from "./sdaDocumentation.ts";
export function ensureAgents(
  docsMapping: Record<string, PackageDocs>,
  runtime: Runtime,
  installedPackages: string[] = Object.keys(docsMapping),
  { directory = ".", investigative = false }: { directory?: string; investigative?: boolean } = {},
) {
  const run = runtime === "bun" ? "bun run" : "npm run";
  const analysisPackage = [
    "@nshiab/simple-data-analysis",
    "@nshiab/simple-data-analysis-core",
  ].find((pkg) => installedPackages.includes(pkg));
  const hasPlot = installedPackages.includes("@observablehq/plot");
  const prepareGuides = () => ensureAgentGuides(runtime, analysisPackage, hasPlot, directory);
  if (investigative) {
    prepareGuides();
    ensureInvestigativeGuide(directory);
  }

  ensureManagedSection({
    path: join(directory, "AGENTS.md"),
    name: "agents",
    prepare: investigative ? undefined : prepareGuides,
    createContent: (section) => `# Project instructions\n\n${section}`,
    content: investigative
      ? investigativeInstructions(run)
      : standardInstructions(run, installedPackages, analysisPackage),
  });
}

function investigativeInstructions(run: string) {
  return `## General rules

Read README.md and package.json for project instructions and installed libraries. Before making changes or running project commands, run \`${run} sda:status\` and follow its instructions. Consult the installed libraries' documentation before writing code and prefer their existing methods. Ask before adding a dependency.

Keep replies brief and ask the reporter in chat when a decision or unresolved uncertainty affects the work. Preserve the original wording of quotes and labels. In the methodology, record which AI models contributed to each stage.

Use the existing Git repository for local checkpoints. Summarize meaningful milestones and commit the related changes after the reporter accepts them. Preserve unrelated staged changes.

## Workflow

Read the [Investigative guide](${INVESTIGATIVE_GUIDE_PATH}) for originals shared in chat or dropped into \`originals/\`, evidence search and citations, or corrections and source replacement. Apply its intake workflow before using new originals in the analysis.

- [Methodology](${AGENT_GUIDE_DIRECTORY}/methodology.md) for planning questions and methods.
- [Data processing](${AGENT_GUIDE_DIRECTORY}/data-processing.md) for tabular analysis and reproducible calculations.
- [Presentation](${AGENT_GUIDE_DIRECTORY}/presentation.md) for verified outputs.`;
}

function standardInstructions(
  run: string,
  installedPackages: string[],
  analysisPackage: string | undefined,
) {
  const links = getInstalledPackageConfigs(installedPackages).map((pkg) => {
    const name =
      pkg.value === "@observablehq/plot" ? "observable-plot" : pkg.value.slice("@nshiab/".length);
    return `- \`${pkg.value}\` — \`docs/${name}/llms.txt\``;
  });
  const sdaDocs = analysisPackage && sdaDocumentation(analysisPackage);
  const analysisReference = sdaDocs
    ? `**Simple Data Analysis tips**

Look up methods by what they do. For example, ${sdaDocs.method("getRowCount")} returns the number of rows (\`await table.getRowCount()\`). Check each method’s signature, options, and return type on its Markdown page in \`SimpleDB/\` or \`SimpleTable/\` under \`${sdaDocs.directory}\`.

- **Preview rows in the terminal.** ${sdaDocs.method("log")} shows the first 10 rows by default (\`await table.log()\`). Pass a number to show fewer or more, as in \`await table.log(3)\`.
- **Retrieve rows in JavaScript.** Set a limit for small reads with ${sdaDocs.method("getData")}, as in \`await table.getData({ limit: 3 })\`. An unbounded read can load the entire table into memory.
- **Run a chain.** Transformation methods such as ${sdaDocs.method("filter")} queue work synchronously. Await an asynchronous method such as \`log()\` at the end to run the queued work. For example, \`await table.filter(condition).log(3)\` filters the table and displays up to three of the remaining rows.
- **Use custom SQL as a last resort.** To get rows back from ${sdaDocs.method("customQuery", "SimpleDB")}, use \`await sdb.customQuery(sql, { returnData: true })\`. Explain the gap in the library’s methods to the user and offer to open a GitHub issue in the library’s repository.

`
    : "";
  return `## General rules

Keep chat replies and progress updates concise and easy to scan. Use short, direct sentences and paragraphs. Prefer short bullets for distinct points and compact tables for comparisons.

Read README.md for project guidance and package.json for the installed libraries and scripts. Before making changes or running project commands, run \`${run} sda:status\` and follow its instructions. Update README.md only when the user explicitly asks or when adding the link to the methodology document.

Before writing or changing code, search the documentation of relevant installed libraries. Prefer their classes, functions, and methods when they fit the task. Ask the user before adding a dependency. If you find a missing feature or a bug, tell the user and offer to open a GitHub issue in the library's repository.

${links.length ? `Local library documentation:\n\n${links.join("\n")}\n\n` : ""}${analysisReference}When a methodology document exists, keep an “AI models used” list near the top. List each model once under each stage it contributed to, with a separate category for other work when needed. If one model did all the work, show its name and categories on one line.

Use plain, accessible language in documents, terminal output, tables, charts, and websites. Keep quotes and labels from the data in their original language, offer to translate them when helpful, and translate only at the user’s request, recording each original and its translation side by side in a glossary.

Keep source data in \`sda/data/\`. Before using data or supporting documentation shared in chat, copy attachments into that folder and save pasted content there. For pasted content, choose a format that fits the material, such as CSV for tables, JSON for nested records, or Markdown for a prose data dictionary. Tell the user where you saved each file and explain your choice of format for pasted content.

### Ask in chat

When uncertainty could affect the work, check the available evidence. If uncertainty remains, say what you’re unsure about and ask the user how to proceed.

When you need the user’s input, ask one focused question at a time in a normal assistant reply and wait for the answer before asking another. During source intake in Methodology, group the related questions in one reply.

When a question relates to a workflow stage, start it with the bold stage label on the same line. Use **Methodology:**, **Data processing:**, or **Presentation:**. For the source intake checklist, put the \`Methodology:\` label on the introductory line, then list the source questions as plain bullets. Put any suggested answers directly below the question in the same reply, one per line with no blank lines between options. Label them \`A\`, \`B\`, \`C\`, \`D\`, and so on. Add \`[Recommended]\` after the recommended option’s letter. Separate each label from its answer with a space, a hyphen, and a space.

> **Data processing:** How should we count rows with no region in the regional totals?
>
> A [Recommended] - Count them in an “Unknown” group.\\
> B - Exclude them from the regional totals and report how many were excluded.

Accept a single option letter or an answer in the user's own words. Questionnaire tools, structured input tools, and pop-up forms are off limits for asking project questions. Keep the exchange in regular chat so the user can type or dictate their reply.

## Git checkpoints

If Git is available, check whether the project is already in a Git repository. Reuse the existing repository if there is one. Otherwise, run \`git init\` in the project root and tell the user. Say that you’ll save agreed milestones with local commits.

When Git is available and you complete setup, a workflow stage, or another meaningful milestone with changes, summarize what changed. Commit once the user approves the result or moves on without raising concerns. Before committing, review the diff and any already staged changes. Commit only changes for the agreed milestone. Leave unrelated staged changes in place.

## Workflow

When starting a new investigation, acknowledge the user’s goal and briefly outline the three stages. Follow them in order and read the corresponding guide when you start or revisit a stage.

1. [Methodology](${AGENT_GUIDE_DIRECTORY}/methodology.md). Gather source context, agree on research questions, and plan how to answer them.
2. [Data processing](${AGENT_GUIDE_DIRECTORY}/data-processing.md). Prepare data, run the analysis, and verify the findings.
3. [Presentation](${AGENT_GUIDE_DIRECTORY}/presentation.md). Agree on the output format, build it, and verify it against the findings.

For standalone requests such as cleaning, formatting, or converting a file, start with Data processing and deliver the requested output. Revisit the relevant guide when new evidence or the user’s needs change the plan, and update affected findings and outputs.`;
}
