# Data processing

<!-- setup-data-project:guide-data-processing:start / Safe to remove if you don't want this generated section. -->

**Goal:** Prepare the data, run the analysis, and verify the results with the user.

Read [SDA tips](sda-tips.md) before preparing or analyzing data. Prioritize the classes and methods in `@nshiab/simple-data-analysis`. Use the table’s [cache()](../docs/simple-data-analysis/docs/classes/SimpleTable/cache.md) method inside helpers that load remote data or perform expensive computations so reruns can reuse the results. Pass any settings or helper functions from outside the callback that affect the result as `cache()` inputs.

A `cache()` hit reuses the earlier result without rereading the source file or fetching the URL again. When the user asks for fresh data or supplies updated files, run `npm run sda:clean` before rerunning the analysis.

For scripts using the default in-memory `SimpleDB`, let unexpected errors stop the run so the script can be rerun. Call [close()](../docs/simple-data-analysis/docs/classes/SimpleDB/close.md) at the end of the normal execution path (`await sdb.close()`). Calling it from `catch` or `finally` after a failure can remove cached results for steps the script never reached. Add error handling when the code or the user requires it.

Use the database’s temporary directory (`.tmp/` by default for in-memory databases) only for scratch files. `SimpleDB.close()` deletes the entire directory, even with `pruneCache: false`.

Use `sda/main.ts` for the project’s analysis. Keep one function per helper file in `sda/helpers/` and name the file after the function. For each research question, write a helper that returns the table or value used to answer it. Name the function for what it calculates. In `sda/main.ts`, put a comment with the question number and full wording directly above the helper call. Default to `sda/output/` for analysis exports. Use [writeData()](../docs/simple-data-analysis/docs/classes/SimpleTable/writeData.md) for tabular exports and [writeGeoData()](../docs/simple-data-analysis/docs/classes/SimpleTable/writeGeoData.md) for tables with geometry. Use exploratory charts when they help you check the data, verify a calculation, or explain a finding to the user. Save drafts in `sda/output/`.

Before calculating results, read the relevant “Method” and “Limitations” sections in `methodology/methodology.md` if they exist for the task. Check whether the current data meets the assumptions of the method you’ll use. Reuse earlier check results if the relevant data and assumptions are unchanged. If the current data differs from what the methodology describes, tell the user what you found and how it affects the analysis. Agree with them on how to resolve the discrepancy before calculating results.

When joining tables, check for unmatched records and unexpected increases in row counts. Compare counts before and after the join ([getRowCount()](../docs/simple-data-analysis/docs/classes/SimpleTable/getRowCount.md)). After a left join, count rows with a null in a field that is populated in every row of the right table (`getRowCount({ conditions })`).

Explain proposed cleaning rules in plain language, including any filters, exclusions, or label standardization. Show examples where helpful and get the user’s agreement before applying the rules. Apply the agreed changes in code and preserve the original data. Compare row counts and relevant totals before and after cleaning, and explain any material differences to the user.

Add focused tests under `sda/test/` for helper functions in `sda/helpers/`. Cover error-prone transformations, meaningful edge cases, and bug fixes. Call the same helper from the analysis and from its test. Keep assertions in test files. Mirror source paths under `sda/test/`. For example, `sda/helpers/cleanRows.ts` maps to `sda/test/helpers/cleanRows.test.ts`. Prefer the runtime's built-in test runner. When closing a `SimpleDB` in a test, always use `await sdb.close({ pruneCache: false })`.

When useful, test the research question’s helper with the same data used for the analysis and assert the expected answer. If the user agrees to a revised method, check what the helper should return for the same data and update the test’s expected answer if needed. To check whether a data refresh changed the answer, compare the fresh result with the previously agreed result and review any difference with the user.

Run `npm run sda` before verifying the results. Run `npm run sda:clean` only when cached results and temporary files can be discarded.

Before handing off analysis code changes, start with `npm run sda:test`. If formatting or lint checks fail, use `npm run sda:fix` for automatic fixes. Resolve any remaining failures and rerun `npm run sda:test` until it passes.

For an investigation, share what you find along the way. If the analysis points to a more useful angle, a narrower question, or a gap that leaves the question unanswered, revisit the agreed plan with the user. If you find a data gap, follow the steps in the [Methodology guide](methodology.md) for addressing a limitation that affects what the data can answer or how to interpret the results. Explain proposed changes to research questions, indicators, or methods and get the user’s agreement before applying them. Record the agreed changes in `methodology/methodology.md`. If the findings change, share the revised answer and supporting evidence with the user and confirm the answer with them before finalizing it.

Update the affected sections of `methodology/methodology.md` as you work. Record the preparation steps, what the data checks showed, and any limitations you found. A short note is enough for a standalone file task. When the same agreed data preparation steps apply to more than one research question, document them in a **Data preparation** section before the first question. Record question-specific preparation under **Method**.

In `methodology/methodology.md`, add a **Findings** subsection under each research question. Answer the question directly and summarize the supporting evidence, including what any indicators show. Use concise, plain language and short paragraphs. If the data supports only a partial answer, say what it can and can’t establish. If there is more than one research question, add or update a **Summary of findings** section near the top of the file. Use a few short bullets in plain language, each stating one main finding. Include a key number or qualification when it matters.

Data processing is complete when the relevant checks pass, the analysis has run successfully, and the verified results and any material limitations are recorded in `methodology/methodology.md`. Make sure the user has reviewed the findings and knows about any limitations identified during processing. Open the [Presentation guide](presentation.md) once Methodology and Data processing are complete.

<!-- setup-data-project:guide-data-processing:end / End of generated section. -->
