# SDA tips

<!-- setup-data-project:guide-sda-tips:start / Safe to remove if you don't want this generated section. -->

## Library documentation

Before writing or changing code, search the documentation for relevant installed libraries. Prefer their classes, functions, and methods when they fit the task. If you find a missing feature or a bug, tell the user and offer to open a GitHub issue in the library’s repository.

- [@nshiab/simple-data-analysis](../docs/simple-data-analysis/llms.txt)
- [@observablehq/plot](../docs/observable-plot/llms.txt)

## SDA methods

Look up methods by what they do. For example, [getRowCount()](../docs/simple-data-analysis/docs/classes/SimpleTable/getRowCount.md) returns the number of rows (`await table.getRowCount()`). Check each method’s signature, options, and return type on its Markdown page in `SimpleDB/` or `SimpleTable/` under `../docs/simple-data-analysis/docs/classes/`.

- **Preview rows in the terminal.** [log()](../docs/simple-data-analysis/docs/classes/SimpleTable/log.md) shows the first 10 rows by default (`await table.log()`). Pass a number to show fewer or more, as in `await table.log(3)`.
- **Retrieve rows in JavaScript.** Set a limit for small reads with [getData()](../docs/simple-data-analysis/docs/classes/SimpleTable/getData.md), as in `await table.getData({ limit: 3 })`. An unbounded read can load the entire table into memory.
- **Run a chain.** Transformation methods such as [filter()](../docs/simple-data-analysis/docs/classes/SimpleTable/filter.md) queue work synchronously. Await an asynchronous method such as `log()` at the end to run the queued work. For example, `await table.filter(condition).log(3)` filters the table and displays up to three of the remaining rows.
- **Use custom SQL as a last resort.** To get rows back from [customQuery()](../docs/simple-data-analysis/docs/classes/SimpleDB/customQuery.md), use `await sdb.customQuery(sql, { returnData: true })`. Explain the gap in the library’s methods to the user and offer to open a GitHub issue in the library’s repository.

## Profile a dataset

Use [loadData()](../docs/simple-data-analysis/docs/classes/SimpleTable/loadData.md) for tabular files and [loadGeoData()](../docs/simple-data-analysis/docs/classes/SimpleTable/loadGeoData.md) for geospatial files. Preview a few rows with [log()](../docs/simple-data-analysis/docs/classes/SimpleTable/log.md).

Start with [logDescription()](../docs/simple-data-analysis/docs/classes/SimpleTable/logDescription.md) (`await table.logDescription()`) for the table size, column types, and missing and distinct value counts. Use [summarize()](../docs/simple-data-analysis/docs/classes/SimpleTable/summarize.md) with `await table.summarize({ columns: "all", outputTable: true }).log("all")` to see each column’s available statistics and ranges while keeping the original table available.

Check the data dictionary for units, allowed category codes and their meanings, and any codes for missing or suppressed values. Use [getRowCount()](../docs/simple-data-analysis/docs/classes/SimpleTable/getRowCount.md) with `conditions` to count rows that break documented rules, such as dates outside the reporting period.

- **Duplicates and keys.** Compare the original row count with the count after [removeDuplicates()](../docs/simple-data-analysis/docs/classes/SimpleTable/removeDuplicates.md) on a scratch table. If one or more columns should identify each record, group by those columns with `summarize({ by: key })` and check for groups with more than one row.
- **Distributions.** Preview categorical values with a limited [logUniques()](../docs/simple-data-analysis/docs/classes/SimpleTable/logUniques.md) call, such as `await table.logUniques("columnA", 10)`. Use `summarize({ by: column })` for category counts. For numeric columns, check percentiles with [getQuantile()](../docs/simple-data-analysis/docs/classes/SimpleTable/getQuantile.md) or use [bins()](../docs/simple-data-analysis/docs/classes/SimpleTable/bins.md) and summarize the counts by interval.
- **Coverage.** Check which time periods, places, and groups are represented. Look for gaps and check whether missing values are concentrated in particular periods or groups with `summarize({ by: group, columns: column, stats: ["count", "countNull"] })`.

<!-- setup-data-project:guide-sda-tips:end / End of generated section. -->
