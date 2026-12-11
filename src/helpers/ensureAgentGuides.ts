import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { ensureManagedSection } from "./ensureManagedSection.ts";
import type { Runtime } from "./getRuntime.ts";
import { getInstalledPackageConfigs } from "./packageRegistry.ts";
import { sdaDocumentation } from "./sdaDocumentation.ts";

export const AGENT_GUIDE_DIRECTORY = "agent-guides";
const DATA_INTAKE_GUIDE = "data-intake";
export const DATA_INTAKE_GUIDE_PATH = `${AGENT_GUIDE_DIRECTORY}/${DATA_INTAKE_GUIDE}.md`;
const SDA_TIPS_GUIDE = "sda-tips";
export const SDA_TIPS_FILENAME = `${SDA_TIPS_GUIDE}.md`;

export const INVESTIGATIVE_SOURCE_CONTEXT_CHECK = `Check the assigned file for answers to the other questions below.

- How did the user get this copy?
- Who created, collected, or published it?
- Is there a link to the original source?
- How was it created, and what does it cover?

If you’re a sub-agent, tell the main agent which answers you found in the file, where you found them, and which questions still need the user’s input.`;

export function ensureAgentGuides(
  runtime: Runtime,
  installedPackages: string[],
  { directory = ".", investigative = false }: { directory?: string; investigative?: boolean } = {},
) {
  const run = runtime === "bun" ? "bun run" : "npm run";
  const setup = `${runtime === "bun" ? "bunx --bun" : "npx"} @nshiab/setup-data-project`;
  const maplibreVersionCommand =
    runtime === "bun"
      ? "bun info maplibre-gl@latest version"
      : "npm view maplibre-gl@latest version";
  const libraries = getInstalledPackageConfigs(installedPackages);
  const analysisPackage = libraries.find((pkg) => pkg.type === "sda")?.value;
  const hasPlot = installedPackages.includes("@observablehq/plot");
  const sdaDocs = analysisPackage && sdaDocumentation(analysisPackage, "../");
  const libraryLinks = libraries.map(({ value }) => {
    const name =
      value === "@observablehq/plot" ? "observable-plot" : value.slice("@nshiab/".length);
    return `- [${value}](../docs/${name}/llms.txt)`;
  });
  const libraryGuidance = `## Library documentation

Before writing or changing code, search the documentation for relevant installed libraries. Prefer their classes, functions, and methods when they fit the task. If you find a missing feature or a bug, tell the user and offer to open a GitHub issue in the library’s repository.${libraryLinks.length ? `\n\n${libraryLinks.join("\n")}` : ""}`;
  const libraryGuideLink = sdaDocs
    ? `[SDA tips](${SDA_TIPS_FILENAME})`
    : "[Library documentation](data-processing.md#library-documentation)";
  const profilingTips =
    investigative && sdaDocs
      ? `

## Profile a dataset

Use ${sdaDocs.method("loadData")} for tabular files and ${sdaDocs.method("loadGeoData")} for geospatial files. Preview a few rows with ${sdaDocs.method("log")}.

Start with ${sdaDocs.method("logDescription")} (\`await table.logDescription()\`) for the table size, column types, and missing and distinct value counts. Use ${sdaDocs.method("summarize")} with \`await table.summarize({ columns: "all", outputTable: true }).log("all")\` to see each column’s available statistics and ranges while keeping the original table available.

Check the data dictionary for units, allowed category codes and their meanings, and any codes for missing or suppressed values.

- **Duplicates and keys.** Compare the original row count with the count after ${sdaDocs.method("removeDuplicates")} on a scratch table. If one or more columns should identify each record, group by those columns with \`summarize({ by: key })\` and check for groups with more than one row.
- **Distributions.** Preview categorical values with a limited ${sdaDocs.method("logUniques")} call, such as \`await table.logUniques("columnA", 10)\`. Use \`summarize({ by: column })\` for category counts. For numeric columns, check percentiles with ${sdaDocs.method("getQuantile")} or use ${sdaDocs.method("bins")} and summarize the counts by interval.
- **Coverage.** Check which time periods, places, and groups are represented. Look for gaps and check whether missing values are concentrated in particular periods or groups with \`summarize({ by: group, columns: column, stats: ["count", "countNull"] })\`.`
      : "";
  const sdaTips = sdaDocs
    ? `${libraryGuidance}

## SDA methods

Look up methods by what they do. For example, ${sdaDocs.method("getRowCount")} returns the number of rows (\`await table.getRowCount()\`). Check each method’s signature, options, and return type on its Markdown page in \`SimpleDB/\` or \`SimpleTable/\` under \`${sdaDocs.directory}\`.

- **Preview rows in the terminal.** ${sdaDocs.method("log")} shows the first 10 rows by default (\`await table.log()\`). Pass a number to show fewer or more, as in \`await table.log(3)\`.
- **Retrieve rows in JavaScript.** Set a limit for small reads with ${sdaDocs.method("getData")}, as in \`await table.getData({ limit: 3 })\`. An unbounded read can load the entire table into memory.
- **Run a chain.** Transformation methods such as ${sdaDocs.method("filter")} queue work synchronously. Await an asynchronous method such as \`log()\` at the end to run the queued work. For example, \`await table.filter(condition).log(3)\` filters the table and displays up to three of the remaining rows.
- **Use custom SQL as a last resort.** To get rows back from ${sdaDocs.method("customQuery", "SimpleDB")}, use \`await sdb.customQuery(sql, { returnData: true })\`. Explain the gap in the library’s methods to the user and offer to open a GitHub issue in the library’s repository.${profilingTips}`
    : undefined;
  const analysisGuidance = sdaDocs
    ? `Read ${libraryGuideLink} before preparing or analyzing data. Prioritize the classes and methods in \`${analysisPackage}\`. Use the table’s ${sdaDocs.method("cache")} method inside helpers that load remote data or perform expensive computations so reruns can reuse the results. Pass any settings or helper functions from outside the callback that affect the result as \`cache()\` inputs.

A \`cache()\` hit reuses the earlier result without rereading the source file or fetching the URL again. When the user asks for fresh data or supplies updated files, run \`${run} sda:clean\` before rerunning the analysis.

For scripts using the default in-memory \`SimpleDB\`, let unexpected errors stop the run so the script can be rerun. Call ${sdaDocs.method("close", "SimpleDB")} at the end of the normal execution path (\`await sdb.close()\`). Calling it from \`catch\` or \`finally\` after a failure can remove cached results for steps the script never reached. Add error handling when the code or the user requires it.

Use the database’s temporary directory (\`.tmp/\` by default for in-memory databases) only for scratch files. \`SimpleDB.close()\` deletes the entire directory, even with \`pruneCache: false\`.`
    : `${libraryGuidance}

## Analysis

If the task needs data processing or transformation, suggest \`${setup} --sda\` to install Simple Data Analysis${hasPlot ? "" : " with Observable Plot"} and download versioned documentation.`;
  const chartGuidance = hasPlot
    ? `For charts, use the installed Observable Plot or its D3 dependency unless the user explicitly requests a different library.

When using Plot or D3, copy the required browser bundles into the site’s \`vendor/\` folder. Use \`dist/plot.umd.min.js\` from \`@observablehq/plot\` for Plot and \`dist/d3.min.js\` from \`d3\` for D3. If D3 is nested, look in Plot's \`node_modules/\`. Use relative script URLs and load D3 before Plot when using Plot.`
    : `For charts, use the library the user explicitly requests. Otherwise, suggest \`${setup} --sda\` to install Simple Data Analysis with Observable Plot and download their documentation. Use native browser APIs if the user prefers to keep the current dependencies.`;
  const rowChecks =
    "Look for exact duplicate rows and repeated identifiers where you expect one row per entity or event. Start each check with the original input rows.";
  const valueChecks =
    "When source documentation is available, verify units, allowed category codes, and codes for missing or suppressed values. If the source specifies a rule relevant to the question, count rows that break it, such as dates outside a documented reporting period";
  const coverageChecks =
    "Compare the periods, places, or groups present with those needed to answer the question. Look for gaps such as missing months or regions. When missing data could affect comparisons, check the share of missing values for key fields within each group";
  const profileChecks = sdaDocs
    ? `Start with ${sdaDocs.method("logDescription")} for an overview of column types and row, missing-value, and distinct-value counts (\`await table.logDescription()\`).

Follow with ${sdaDocs.method("summarize")} to see the default statistics that apply to each column (\`await table.summarize({ columns: "all", outputTable: true }).log("all")\`). \`outputTable: true\` keeps the input table available for further checks.

- **Table size and types.** Use ${sdaDocs.method("getRowCount")}, ${sdaDocs.method("getColumnCount")}, and ${sdaDocs.method("getTypes")} when you need these values in code.
- **Rows and keys.** ${rowChecks}
  - For exact duplicates in a one-off script, compare \`await table.getRowCount()\` with the count after ${sdaDocs.method("removeDuplicates")} (\`await table.removeDuplicates().getRowCount()\`).
  - For repeated keys, group by the expected key (\`summarize({ by: key })\`) and use ${sdaDocs.method("filter")} to inspect groups with counts above one (\`filter("count > 1")\`).
- **Column checks.** Review missing-value counts and the available date and numeric ranges in the first-pass results. ${valueChecks} (\`getRowCount({ conditions })\`).
- **Distributions.** Use ${sdaDocs.method("logUniques")} to print distinct values as a list (\`await table.logUniques("columnA")\`). To show distinct values or combinations as a table, pass one or more column names as an array. You can set a row limit, as in \`await table.logUniques(["columnA", "columnB"], 10)\`. Use ${sdaDocs.method("getUniques")} to retrieve the full list in JavaScript (\`await table.getUniques("columnA")\`). For category counts, use \`summarize({ by: column })\`. For numeric columns, check percentiles (${sdaDocs.method("getQuantile")}) or count rows by interval (${sdaDocs.method("bins")} followed by \`summarize({ by: ["binStart", "binEnd"] })\`).
- **Coverage.** ${coverageChecks} (\`summarize({ by: group, columns: column, stats: ["count", "countNull"] })\`).`
    : `- **Table size and types.** Check row and column counts and review column types.
- **Rows and keys.** ${rowChecks}
- **Column checks.** Count missing values and check the observed range for date and numeric columns. ${valueChecks}.
- **Distributions.** Review which categories appear and how common they are. For numeric columns, check percentiles or count rows by interval.
- **Coverage.** ${coverageChecks}.`;
  const exploreDataset = sdaDocs
    ? `Read ${libraryGuideLink} to understand how the library works and how to use it to explore the dataset. Use terminal commands for quick checks. For the full profile, write a short TypeScript script at \`sda/intake/<source-id>.ts\`.

From the project root, run \`${run} sda:test\`. If the checks pass, run \`${runtime === "bun" ? "bun run" : "node"} sda/intake/<source-id>.ts\` with the assigned source ID. Put scratch output in \`.sda-cache/intake/<source-id>/\`.

Review the supporting documentation alongside the data.`
    : `Explore the dataset and its supporting documentation. If you need code to inspect the dataset, read ${libraryGuideLink}.`;
  const inspectDataset = sdaDocs
    ? ` Read ${libraryGuideLink} for guidance on using the library. Load tabular files (${sdaDocs.method("loadData")}) or geospatial files (${sdaDocs.method("loadGeoData")}) and preview a few rows (${sdaDocs.method("log")}).`
    : ` If you need code to inspect the datasets, read ${libraryGuideLink}.`;
  const dataIntake = investigative
    ? `**Goal:** Describe what the assigned dataset contains and save its initial profile in the source notes.

## Explore the dataset

${exploreDataset}

If \`sources/<source-id>/summary.md\` exists, read it and use any answers already recorded there. Otherwise, create it. ${INVESTIGATIVE_SOURCE_CONTEXT_CHECK}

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

Write the profile directly in \`sources/<source-id>/summary.md\` using the assigned source ID. Keep the recorded source context and add the path to the saved file and any supporting documentation you used.

If you’re a sub-agent, send the summary path to the main agent and flag any missing material, new source links, or follow-up questions. Data intake is complete when the profile and its gaps are recorded and the main agent has reviewed the summary.`
    : `**Goal:** Save the inputs and confirm with the user what each dataset contains, where it came from, and what it covers.

## Collect inputs

Keep source data and supporting documentation in \`sda/data/\`. Copy attachments and save pasted content there before using it. Choose a format that fits pasted material, such as CSV for tables, JSON for nested records, or Markdown for a prose data dictionary. Tell the user where you saved each file and explain the format you chose for pasted content. If a file is inaccessible, ask the user to add it to the workspace.

Keep a **Sources** section near the top of \`methodology/methodology.md\`. As the user provides or confirms source details, record who collected or supplied each dataset, how it was obtained, what a record represents, and what the data covers. Include local paths, source links, supporting documentation, and any gaps that affect the work.

For a standalone file task, resolve any uncertainty about the inputs that affects the request. Once the inputs are saved and the relevant source details are recorded in the methodology, continue to the [Data processing guide](data-processing.md).

Ask the source questions that matter for the task and that the user hasn’t already answered.

- How did you get this copy of the data?
- Who collected or published it?
- Can you share a link to the source?
- Is there anything else I should know about how the data was collected or what it covers?

Ask for any missing datasets the user mentioned or supporting documentation they have, such as a data dictionary, codebook, or methodology PDF. Tell them they can paste the material, share links, or attach files in chat. Try to open any source link the user provides and follow relevant links on that page to gather context about the data. If you find relevant data or documentation, tell the user what you found and why it could help. Ask for the user’s permission before downloading and saving a copy in \`sda/data/\`.

## Confirm what the data contains

Inspect the available datasets and documentation.${inspectDataset}

Give the user a brief, plain-language overview of each dataset. Describe what a row or record represents, what information it contains, and its coverage where known. Flag uncertain details and any datasets you couldn’t inspect. Ask the user to confirm or correct the overview.

Data intake is complete when the inputs are saved, the user has confirmed what each dataset represents or agreed to proceed with gaps, and the source details and any gaps are recorded in \`methodology/methodology.md\`. Then open the [Methodology guide](methodology.md).`;
  const methodology = `**Goal:** Agree with the user on focused research questions to guide the investigation and on how to answer each one.

Start with the source context recorded during intake in \`methodology/methodology.md\`. If you need new material, follow the intake guide linked in \`AGENTS.md\`.

## Data checks

Review the columns relevant to the questions or indicators you’re considering. Read ${libraryGuideLink} before writing code for these checks.

${profileChecks}

Run any other checks needed to determine what the data can support.

If a limitation affects what the data can answer or how to interpret the results, explain it to the user. When additional data or documentation could address the gap, describe what would help and what it would make possible. Ask whether the user has it or would like you to do a focused web search. Start the search only after the user requests or agrees to it. If you suggest a potential source, say what you’ve verified about its reliability, availability, and coverage. If the gap remains, suggest an option the available data can support. Let the user choose how to proceed before finalizing the question or indicator.

## Research questions and indicators

Build on any research questions the user has already shared. If the user hasn’t decided on their research questions, ask what they’d like to investigate and suggest questions the available data can answer. Ask follow-up questions in chat until each research question is clear and focused. Write questions in plain language and suggest breaking broad or complicated questions into smaller ones that can be answered separately. When relevant, ask whether the user wants you to search the web for more context or published analyses.

In \`methodology/methodology.md\`, give each research question its own heading, numbered \`Question 1\`, \`Question 2\`, and so on. Use the same question numbers and wording wherever those questions appear. Record the agreed plan for each question in three subsections named **Indicators**, **Method**, and **Limitations**.

- **Indicators.** When a question uses measures, list one bullet per indicator with a clear name and a short, plain-language definition. Include what counts, the unit, the time period, and the denominator where relevant. Use the same indicator names across outputs.
- **Method.** Identify the datasets and columns or fields used. Verify what each row represents and how the source defines those fields. Record assumptions, transformations, filters, and exclusions. Explain in plain language how the analysis uses the data to calculate the indicators or otherwise answer the question.
- **Limitations.** Discuss missing values, gaps in coverage, and other limitations. Record how they affect the answer.

Write \`methodology/methodology.md\` as a standalone report in concise, accurate, plain language. Describe the scope and decisions in impersonal terms, such as “The analysis covers projects completed in 2025.” Keep paragraphs short. Use bullet lists for related points and tables when they make information easier to scan or compare. Explain technical terms that readers need to understand the report.

When the user asks a question about the methodology, check \`methodology/methodology.md\`, the analysis code, relevant documentation, and any project outputs related to the question. Answer the question directly using what you verified in those sources. If the sources disagree, explain where they differ and what you can confirm. When making an agreed correction, update the affected code, methodology notes, and outputs together. Rerun the analysis if the correction affects the results.

Methodology is complete when the user has agreed to the plan and the research questions, any indicators, methods, and limitations are recorded in \`methodology/methodology.md\`. Then open the [Data processing guide](data-processing.md).`;
  const planGuideLink = investigative
    ? "[Questions](questions.md)"
    : "the [Methodology guide](methodology.md)";
  const analysisStageLink = investigative
    ? "[Analysis](analysis.md)"
    : "[Data processing](data-processing.md)";
  const calculationChecks = investigative
    ? `

## Check calculation inputs

Use source data from \`sda/data/\`, reviewed tables from \`evidence.duckdb\`, or both. Treat the active evidence tables as read-only. Save transformed data in scratch tables outside the intake database or export it to \`sda/output/\`. Keep source IDs and original locators when a table or calculation needs to trace records back to their evidence.

${profileChecks}

## Verify calculations`
    : "";
  const dataProcessing = `**Goal:** ${investigative ? "Prepare inputs and run reproducible calculations to answer the agreed questions." : "Prepare the data, run the analysis, and verify the results with the user."}

${analysisGuidance}

Use \`sda/main.ts\` for the project’s analysis. Keep one function per helper file in \`sda/helpers/\` and name the file after the function. For each research question, write a helper that returns the table or value used to answer it. Name the function for what it calculates. In \`sda/main.ts\`, put a comment with the question number and full wording directly above the helper call. Default to \`sda/output/\` for analysis exports.${sdaDocs ? ` Use ${sdaDocs.method("writeData")} for tabular exports and ${sdaDocs.method("writeGeoData")} for tables with geometry.` : ""} Use exploratory charts when they help you check the data, verify a calculation, or explain a finding to the user. Save drafts in \`sda/output/\`.

Before calculating results, read the relevant “Method” and “Limitations” sections in \`methodology/methodology.md\` if they exist for the task. Check whether the current data meets the assumptions of the method you’ll use. Reuse earlier check results if the relevant data and assumptions are unchanged. If the current data differs from what the methodology describes, tell the user what you found and how it affects the analysis. Agree with them on how to resolve the discrepancy before calculating results.${calculationChecks}

When joining tables, check for unmatched records and unexpected increases in row counts.${sdaDocs ? ` Compare counts before and after the join (${sdaDocs.method("getRowCount")}). After a left join, count rows with a null in a field that is populated in every row of the right table (\`getRowCount({ conditions })\`).` : ""}

Explain proposed cleaning rules in plain language, including any filters, exclusions, or label standardization. Show examples where helpful and get the user’s agreement before applying the rules. Apply the agreed changes in code and preserve the original data. Compare row counts and relevant totals before and after cleaning, and explain any material differences to the user.

Add focused tests under \`sda/test/\` for helper functions in \`sda/helpers/\`. Cover error-prone transformations, meaningful edge cases, and bug fixes. Call the same helper from the analysis and from its test. Keep assertions in test files. Mirror source paths under \`sda/test/\`. For example, \`sda/helpers/cleanRows.ts\` maps to \`sda/test/helpers/cleanRows.test.ts\`. Prefer the runtime's built-in test runner. When closing a \`SimpleDB\` in a test, always use \`await sdb.close({ pruneCache: false })\`.

When useful, test the research question’s helper with the same data used for the analysis and assert the expected answer. If the user agrees to a revised method, check what the helper should return for the same data and update the test’s expected answer if needed. To check whether a data refresh changed the answer, compare the fresh result with the previously agreed result and review any difference with the user.

Run \`${run} sda\` before verifying the results. Run \`${run} sda:clean\` only when cached results and temporary files can be discarded.

Before handing off analysis code changes, start with \`${run} sda:test\`. If formatting or lint checks fail, use \`${run} sda:fix\` for automatic fixes. Resolve any remaining failures and rerun \`${run} sda:test\` until it passes.

For an investigation, share what you find along the way. If the analysis points to a more useful angle, a narrower question, or a gap that leaves the question unanswered, revisit the agreed plan with the user. If you find a data gap, follow the steps in ${planGuideLink} for addressing a limitation that affects what the data can answer or how to interpret the results. Explain proposed changes to research questions, indicators, or methods and get the user’s agreement before applying them. Record the agreed changes in \`methodology/methodology.md\`. If the findings change, share the revised answer and supporting evidence with the user and confirm the answer with them before finalizing it.

Update the affected sections of \`methodology/methodology.md\` as you work. Record the preparation steps, what the data checks showed, and any limitations you found. A short note is enough for a standalone file task. When the same agreed data preparation steps apply to more than one research question, document them in a **Data preparation** section before the first question. Record question-specific preparation under **Method**.

${
  investigative
    ? ""
    : `In \`methodology/methodology.md\`, add a **Findings** subsection under each research question. Answer the question directly and summarize the supporting evidence, including what any indicators show. Use concise, plain language and short paragraphs. If the data supports only a partial answer, say what it can and can’t establish. If there is more than one research question, add or update a **Summary of findings** section near the top of the file. Use a few short bullets in plain language, each stating one main finding. Include a key number or qualification when it matters.

`
}Data processing is complete when the relevant checks pass, the analysis has run successfully, and the verified results and any material limitations are recorded in \`methodology/methodology.md\`. ${investigative ? `Return to ${analysisStageLink} to combine the calculations with any other evidence and finish verifying the answer.` : "Make sure the user has reviewed the findings and knows about any limitations identified during processing. Open the [Presentation guide](presentation.md) once Methodology and Data processing are complete."}`;
  const presentationVerification = investigative
    ? `Before handing off the output, check the findings, citations, labels, figures, and links against the verified analysis and supporting materials. If analysis code or tests changed, run \`${run} sda:test\`. If analysis code changed, rerun it with \`${run} sda\` and confirm the results still match. If the results differ, return to ${analysisStageLink} to find the cause.`
    : `Before handing off any presentation output, run \`${run} sda:test\`. If you changed the analysis code, rerun it with \`${run} sda\` and confirm the results still match the verified findings. If the results differ, return to [Data processing](data-processing.md) to find the cause. Check that the findings, labels, figures, and links match the verified results and supporting materials.`;
  const presentation = `**Goal:** Deliver the findings for each research question in the format the user wants.

If the format is still open, agree on it with the user before building. Present the output options without recommending one or adding a \`[Recommended]\` label. Record the agreed format in \`methodology/methodology.md\` under **Output**. Place it directly before **Summary of findings** when there is a summary.

You can suggest these outputs to the user:

- **Terminal output.** Answers and tables in the terminal, with optional static charts or maps.
- **Markdown document.** Findings in \`methodology/methodology.md\` with supporting static charts or tables.
- **Website.** A web page, dashboard, or interactive visualization.
- **Other.** Another format that suits the user’s needs.

Create charts when they help explain the data, a calculation, or a finding. Save static charts as \`.png\` files unless the user requests another format.${
    investigative
      ? `

Carry citations from the verified findings into the deliverable. Put the source ID and original locator beside each claim that relies on reviewed evidence. Link to original files when the format and intended audience allow it.`
      : ""
  }

If work on the presentation calls for a change to a research question, indicator, or method, return to ${investigative ? planGuideLink : "[Methodology](methodology.md)"}. ${investigative ? "For additional evidence search or revised calculations" : "For a new or revised calculation"} under the agreed method, return to ${analysisStageLink}. Follow the relevant instructions before resuming Presentation.

## Verification

${presentationVerification}

Update **Output** in \`methodology/methodology.md\` with links, paths, or commands the user can use to access the verified deliverables.

Presentation is complete when the agreed output has been built and checked in its delivery format, the user is satisfied with it, and the final deliverables are recorded under **Output** in \`methodology/methodology.md\`.

## Terminal output

${investigative ? "Use this section when an analysis script supplies terminal output. " : ""}Have the analysis script print a block for each question. Start with a heading such as \`******** Question 1 ********\`, then print the full question and a short answer. Print the supporting numbers as a table when available.${sdaDocs ? ` Keep the default row limit for ${sdaDocs.method("log")} unless the user asks for more rows.` : ""} Have the script generate any supporting charts and maps in \`sda/output/\` and print their paths under the relevant answers.

## Markdown document

Use \`methodology/methodology.md\` as the deliverable. Keep its existing content and add charts or tables to each question’s **Findings** subsection where helpful. ${investigative ? "Save" : "Have the analysis script save"} any embedded figures to \`methodology/figures/\`. Start relative image paths with \`figures/\`, as in \`![Chart description](figures/chart.png)\`.

## Website

If the user chooses this format, open the [Website guide](website.md).`;
  const website = `Base the website’s copy on the content of \`methodology/methodology.md\`. If the website needs an indicator, calculation, or finding the document doesn’t cover, discuss it with the user and follow the [Presentation guide](presentation.md) for revisiting ${investigative ? "Questions or Analysis" : "Methodology or Data processing"}.

## Layout and approval

Propose a short outline and get the user’s approval before building. Default to one page unless the user requests or approves multiple pages. Ask about open choices such as which findings to feature and how to organize them. When a map would help, ask during outline review whether readers need a static or interactive map. When a chart would benefit from interactivity, ask whether the user wants controls such as buttons or filters.

Suggest this top-to-bottom layout to the user, adapting it to the project. Treat **Summary of findings** and **Data preparation** as optional and include them only when the corresponding sections exist in \`methodology/methodology.md\`.

1. **Page header:** Author, data sources, last updated, and AI models used.
2. **Summary of findings:** Main takeaways from multiple research questions.
3. **Data preparation:** Shared preparation steps in a collapsed panel.
4. **Research questions:** Answers and charts, followed by individually collapsible data tables and methodology.
5. **Footer:** Project credits.

### Layout details

Give each data table its own collapsible panel. Use a descriptive table title as the panel label, keep each panel collapsed by default, and let readers open and close the panels independently.

1. **Page header:** Ask the user which name to show under **Author** and which contact details, if any, to include. At the top of each page, show the chosen details, the data sources used on that page with links where available, the **Last updated** timestamp, and the **AI models used** list. Refresh the timestamp when the page’s content or data changes.
2. **Summary of findings:** If the site covers more than one research question, state the main takeaways in a few short, plain-language bullets. Include only the key numbers readers need to understand those takeaways. Put supporting figures and detailed breakdowns in the relevant sections below.
3. **Data preparation:** Briefly describe the shared preparation steps in a **Data preparation** panel before the first question. Keep it collapsed by default.
4. **Research questions:** For an investigation, default to one section per featured question. Use the numbered question as the heading. Answer it in one short paragraph that explains the finding in plain language. Give exact values in the chart or supporting table where available. If a limitation changes how readers should interpret the finding, state it in one short sentence in a separate paragraph. Show charts and controls directly in the section when they help readers understand or explore the findings. Place any supporting data tables after the findings and charts. End with a **Methodology** panel that expands to show the question’s method, limitations, and any question-specific cleaning. Keep it collapsed by default.
5. **Footer:** On each page, write “Project set up with the [setup-data-project skill](https://github.com/nshiab/setup-data-project).” If the analysis used \`@nshiab/simple-data-analysis\`, add “Data processed and analyzed with the [simple-data-analysis TypeScript library](https://github.com/nshiab/simple-data-analysis).”

Write concise, accurate copy in plain language for a general audience, including chart labels and captions. Explain unfamiliar terms. Keep the website simple and include only the components needed to fulfill the user’s request.

## Build and preview

Read ${libraryGuideLink} before writing or changing site code.

After the user approves the layout, use \`src/site/\` and create an initial \`index.html\` at its root. Keep required assets in the site folder and use relative URLs. Use HTML, CSS, and vanilla JavaScript with classic script tags unless the user specifies a different stack. Put authored JavaScript in separate files so the site checks can lint and type-check it.

In \`package.json\`, add a script that runs \`${run} sda:preview\`. Use \`sda:dash\` for a dashboard, \`sda:interactive\` for a standalone interactive visualization, or \`sda:web\` for other web pages. If the suggested alias already runs a different command, ask the user how to proceed before changing it.

Before building out the page, run the preview alias. Open the preview and share its URL and the alias command with the user right away. Tell them the page refreshes as site files change so they can follow along. The preview serves and watches only the site folder. Keep it running while you work.

When the site needs data, create a dedicated helper in \`sda/helpers/\` to write only the required data to a file named exactly \`data.js\` at the site root (by default, \`src/site/data.js\`). The site checks skip formatting and linting \`data.js\` and use its JavaScript to infer the data shape. Write the data as a top-level declaration such as \`const siteData = { totals: [1, 2] };\`. The site checks skip the site’s \`vendor/\` folder. Call the helper from \`sda/main.ts\` so each analysis run updates the site data. In \`index.html\`, load \`data.js\` with a relative script URL before the JavaScript that uses it. This lets recipients unzip the site and double-click \`index.html\` to open it without running a local server.

Load copied libraries before the scripts that use them. In your JavaScript, read third-party browser globals with \`Reflect.get(globalThis, "Plot")\` or \`Reflect.get(globalThis, "d3")\`.

Render web charts in JavaScript from the analysis results in \`data.js\`. Add web dependencies only when the user explicitly requests them. ${chartGuidance}

Make web charts responsive to the width of their container. With Observable Plot, render at the container’s measured width and replace the chart in place when that width changes. Make web data tables sortable by column. Activating a column header again reverses the sort order. Show which column is sorted and in which direction.

## Interactive maps

Approval of an interactive map covers using MapLibre GL JS and OpenFreeMap as an exception to the web dependency and local asset defaults. Briefly tell the user which map library and basemap the site will use and that they load over the internet.

When adding MapLibre, run \`${maplibreVersionCommand}\` and substitute the returned version for \`VERSION\` in both UNPKG URLs. Load the stylesheet from \`https://unpkg.com/maplibre-gl@VERSION/dist/maplibre-gl.css\`. In an external classic script such as \`map.js\`, create a \`URL\` for \`https://unpkg.com/maplibre-gl@VERSION/dist/maplibre-gl.mjs\`. Within an async function, load \`Map\` with \`await import(moduleUrl.href)\`. MapLibre loads its worker automatically. Use \`https://tiles.openfreemap.org/styles/liberty\` as the basemap style and keep its built-in attribution visible. Load \`data.js\` before the map script and pass the project's geographic data directly as a GeoJSON source. Consult the [MapLibre GL JS API reference](https://maplibre.org/maplibre-gl-js/docs/API/) as needed.

## Verification

Run \`${run} sda:site:check\` before handing off the site. Run \`${run} sda:site:fix\` to format files and apply automatic lint fixes, then resolve remaining diagnostics and rerun the check. If the preview uses a custom site directory, pass the same \`--dir\` to both site commands.

For the default site in \`src/site/\`, the first check or fix creates \`src/jsconfig.json\` and later runs reuse it. The config lives outside the site folder. A different site directory uses a temporary browser config.

Use the browser preview to check the finished website and its interactions. Leave download buttons unclicked during browser checks to avoid opening a save dialog. Check the download handler and the data it prepares directly.

Before handing off the website, run the [Presentation checks](presentation.md#verification)${investigative ? " for findings, citations, and any analysis code that changed" : ", which cover analysis code in `sda/`"}. When adding automated web tests at the user's request or to cover complex behavior, create \`src/test/\` and add a matching \`package.json\` script such as \`sda:dash:test\` that runs only the web tests using the project's test runner.`;

  const guideDirectory = join(directory, AGENT_GUIDE_DIRECTORY);
  mkdirSync(guideDirectory, { recursive: true });
  for (const { name, title, content } of [
    { name: DATA_INTAKE_GUIDE, title: "Data intake guide", content: dataIntake },
    ...(sdaTips === undefined
      ? []
      : [{ name: SDA_TIPS_GUIDE, title: "SDA tips", content: sdaTips }]),
    ...(investigative ? [] : [{ name: "methodology", title: "Methodology", content: methodology }]),
    { name: "data-processing", title: "Data processing", content: dataProcessing },
    { name: "presentation", title: "Presentation", content: presentation },
    { name: "website", title: "Website", content: website },
  ]) {
    ensureManagedSection({
      path: join(guideDirectory, `${name}.md`),
      name: `guide-${name}`,
      content,
      createContent: (section) => `# ${title}\n\n${section}`,
    });
  }
}
