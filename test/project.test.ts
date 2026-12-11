import { expect, test, vi } from "vite-plus/test";
import { log } from "@clack/prompts";
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ProjectManifest } from "../src/helpers/projectManifest.ts";
import { getProjectTasks } from "../src/helpers/getProjectTasks.ts";
import { getRuntime } from "../src/helpers/getRuntime.ts";
import { getInstalledPackageVersions } from "../src/helpers/getInstalledPackageVersions.ts";
import { parseArguments } from "../src/helpers/parseArguments.ts";
import { createFolderStructure } from "../src/helpers/createFolderStructure.ts";
import { ensureEnvFile } from "../src/helpers/ensureEnvFile.ts";
import { ensureGitignore } from "../src/helpers/ensureGitignore.ts";
import { ensureAgents } from "../src/helpers/ensureAgents.ts";
import { ensureReadme } from "../src/helpers/ensureReadme.ts";
import { ensureVscode } from "../src/helpers/ensureVscode.ts";
import { temporaryProject } from "./helpers/utils.ts";
temporaryProject();
test("new VS Code files pass the default formatter without fixes", () => {
  writeFileSync("package.json", '{"name":"editor-config-check","type":"module"}');
  ensureVscode();
  const fmt = fileURLToPath(new URL("../node_modules/oxfmt/bin/oxfmt", import.meta.url));
  expect(() =>
    execFileSync(process.execPath, [fmt, "--check", ".vscode"], { stdio: "pipe" }),
  ).not.toThrow();
});
test("VS Code setup preserves existing JSONC settings while adding missing recommendations", () => {
  mkdirSync(".vscode");
  const settings = '{\n  // My editor preferences\n  "editor.wordWrap": "off",\n}\n';
  writeFileSync(".vscode/settings.json", settings);
  ensureVscode();
  expect(readFileSync(".vscode/settings.json", "utf8")).toBe(settings);
  expect(JSON.parse(readFileSync(".vscode/extensions.json", "utf8"))).toEqual({
    recommendations: ["oxc.oxc-vscode"],
  });
  const extensions = '{"recommendations":["my.extension"]}';
  writeFileSync(".vscode/extensions.json", extensions);
  ensureVscode();
  expect(readFileSync(".vscode/extensions.json", "utf8")).toBe(extensions);
});
test("Bun wins over Node compatibility version", () => {
  expect(getRuntime({ bun: "1.3.0", node: "24.0.0" })).toBe("bun");
  expect(getRuntime({ node: "24.21.0" })).toBe("node");
});
test("flags preserve noninteractive selection and isolate docs-only", () => {
  expect(parseArguments([]).packages).toEqual([]);
  expect(parseArguments(["--sda-core", "--format", "--geo", "--format"]).packages).toEqual([
    "@nshiab/simple-data-analysis-core",
    "@nshiab/journalism-format",
    "@nshiab/journalism-geo",
  ]);
  expect(parseArguments(["--docs"]).docs).toBe(true);
  expect(parseArguments(["--sda", "--sda-core"]).packages).toHaveLength(2);
  expect(() => parseArguments(["--docs", "--sda"])).toThrow();
  expect(() => parseArguments(["--geo", "--docs"])).toThrow();
  expect(() => parseArguments(["--runtime", "bun"])).toThrow();
});
test("opening manifests is read-only and setup preserves scripts and versions", () => {
  const fresh = ProjectManifest.open();
  expect(existsSync("package.json")).toBe(false);
  fresh.updateTasks(getProjectTasks("node"));
  const freshConfig = JSON.parse(readFileSync("package.json", "utf8")) as {
    scripts: Record<string, string>;
  };
  expect(Object.keys(freshConfig.scripts)).toEqual([
    "sda",
    "sda:watch",
    "sda:status",
    "sda:test",
    "sda:test:watch",
    "sda:clean",
    "sda:fix",
    "sda:docs",
    "sda:preview",
    "sda:site:check",
    "sda:site:fix",
  ]);
  writeFileSync(
    "package.json",
    JSON.stringify({
      type: "module",
      scripts: { test: "custom-test", sda: "custom-run", fix: "custom-fix" },
      dependencies: { "@nshiab/journalism-format": "~1.1.0" },
    }),
  );
  const manifest = ProjectManifest.open();
  manifest.updateTasks(getProjectTasks("node"));
  const text = readFileSync("package.json", "utf8");
  expect(text).toContain("custom-test");
  expect(text).toContain("custom-run");
  expect(text).toContain('"fix": "custom-fix"');
  expect(text).toContain('"sda:fix": "oxfmt --write sda');
  expect(manifest.getInstalledPackageSpecifiers()["@nshiab/journalism-format"]).toBe("~1.1.0");
  manifest.reload();
  expect(manifest.getInstalledPackages()).toEqual(["@nshiab/journalism-format"]);
});
test("documentation versions come from installed packages, not requested ranges or stale locks", () => {
  mkdirSync("node_modules/@nshiab/journalism-format", { recursive: true });
  writeFileSync("node_modules/@nshiab/journalism-format/package.json", '{"version":"1.1.14"}');
  writeFileSync(
    "package-lock.json",
    '{"packages":{"node_modules/@nshiab/journalism-format":{"version":"1.1.1"}}}',
  );
  expect(
    getInstalledPackageVersions({
      "@nshiab/journalism-format": "^1.1.0",
      "@nshiab/journalism-ai": "3.0.6",
    }),
  ).toEqual({ "@nshiab/journalism-format": "1.1.14" });
});

test.each(["simple-data-analysis", "simple-data-analysis-core"])(
  "generated SDA tips link to the installed %s documentation",
  (library) => {
    ensureAgents("node", [`@nshiab/${library}`]);

    const instructions = readFileSync("AGENTS.md", "utf8");
    expect(instructions).not.toContain("agent-guides/sda-tips.md");
    expect(instructions).not.toContain("llms.txt");
    expect(instructions).not.toContain("`await table.getRowCount()`");
    const localDocs = readFileSync("agent-guides/sda-tips.md", "utf8");
    const classes = `docs/${library}/docs/classes`;
    expect(localDocs).toContain("# SDA tips");
    expect(localDocs).toContain("## Library documentation");
    expect(localDocs).toContain(`[@nshiab/${library}](../docs/${library}/llms.txt)`);
    expect(localDocs).toContain(`\`../${classes}/\``);
    expect(localDocs).toContain("`SimpleDB/` or `SimpleTable/`");
    expect(localDocs).toContain(`[getRowCount()](../${classes}/SimpleTable/getRowCount.md)`);
    expect(localDocs).toContain(`[customQuery()](../${classes}/SimpleDB/customQuery.md)`);
    expect(localDocs).toContain("`await table.getRowCount()`");
    expect(localDocs).toContain("shows the first 10 rows by default (`await table.log()`)");
    expect(localDocs).toContain("`await table.log(3)`");
    expect(localDocs).toContain("`await table.getData({ limit: 3 })`");
    expect(localDocs).toContain("`await sdb.customQuery(sql, { returnData: true })`");
    expect(localDocs).toContain("`await table.filter(condition).log(3)`");

    const intake = readFileSync("agent-guides/data-intake.md", "utf8");
    const methodology = readFileSync("agent-guides/methodology.md", "utf8");
    const processing = readFileSync("agent-guides/data-processing.md", "utf8");
    const presentation = readFileSync("agent-guides/presentation.md", "utf8");
    expect(methodology).toContain("[SDA tips](sda-tips.md)");
    expect(processing).toContain("[SDA tips](sda-tips.md)");
    expect(intake).toContain("[SDA tips](sda-tips.md)");
    expect(intake).toContain(`[loadData()](../${classes}/SimpleTable/loadData.md)`);
    expect(intake).toContain(`[loadGeoData()](../${classes}/SimpleTable/loadGeoData.md)`);
    expect(methodology).toContain(
      `[logDescription()](../${classes}/SimpleTable/logDescription.md)`,
    );
    expect(methodology).toContain("`await table.logDescription()`");
    expect(methodology).toContain(`[summarize()](../${classes}/SimpleTable/summarize.md)`);
    expect(methodology).toContain(
      '`await table.summarize({ columns: "all", outputTable: true }).log("all")`',
    );
    expect(methodology).toContain(
      `[getColumnCount()](../${classes}/SimpleTable/getColumnCount.md)`,
    );
    expect(methodology).toContain('`await table.logUniques("columnA")`');
    expect(methodology).toContain('`await table.logUniques(["columnA", "columnB"], 10)`');
    expect(methodology).toContain('`await table.getUniques("columnA")`');
    expect(methodology).toContain(`[bins()](../${classes}/SimpleTable/bins.md)`);
    expect(methodology).toContain('`summarize({ by: ["binStart", "binEnd"] })`');
    expect(methodology).toContain("Start each check with the original input rows.");
    expect(methodology).toContain("`await table.removeDuplicates().getRowCount()`");
    expect(methodology).toContain('`filter("count > 1")`');
    expect(methodology).toContain("**Coverage.**");
    expect(methodology).toContain("When source documentation is available");
    expect(processing).not.toContain("removeDuplicates()");
    expect(processing).toContain("`getRowCount({ conditions })`");
    expect(processing).toContain(`[close()](../${classes}/SimpleDB/close.md)`);
    expect(processing).toContain(`[writeGeoData()](../${classes}/SimpleTable/writeGeoData.md)`);
    expect(presentation).toContain(`[log()](../${classes}/SimpleTable/log.md)`);
  },
);

test("projects with other documented libraries link to them from Data processing", () => {
  ensureAgents("node", ["@nshiab/journalism-format", "@observablehq/plot"]);

  expect(existsSync("agent-guides/sda-tips.md")).toBe(false);
  expect(readFileSync("AGENTS.md", "utf8")).not.toContain("llms.txt");
  const processing = readFileSync("agent-guides/data-processing.md", "utf8");
  expect(processing).toContain("## Library documentation");
  expect(processing).toContain("[@nshiab/journalism-format](../docs/journalism-format/llms.txt)");
  expect(processing).toContain("[@observablehq/plot](../docs/observable-plot/llms.txt)");
  for (const guide of ["data-intake", "methodology", "website"]) {
    expect(readFileSync(`agent-guides/${guide}.md`, "utf8")).toContain(
      "[Library documentation](data-processing.md#library-documentation)",
    );
  }
});

test("SDA and investigative projects share general rules and use their own workflow stages", () => {
  const libraries = ["@nshiab/simple-data-analysis", "@observablehq/plot"];
  mkdirSync("standard");
  mkdirSync("investigation");
  ensureAgents("node", libraries, { directory: "standard" });
  ensureAgents("node", libraries, { directory: "investigation", investigative: true });

  const standard = readFileSync("standard/AGENTS.md", "utf8");
  const investigation = readFileSync("investigation/AGENTS.md", "utf8");
  const standardRules = standard.split("\n## Workflow\n")[0];
  const investigativeRules = investigation.split("\n## Workflow\n")[0];
  expect(investigativeRules).toContain(
    "Use **Sources:**, **Questions:**, **Analysis:**, or **Presentation:**.",
  );
  expect(
    investigativeRules
      .replace("**Sources:**", "**Data intake:**")
      .replace("**Questions:**", "**Methodology:**")
      .replaceAll("**Analysis:**", "**Data processing:**"),
  ).toBe(standardRules);
  expect(standard).toContain("1. [Data intake](agent-guides/data-intake.md)");
  expect(existsSync("standard/agent-guides/data-intake.md")).toBe(true);
  expect(standard).not.toContain("](agent-guides/investigative.md)");
  expect(standard).not.toContain("](agent-guides/evidence-intake.md)");
  expect(existsSync("standard/agent-guides/evidence-intake.md")).toBe(false);
  expect(existsSync("standard/agent-guides/sources.md")).toBe(false);
  expect(investigation).toContain("1. [Sources](agent-guides/sources.md)");
  expect(investigation).toContain("2. [Questions](agent-guides/questions.md)");
  expect(investigation).toContain("3. [Analysis](agent-guides/analysis.md)");
  expect(investigation).toContain("4. [Presentation](agent-guides/presentation.md)");
  expect(investigation).not.toContain("](agent-guides/investigative.md)");
  expect(investigation).not.toContain("](agent-guides/evidence-intake.md)");
  expect(investigation).not.toContain("](agent-guides/data-intake.md)");
  expect(existsSync("investigation/agent-guides/data-intake.md")).toBe(true);
  expect(existsSync("investigation/agent-guides/methodology.md")).toBe(false);
  expect(readFileSync("standard/agent-guides/sda-tips.md", "utf8")).not.toContain(
    "## Profile a dataset",
  );
  expect(readFileSync("investigation/agent-guides/sda-tips.md", "utf8")).toContain(
    "## Profile a dataset",
  );
  expect(readFileSync("investigation/agent-guides/data-intake.md", "utf8")).toContain(
    "](sda-tips.md#profile-a-dataset)",
  );
});

test.each(["node", "bun"] as const)(
  "new %s projects get a short AGENTS.md with linked stage guides",
  (runtime) => {
    ensureAgents(runtime);

    const run = runtime === "bun" ? "bun run" : "npm run";
    const instructions = readFileSync("AGENTS.md", "utf8");
    expect(Buffer.byteLength(instructions)).toBeLessThan(20_000);
    expect(instructions).toContain(`${run} sda:status`);
    expect(instructions).toContain("1. [Data intake](agent-guides/data-intake.md)");
    expect(instructions).toContain("[Methodology](agent-guides/methodology.md)");
    expect(instructions).toContain("[Data processing](agent-guides/data-processing.md)");
    expect(instructions).toContain("[Presentation](agent-guides/presentation.md)");
    expect(instructions).not.toContain("agent-guides/investigative.md");
    expect(existsSync("agent-guides/investigative.md")).toBe(false);
    expect(instructions).not.toContain("agent-guides/sda-tips.md");
    expect(existsSync("agent-guides/sda-tips.md")).toBe(false);
    expect(instructions).not.toContain(`${run} sda:test`);

    const methodology = readFileSync("agent-guides/methodology.md", "utf8");
    const processing = readFileSync("agent-guides/data-processing.md", "utf8");
    const presentation = readFileSync("agent-guides/presentation.md", "utf8");
    const website = readFileSync("agent-guides/website.md", "utf8");
    expect(methodology).toContain("## Data checks");
    expect(methodology).toContain("[Data processing guide](data-processing.md)");
    expect(methodology).not.toContain("sda-tips.md");
    expect(methodology).not.toContain("loadGeoData()");
    expect(methodology).not.toContain("`await table.logDescription()`");
    expect(processing).toContain("[Presentation guide](presentation.md)");
    expect(processing).not.toContain("sda-tips.md");
    expect(processing).not.toContain("writeGeoData()");
    expect(processing).toContain(`${run} sda:test`);
    expect(presentation).toContain("[Website guide](website.md)");
    expect(presentation).not.toContain("MapLibre");
    expect(website).toContain(`${run} sda:preview`);
    expect(website).toContain("[Presentation checks](presentation.md#verification)");
  },
);

test("setup restores a missing guide when AGENTS.md is already up to date", () => {
  const libraries = ["@nshiab/simple-data-analysis"];
  ensureAgents("node", libraries);
  unlinkSync("agent-guides/data-intake.md");
  unlinkSync("agent-guides/methodology.md");
  unlinkSync("agent-guides/sda-tips.md");
  ensureAgents("node", libraries);
  expect(existsSync("agent-guides/data-intake.md")).toBe(true);
  expect(existsSync("agent-guides/methodology.md")).toBe(true);
  expect(existsSync("agent-guides/sda-tips.md")).toBe(true);
});

test("setup leaves guides alone when AGENTS.md is unmanaged", () => {
  writeFileSync("AGENTS.md", "Custom agent instructions");
  ensureAgents("node");
  expect(existsSync("agent-guides")).toBe(false);
});

test("reruns preserve source, .env and unmanaged documentation while updating managed commands", () => {
  createFolderStructure(["@nshiab/simple-data-analysis-core"]);
  expect(readFileSync("sda/main.ts", "utf8")).toContain("await sdb.close()");
  for (const path of ["sda/helpers", "sda/data", "sda/output"]) expect(existsSync(path)).toBe(true);
  expect(existsSync("sda/tests")).toBe(false);
  writeFileSync("sda/main.ts", "// custom analysis");
  writeFileSync(".env", "SECRET=preserved");
  ensureEnvFile();
  createFolderStructure([]);
  ensureGitignore();
  ensureReadme("node", ["@nshiab/simple-data-analysis-core"]);
  ensureAgents("node", ["@nshiab/simple-data-analysis-core"]);
  const readme = readFileSync("README.md", "utf8");
  const agents = readFileSync("AGENTS.md", "utf8");
  const processingPath = "agent-guides/data-processing.md";
  const methodologyPath = "agent-guides/methodology.md";
  expect(readme).toContain("check formatting, lint, and TypeScript types");
  expect(readme).toContain("TypeScript types under sda/, then run its tests");
  expect(readme).not.toContain("npm run test");
  writeFileSync("README.md", `Custom intro\n${readme}\nCustom footer`);
  writeFileSync("AGENTS.md", `Custom policy\n${agents}`);
  writeFileSync(processingPath, `Custom analysis policy\n${readFileSync(processingPath, "utf8")}`);
  writeFileSync(methodologyPath, "Entirely custom methodology guide");
  ensureReadme("bun", ["@nshiab/simple-data-analysis-core"]);
  ensureAgents("bun", ["@nshiab/simple-data-analysis-core", "@observablehq/plot"]);
  expect(readFileSync("README.md", "utf8")).toContain("Custom footer");
  expect(readFileSync("README.md", "utf8")).toContain("bun run sda:docs");
  expect(readFileSync("README.md", "utf8")).toContain("bun run sda:test:watch");
  expect(readFileSync("README.md", "utf8")).not.toContain("npm run sda:docs");
  expect(readFileSync("AGENTS.md", "utf8")).toContain("Custom policy");
  const processing = readFileSync(processingPath, "utf8");
  expect(processing).toContain("Custom analysis policy");
  expect(processing).toContain("bun run sda:test");
  expect(processing).toContain("Prefer the runtime's built-in test runner.");
  expect(processing).not.toContain("vite-plus/test");
  expect(readFileSync(methodologyPath, "utf8")).toBe("Entirely custom methodology guide");
  const localDocs = readFileSync("agent-guides/sda-tips.md", "utf8");
  expect(localDocs).toContain("../docs/simple-data-analysis-core/llms.txt");
  expect(localDocs).toContain("../docs/observable-plot/llms.txt");
  expect(readFileSync(".gitignore", "utf8")).toContain("docs/");
  expect(readFileSync(".env", "utf8")).toBe("SECRET=preserved");
  expect(readFileSync("sda/main.ts", "utf8")).toBe("// custom analysis");
  writeFileSync("README.md", "Entirely custom README");
  ensureReadme("node");
  expect(readFileSync("README.md", "utf8")).toBe("Entirely custom README");
  writeFileSync("AGENTS.md", "Entirely custom agent instructions");
  ensureAgents("node");
  expect(readFileSync("AGENTS.md", "utf8")).toBe("Entirely custom agent instructions");
});

for (const file of ["README.md", "AGENTS.md"]) {
  test.each(["changed", "removed"])(
    `${file} updates when marker explanations are %s`,
    (explanation) => {
      const name = file === "README.md" ? "libraries" : "agents";
      const start =
        explanation === "changed" ? " / Safe to remove if you don't want this section." : "";
      const end = explanation === "changed" ? " / Custom end explanation." : "";
      writeFileSync(
        file,
        `Custom intro\n<!-- setup-data-project:${name}:start${start} -->\nOld content\n<!-- setup-data-project:${name}:end${end} -->\nCustom footer\n`,
      );
      if (file === "README.md") ensureReadme("bun");
      else ensureAgents("bun");
      const updated = readFileSync(file, "utf8");
      expect(updated).toMatch(/^Custom intro\n/);
      expect(updated).toMatch(/\nCustom footer\n$/);
      expect(updated).toContain("bun run sda:status");
      expect(updated).toContain("Safe to remove if you don't want this generated section.");
      expect(updated).not.toContain("Old content");
      expect(updated).not.toContain("Custom end explanation.");
    },
  );

  test.each(["start", "end", "both"])(
    `${file} updates silently opt out when %s markers are removed`,
    (missing) => {
      const name = file === "README.md" ? "libraries" : "agents";
      const generate = (runtime: "node" | "bun") =>
        file === "README.md" ? ensureReadme(runtime) : ensureAgents(runtime);
      generate("node");
      const generated = readFileSync(file, "utf8");
      expect(generated).toContain("Safe to remove if you don't want this generated section.");
      expect(generated).not.toContain("Do not remove");
      const custom =
        generated
          .split("\n")
          .filter((line) => {
            if (missing === "both") return !line.includes(`setup-data-project:${name}:`);
            return !line.includes(`setup-data-project:${name}:${missing}`);
          })
          .join("\n") + "\nMy own instructions.\n";
      writeFileSync(file, custom);
      const warn = vi.spyOn(log, "warn").mockImplementation(() => {});
      generate("bun");
      expect(readFileSync(file, "utf8")).toBe(custom);
      expect(warn).not.toHaveBeenCalled();
    },
  );
}

test("malformed manifests fail before writing", () => {
  writeFileSync("package.json", "{broken");
  expect(() => ProjectManifest.open()).toThrow();
  expect(readFileSync("package.json", "utf8")).toBe("{broken");
  writeFileSync("package.json", "[]");
  expect(() => ProjectManifest.open()).toThrow("JSON object");
});

test("initial npm manifests get an ESM default while explicit CommonJS is rejected without writes", () => {
  writeFileSync("package.json", '{"name":"analysis","private":true}');
  ProjectManifest.open().updateTasks(getProjectTasks("node"));
  expect(readFileSync("package.json", "utf8")).toContain('"type": "module"');
  writeFileSync("package.json", '{"type":"commonjs"}');
  expect(() => ProjectManifest.open().updateTasks(getProjectTasks("node"))).toThrow("ESM project");
  expect(readFileSync("package.json", "utf8")).toBe('{"type":"commonjs"}');
});
