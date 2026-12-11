# Presentation

<!-- setup-data-project:guide-presentation:start / Safe to remove if you don't want this generated section. -->

**Goal:** Deliver the findings for each research question in the format the user wants.

If the format is still open, agree on it with the user before building. Present the output options without recommending one or adding a `[Recommended]` label. Record the agreed format in `methodology/methodology.md` under **Output**. Place it directly before **Summary of findings** when there is a summary.

You can suggest these outputs to the user:

- **Terminal output.** Answers and tables in the terminal, with optional static charts or maps.
- **Markdown document.** Findings in `methodology/methodology.md` with supporting static charts or tables.
- **Website.** A web page, dashboard, or interactive visualization.
- **Other.** Another format that suits the user’s needs.

Create charts when they help explain the data, a calculation, or a finding. Save static charts as `.png` files unless the user requests another format.

Carry citations from the verified findings into the deliverable. Put the source ID and original locator beside each claim that relies on reviewed evidence. Link to original files when the format and intended audience allow it.

If work on the presentation calls for a change to a research question, indicator, or method, return to [Questions](questions.md). For additional evidence search or revised calculations under the agreed method, return to [Analysis](analysis.md). Follow the relevant instructions before resuming Presentation.

## Verification

Before handing off the output, check the findings, citations, labels, figures, and links against the verified analysis and supporting materials. If analysis code or tests changed, run `npm run sda:test`. If analysis code changed, rerun it with `npm run sda` and confirm the results still match. If the results differ, return to [Analysis](analysis.md) to find the cause.

Update **Output** in `methodology/methodology.md` with links, paths, or commands the user can use to access the verified deliverables.

Presentation is complete when the agreed output has been built and checked in its delivery format, the user is satisfied with it, and the final deliverables are recorded under **Output** in `methodology/methodology.md`.

## Terminal output

Use this section when an analysis script supplies terminal output. Have the analysis script print a block for each question. Start with a heading such as `******** Question 1 ********`, then print the full question and a short answer. Print the supporting numbers as a table when available. Keep the default row limit for [log()](../docs/simple-data-analysis/docs/classes/SimpleTable/log.md) unless the user asks for more rows. Have the script generate any supporting charts and maps in `sda/output/` and print their paths under the relevant answers.

## Markdown document

Use `methodology/methodology.md` as the deliverable. Keep its existing content and add charts or tables to each question’s **Findings** subsection where helpful. Save any embedded figures to `methodology/figures/`. Start relative image paths with `figures/`, as in `![Chart description](figures/chart.png)`.

## Website

If the user chooses this format, open the [Website guide](website.md).

<!-- setup-data-project:guide-presentation:end / End of generated section. -->
