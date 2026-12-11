import { join } from "node:path";
import {
  AGENT_GUIDE_DIRECTORY,
  DATA_INTAKE_GUIDE_PATH,
  ensureAgentGuides,
} from "./ensureAgentGuides.ts";
import { ensureInvestigativeGuides, SOURCES_GUIDE_PATH } from "./ensureInvestigativeGuide.ts";
import {
  ANALYSIS_GUIDE_PATH,
  ensureInvestigativeWorkflow,
  QUESTIONS_GUIDE_PATH,
} from "./ensureInvestigativeWorkflow.ts";
import { ensureManagedSection } from "./ensureManagedSection.ts";
import type { Runtime } from "./getRuntime.ts";
export function ensureAgents(
  runtime: Runtime,
  installedPackages: string[] = [],
  { directory = ".", investigative = false }: { directory?: string; investigative?: boolean } = {},
) {
  const run = runtime === "bun" ? "bun run" : "npm run";
  const prepareGuides = () =>
    ensureAgentGuides(runtime, installedPackages, { directory, investigative });
  if (investigative) {
    prepareGuides();
    ensureInvestigativeGuides(directory);
    ensureInvestigativeWorkflow(directory);
  }

  ensureManagedSection({
    path: join(directory, "AGENTS.md"),
    name: "agents",
    prepare: investigative ? undefined : prepareGuides,
    createContent: (section) => `# Project instructions\n\n${section}`,
    content: projectInstructions(run, investigative),
  });
}

function projectInstructions(run: string, investigative: boolean) {
  const stagesBeforePresentation = investigative
    ? [
        `[Sources](${SOURCES_GUIDE_PATH}). Collect datasets and other original materials, review them, and record their context and coverage.`,
        `[Questions](${QUESTIONS_GUIDE_PATH}). Agree on what to find out and how to answer each qualitative or quantitative question.`,
        `[Analysis](${ANALYSIS_GUIDE_PATH}). Search reviewed evidence or run calculations, then verify the answers.`,
      ]
    : [
        `[Data intake](${DATA_INTAKE_GUIDE_PATH}). Save source data and documentation in \`sda/data/\` and confirm what each dataset represents.`,
        `[Methodology](${AGENT_GUIDE_DIRECTORY}/methodology.md). Agree on research questions and plan how to answer them with the available sources.`,
        `[Data processing](${AGENT_GUIDE_DIRECTORY}/data-processing.md). Prepare data, run the analysis, and verify the findings.`,
      ];
  const stages = [
    ...stagesBeforePresentation,
    `[Presentation](${AGENT_GUIDE_DIRECTORY}/presentation.md). Agree on the output format, build it, and verify it against the findings.`,
  ];
  const stageLabels = investigative
    ? "**Sources:**, **Questions:**, **Analysis:**"
    : "**Data intake:**, **Methodology:**, **Data processing:**";
  const analysisStage = investigative ? "Analysis" : "Data processing";
  const standaloneGuidance = investigative
    ? "For a focused question or standalone file task, use Sources for any new inputs. Use Questions to record a brief plan in `methodology/methodology.md` before starting Analysis."
    : "For standalone requests such as cleaning, formatting, or converting a file, use Data intake for any new inputs, then go directly to Data processing and deliver the requested output.";
  return `## General rules

Keep chat replies and progress updates concise and easy to scan. Use short, direct sentences and paragraphs. Prefer short bullets for distinct points and compact tables for comparisons.

Read README.md for project guidance and package.json for the installed libraries and scripts. Before making changes or running project commands, run \`${run} sda:status\` and follow its instructions. Update README.md only when the user explicitly asks or when adding the link to the methodology document.

When sub-agents are available, use them to execute independent tasks in parallel. Give each sub-agent one focused assignment, the relevant guide and context, and a clear deliverable. Ask for concise results with supporting evidence and any unresolved questions. As the main agent, coordinate the work, check the returned results against the assignment and evidence, and integrate them before reporting to the user.

Ask the user before adding a dependency.

Create \`methodology/methodology.md\` if it’s missing. Use it to track the project’s sources, decisions, and results as described in the workflow guides below. Tell the user if you create it, and link to it from README.md outside the setup-managed section if the link is missing.

Keep an “AI models used” list near the top of the methodology document. List each model once under each stage it contributed to, with a separate category for other work when needed. If one model did all the work, show its name and categories on one line.

Use plain, accessible language in documents, terminal output, tables, charts, and websites. Keep quotes and labels from the data in their original language, offer to translate them when helpful, and translate only at the user’s request.

### Ask in chat

When uncertainty could affect the work, check the available evidence. If uncertainty remains, say what you’re unsure about and ask the user how to proceed.

When you need the user’s input, ask one focused question at a time in a normal assistant reply and wait for the answer before asking another.

Start each question or checklist about a workflow stage with the matching bold label on the same line as the opening text. Use ${stageLabels}, or **Presentation:**. Put any suggested answers directly below the question in the same reply, one per line with no blank lines between options. Label them \`A\`, \`B\`, \`C\`, \`D\`, and so on. Add \`[Recommended]\` after the recommended option’s letter. Separate each label from its answer with a space, a hyphen, and a space.

> **${analysisStage}:** How should we count rows with no region in the regional totals?
>
> A [Recommended] - Count them in an “Unknown” group.\\
> B - Exclude them from the regional totals and report how many were excluded.

Accept a single option letter or an answer in the user's own words. Questionnaire tools, structured input tools, and pop-up forms are off limits for asking project questions. Keep the exchange in regular chat so the user can type or dictate their reply.

## Git checkpoints

If Git is available, check whether the project is already in a Git repository. Reuse the existing repository if there is one. Otherwise, run \`git init\` in the project root and tell the user. Say that you’ll save agreed milestones with local commits.

When Git is available and you complete setup, a workflow stage, or another meaningful milestone with changes, summarize what changed. Commit once the user approves the result or moves on without raising concerns. Before committing, check \`git status\` and review the diff and any already staged changes. Commit only changes for the agreed milestone. Leave unrelated changes in place and tell the user which are staged, unstaged, or untracked.

## Workflow

When starting a new investigation, acknowledge the user’s goal and briefly outline the four stages. Follow them in order and read the corresponding guide when you start or revisit a stage.

${stages.map((stage, index) => `${index + 1}. ${stage}`).join("\n")}

${standaloneGuidance} Revisit the relevant guide when new evidence or the user’s needs change the plan, and update affected findings and outputs.`;
}
