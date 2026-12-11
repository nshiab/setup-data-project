import { join } from "node:path";
import { AGENT_GUIDE_DIRECTORY, ensureAgentGuides } from "./ensureAgentGuides.ts";
import {
  EVIDENCE_INTAKE_GUIDE_PATH,
  ensureInvestigativeGuides,
  INVESTIGATIVE_GUIDE_PATH,
} from "./ensureInvestigativeGuide.ts";
import { ensureManagedSection } from "./ensureManagedSection.ts";
import { getInstalledPackageConfigs } from "./packageRegistry.ts";
import type { Runtime } from "./getRuntime.ts";
export function ensureAgents(
  runtime: Runtime,
  installedPackages: string[] = [],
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
    ensureInvestigativeGuides(directory);
  }

  ensureManagedSection({
    path: join(directory, "AGENTS.md"),
    name: "agents",
    prepare: investigative ? undefined : prepareGuides,
    createContent: (section) => `# Project instructions\n\n${section}`,
    content: projectInstructions(run, installedPackages, investigative),
  });
}

function projectInstructions(run: string, installedPackages: string[], investigative: boolean) {
  const links = getInstalledPackageConfigs(installedPackages).map((pkg) => {
    const name =
      pkg.value === "@observablehq/plot" ? "observable-plot" : pkg.value.slice("@nshiab/".length);
    return `- \`${pkg.value}\` — \`docs/${name}/llms.txt\``;
  });
  const sourceGuidance = investigative
    ? `Read the [Investigative guide](${INVESTIGATIVE_GUIDE_PATH}) to search reviewed evidence and answer questions with citations.`
    : `Keep source data in \`sda/data/\`. Before using data or supporting documentation shared in chat, copy attachments into that folder and save pasted content there. For pasted content, choose a format that fits the material, such as CSV for tables, JSON for nested records, or Markdown for a prose data dictionary. Tell the user where you saved each file and explain your choice of format for pasted content.`;
  const stages = [
    ...(investigative
      ? [
          `[Evidence intake](${EVIDENCE_INTAKE_GUIDE_PATH}). Register and review original files shared in chat or added to \`sda/data/\`. Save the reviewed evidence in the database and update the source index.`,
        ]
      : []),
    `[Methodology](${AGENT_GUIDE_DIRECTORY}/methodology.md). Gather source context, agree on research questions, and plan how to answer them.`,
    `[Data processing](${AGENT_GUIDE_DIRECTORY}/data-processing.md). Prepare data, run the analysis, and verify the findings.`,
    `[Presentation](${AGENT_GUIDE_DIRECTORY}/presentation.md). Agree on the output format, build it, and verify it against the findings.`,
  ];
  return `## General rules

Keep chat replies and progress updates concise and easy to scan. Use short, direct sentences and paragraphs. Prefer short bullets for distinct points and compact tables for comparisons.

Read README.md for project guidance and package.json for the installed libraries and scripts. Before making changes or running project commands, run \`${run} sda:status\` and follow its instructions. Update README.md only when the user explicitly asks or when adding the link to the methodology document.

When sub-agents are available, use them to execute independent tasks in parallel. Give each sub-agent one focused assignment, the relevant guide and context, and a clear deliverable. Ask for concise results with supporting evidence and any unresolved questions. As the main agent, coordinate the work, check the returned results against the assignment and evidence, and integrate them before reporting to the user.

Before writing or changing code, search the documentation of relevant installed libraries. Prefer their classes, functions, and methods when they fit the task. Ask the user before adding a dependency. If you find a missing feature or a bug, tell the user and offer to open a GitHub issue in the library's repository.

${links.length ? `Local library documentation:\n\n${links.join("\n")}\n\n` : ""}When a methodology document exists, keep an “AI models used” list near the top. List each model once under each stage it contributed to, with a separate category for other work when needed. If one model did all the work, show its name and categories on one line.

Use plain, accessible language in documents, terminal output, tables, charts, and websites. Keep quotes and labels from the data in their original language, offer to translate them when helpful, and translate only at the user’s request.

### Ask in chat

When uncertainty could affect the work, check the available evidence. If uncertainty remains, say what you’re unsure about and ask the user how to proceed.

When you need the user’s input, ask one focused question at a time in a normal assistant reply and wait for the answer before asking another.

Start each question or checklist about a workflow stage with the matching bold label on the same line as the opening text. Use ${investigative ? "**Evidence intake:**, " : ""}**Methodology:**, **Data processing:**, or **Presentation:**. Put any suggested answers directly below the question in the same reply, one per line with no blank lines between options. Label them \`A\`, \`B\`, \`C\`, \`D\`, and so on. Add \`[Recommended]\` after the recommended option’s letter. Separate each label from its answer with a space, a hyphen, and a space.

> **Data processing:** How should we count rows with no region in the regional totals?
>
> A [Recommended] - Count them in an “Unknown” group.\\
> B - Exclude them from the regional totals and report how many were excluded.

Accept a single option letter or an answer in the user's own words. Questionnaire tools, structured input tools, and pop-up forms are off limits for asking project questions. Keep the exchange in regular chat so the user can type or dictate their reply.

## Git checkpoints

If Git is available, check whether the project is already in a Git repository. Reuse the existing repository if there is one. Otherwise, run \`git init\` in the project root and tell the user. Say that you’ll save agreed milestones with local commits.

When Git is available and you complete setup, a workflow stage, or another meaningful milestone with changes, summarize what changed. Commit once the user approves the result or moves on without raising concerns. Before committing, check \`git status\` and review the diff and any already staged changes. Commit only changes for the agreed milestone. Leave unrelated changes in place and tell the user which are staged, unstaged, or untracked.

## Workflow

${sourceGuidance}

When starting a new investigation, acknowledge the user’s goal and briefly outline the ${investigative ? "four" : "three"} stages. Follow them in order and read the corresponding guide when you start or revisit a stage.

${stages.map((stage, index) => `${index + 1}. ${stage}`).join("\n")}

For standalone requests such as cleaning, formatting, or converting a file, start with Data processing and deliver the requested output. Revisit the relevant guide when new evidence or the user’s needs change the plan, and update affected findings and outputs.`;
}
