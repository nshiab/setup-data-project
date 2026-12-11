# Website

<!-- setup-data-project:guide-website:start / Safe to remove if you don't want this generated section. -->

Base the website’s copy on the content of `methodology/methodology.md`. If the website needs an indicator, calculation, or finding the document doesn’t cover, discuss it with the user and follow the [Presentation guide](presentation.md) for revisiting Questions or Analysis.

## Layout and approval

Propose a short outline and get the user’s approval before building. Default to one page unless the user requests or approves multiple pages. Ask about open choices such as which findings to feature and how to organize them. When a map would help, ask during outline review whether readers need a static or interactive map. When a chart would benefit from interactivity, ask whether the user wants controls such as buttons or filters.

Suggest this top-to-bottom layout to the user, adapting it to the project. Treat **Summary of findings** and **Data preparation** as optional and include them only when the corresponding sections exist in `methodology/methodology.md`.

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
5. **Footer:** On each page, write “Project set up with the [setup-data-project skill](https://github.com/nshiab/setup-data-project).” If the analysis used `@nshiab/simple-data-analysis`, add “Data processed and analyzed with the [simple-data-analysis TypeScript library](https://github.com/nshiab/simple-data-analysis).”

Write concise, accurate copy in plain language for a general audience, including chart labels and captions. Explain unfamiliar terms. Keep the website simple and include only the components needed to fulfill the user’s request.

## Build and preview

Read [SDA tips](sda-tips.md) before writing or changing site code.

After the user approves the layout, use `src/site/` and create an initial `index.html` at its root. Keep required assets in the site folder and use relative URLs. Use HTML, CSS, and vanilla JavaScript with classic script tags unless the user specifies a different stack. Put authored JavaScript in separate files so the site checks can lint and type-check it.

In `package.json`, add a script that runs `npm run sda:preview`. Use `sda:dash` for a dashboard, `sda:interactive` for a standalone interactive visualization, or `sda:web` for other web pages. If the suggested alias already runs a different command, ask the user how to proceed before changing it.

Before building out the page, run the preview alias. Open the preview and share its URL and the alias command with the user right away. Tell them the page refreshes as site files change so they can follow along. The preview serves and watches only the site folder. Keep it running while you work.

When the site needs data, create a dedicated helper in `sda/helpers/` to write only the required data to a file named exactly `data.js` at the site root (by default, `src/site/data.js`). The site checks skip formatting and linting `data.js` and use its JavaScript to infer the data shape. Write the data as a top-level declaration such as `const siteData = { totals: [1, 2] };`. The site checks skip the site’s `vendor/` folder. Call the helper from `sda/main.ts` so each analysis run updates the site data. In `index.html`, load `data.js` with a relative script URL before the JavaScript that uses it. This lets recipients unzip the site and double-click `index.html` to open it without running a local server.

Load copied libraries before the scripts that use them. In your JavaScript, read third-party browser globals with `Reflect.get(globalThis, "Plot")` or `Reflect.get(globalThis, "d3")`.

Render web charts in JavaScript from the analysis results in `data.js`. Add web dependencies only when the user explicitly requests them. For charts, use the installed Observable Plot or its D3 dependency unless the user explicitly requests a different library.

When using Plot or D3, copy the required browser bundles into the site’s `vendor/` folder. Use `dist/plot.umd.min.js` from `@observablehq/plot` for Plot and `dist/d3.min.js` from `d3` for D3. If D3 is nested, look in Plot's `node_modules/`. Use relative script URLs and load D3 before Plot when using Plot.

Make web charts responsive to the width of their container. With Observable Plot, render at the container’s measured width and replace the chart in place when that width changes. Make web data tables sortable by column. Activating a column header again reverses the sort order. Show which column is sorted and in which direction.

## Interactive maps

Approval of an interactive map covers using MapLibre GL JS and OpenFreeMap as an exception to the web dependency and local asset defaults. Briefly tell the user which map library and basemap the site will use and that they load over the internet.

When adding MapLibre, run `npm view maplibre-gl@latest version` and substitute the returned version for `VERSION` in both UNPKG URLs. Load the stylesheet from `https://unpkg.com/maplibre-gl@VERSION/dist/maplibre-gl.css`. In an external classic script such as `map.js`, create a `URL` for `https://unpkg.com/maplibre-gl@VERSION/dist/maplibre-gl.mjs`. Within an async function, load `Map` with `await import(moduleUrl.href)`. MapLibre loads its worker automatically. Use `https://tiles.openfreemap.org/styles/liberty` as the basemap style and keep its built-in attribution visible. Load `data.js` before the map script and pass the project's geographic data directly as a GeoJSON source. Consult the [MapLibre GL JS API reference](https://maplibre.org/maplibre-gl-js/docs/API/) as needed.

## Verification

Run `npm run sda:site:check` before handing off the site. Run `npm run sda:site:fix` to format files and apply automatic lint fixes, then resolve remaining diagnostics and rerun the check. If the preview uses a custom site directory, pass the same `--dir` to both site commands.

For the default site in `src/site/`, the first check or fix creates `src/jsconfig.json` and later runs reuse it. The config lives outside the site folder. A different site directory uses a temporary browser config.

Use the browser preview to check the finished website and its interactions. Leave download buttons unclicked during browser checks to avoid opening a save dialog. Check the download handler and the data it prepares directly.

Before handing off the website, run the [Presentation checks](presentation.md#verification) for findings, citations, and any analysis code that changed. When adding automated web tests at the user's request or to cover complex behavior, create `src/test/` and add a matching `package.json` script such as `sda:dash:test` that runs only the web tests using the project's test runner.

<!-- setup-data-project:guide-website:end / End of generated section. -->
