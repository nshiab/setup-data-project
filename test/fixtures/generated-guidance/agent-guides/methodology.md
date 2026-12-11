# Methodology

<!-- setup-data-project:guide-methodology:start / Safe to remove if you don't want this generated section. -->

**Goal:** Agree with the user on focused research questions to guide the investigation and on how to answer each one.

Check for `methodology/methodology.md` and create it if it’s missing. Use it to track the investigation and build on what the user has already shared. Tell the user if you create it, and link to it from README.md outside the setup-managed section if the link is missing.

Start with the source context confirmed during intake. Record the agreed data sources and supporting documentation near the top of `methodology/methodology.md`. Include local paths, source links, and how the data was obtained where known. If you need new material, follow the intake guide linked in `AGENTS.md`.

## Data checks

Review the columns relevant to the questions or indicators you’re considering. Read [SDA tips](sda-tips.md) before writing code for these checks.

Start with [logDescription()](../docs/simple-data-analysis/docs/classes/SimpleTable/logDescription.md) for an overview of column types and row, missing-value, and distinct-value counts (`await table.logDescription()`).

Follow with [summarize()](../docs/simple-data-analysis/docs/classes/SimpleTable/summarize.md) to see the default statistics that apply to each column (`await table.summarize({ columns: "all", outputTable: true }).log("all")`). `outputTable: true` keeps the input table available for further checks.

- **Table size and types.** Use [getRowCount()](../docs/simple-data-analysis/docs/classes/SimpleTable/getRowCount.md), [getColumnCount()](../docs/simple-data-analysis/docs/classes/SimpleTable/getColumnCount.md), and [getTypes()](../docs/simple-data-analysis/docs/classes/SimpleTable/getTypes.md) when you need these values in code.
- **Rows and keys.** Look for exact duplicate rows and repeated identifiers where you expect one row per entity or event. Start each check with the original input rows.
  - For exact duplicates in a one-off script, compare `await table.getRowCount()` with the count after [removeDuplicates()](../docs/simple-data-analysis/docs/classes/SimpleTable/removeDuplicates.md) (`await table.removeDuplicates().getRowCount()`).
  - For repeated keys, group by the expected key (`summarize({ by: key })`) and use [filter()](../docs/simple-data-analysis/docs/classes/SimpleTable/filter.md) to inspect groups with counts above one (`filter("count > 1")`).
- **Column checks.** Review missing-value counts and the available date and numeric ranges in the first-pass results. When source documentation is available, verify units, allowed category codes, and codes for missing or suppressed values. If the source specifies a rule relevant to the question, count rows that break it, such as dates outside a documented reporting period (`getRowCount({ conditions })`).
- **Distributions.** Use [logUniques()](../docs/simple-data-analysis/docs/classes/SimpleTable/logUniques.md) to print distinct values as a list (`await table.logUniques("columnA")`). To show distinct values or combinations as a table, pass one or more column names as an array. You can set a row limit, as in `await table.logUniques(["columnA", "columnB"], 10)`. Use [getUniques()](../docs/simple-data-analysis/docs/classes/SimpleTable/getUniques.md) to retrieve the full list in JavaScript (`await table.getUniques("columnA")`). For category counts, use `summarize({ by: column })`. For numeric columns, check percentiles ([getQuantile()](../docs/simple-data-analysis/docs/classes/SimpleTable/getQuantile.md)) or count rows by interval ([bins()](../docs/simple-data-analysis/docs/classes/SimpleTable/bins.md) followed by `summarize({ by: ["binStart", "binEnd"] })`).
- **Coverage.** Compare the periods, places, or groups present with those needed to answer the question. Look for gaps such as missing months or regions. When missing data could affect comparisons, check the share of missing values for key fields within each group (`summarize({ by: group, columns: column, stats: ["count", "countNull"] })`).

Run any other checks needed to determine what the data can support.

If a limitation affects what the data can answer or how to interpret the results, explain it to the user. When additional data or documentation could address the gap, describe what would help and what it would make possible. Ask whether the user has it or would like you to do a focused web search. Start the search only after the user requests or agrees to it. If you suggest a potential source, say what you’ve verified about its reliability, availability, and coverage. If the gap remains, suggest an option the available data can support. Let the user choose how to proceed before finalizing the question or indicator.

## Research questions and indicators

Build on any research questions the user has already shared. If the user hasn’t decided on their research questions, ask what they’d like to investigate and suggest questions the available data can answer. Ask follow-up questions in chat until each research question is clear and focused. Write questions in plain language and suggest breaking broad or complicated questions into smaller ones that can be answered separately. When relevant, ask whether the user wants you to search the web for more context or published analyses.

In `methodology/methodology.md`, give each research question its own heading, numbered `Question 1`, `Question 2`, and so on. Use the same question numbers and wording wherever those questions appear. Record the agreed plan for each question in three subsections named **Indicators**, **Method**, and **Limitations**.

- **Indicators.** When a question uses measures, list one bullet per indicator with a clear name and a short, plain-language definition. Include what counts, the unit, the time period, and the denominator where relevant. Use the same indicator names across outputs.
- **Method.** Identify the datasets and columns or fields used. Verify what each row represents and how the source defines those fields. Record assumptions, transformations, filters, and exclusions. Explain in plain language how the analysis uses the data to calculate the indicators or otherwise answer the question.
- **Limitations.** Discuss missing values, gaps in coverage, and other limitations. Record how they affect the answer.

Write `methodology/methodology.md` as a standalone report in concise, accurate, plain language. Describe the scope and decisions in impersonal terms, such as “The analysis covers projects completed in 2025.” Keep paragraphs short. Use bullet lists for related points and tables when they make information easier to scan or compare. Explain technical terms that readers need to understand the report.

When the user asks a question about the methodology, check `methodology/methodology.md`, the analysis code, relevant documentation, and any project outputs related to the question. Answer the question directly using what you verified in those sources. If the sources disagree, explain where they differ and what you can confirm. When making an agreed correction, update the affected code, methodology notes, and outputs together. Rerun the analysis if the correction affects the results.

Methodology is complete when the sources and their context are documented, the user has agreed on the research questions and any indicators, and the user knows the planned methods and their limitations. Then open the [Data processing guide](data-processing.md).

<!-- setup-data-project:guide-methodology:end / End of generated section. -->
