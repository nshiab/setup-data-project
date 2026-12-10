#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { defaultSiteDirectory } from "./helpers/siteDirectory.ts";

const ignoredFiles = ["data.js", "d3.min.js", "plot.umd.min.js"];
const ignoredDirectories = ["vendor", "node_modules"];

function main() {
  const { values } = parseArgs({
    options: {
      dir: { type: "string", default: defaultSiteDirectory },
      fix: { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) {
    console.log(
      `Usage: sda-site [--dir <path>] [--fix]\nCheck formatting, lint, and browser types under ${defaultSiteDirectory}/ by default. Use --fix to apply automatic fixes.`,
    );
    return;
  }
  const directory = values.dir;
  if (!statSync(directory, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(
      `Expected a site directory at "${directory}". Create it with an index.html page first.`,
    );
  }

  const root = realpathSync(directory);
  const projectRequire = createRequire(resolve("package.json"));
  const packageRequire = createRequire(import.meta.url);
  const binary = (packageJson: string, file: string) => join(dirname(packageJson), "bin", file);
  const lint = binary(projectRequire.resolve("oxlint/package.json"), "oxlint");
  const format = binary(projectRequire.resolve("oxfmt/package.json"), "oxfmt");
  const tsc = binary(packageRequire.resolve("typescript/package.json"), "tsc");

  const temp = mkdtempSync(join(tmpdir(), "sda-site-"));
  try {
    const lintConfig = join(temp, "oxlintrc.json");
    writeFileSync(lintConfig, JSON.stringify({ env: { browser: true } }));
    const typeConfig = join(temp, "tsconfig.json");
    const site = root.split(sep).join("/");
    // HTML-only sites still have a valid TypeScript project.
    writeFileSync(join(temp, "site.d.ts"), "");
    writeFileSync(
      typeConfig,
      JSON.stringify({
        compilerOptions: {
          allowJs: true,
          checkJs: true,
          lib: ["ES2023", "DOM", "DOM.Iterable"],
          module: "ESNext",
          moduleResolution: "Bundler",
          moduleDetection: "legacy",
          noEmit: true,
          skipLibCheck: true,
          strict: true,
          target: "ES2023",
          types: [],
        },
        files: ["site.d.ts"],
        include: [site],
        exclude: [...ignoredFiles, ...ignoredDirectories].map((file) => `${site}/${file}`),
      }),
    );

    const ignorePatterns = [
      ...ignoredFiles.map((file) => `/${file}`),
      ...ignoredDirectories.map((name) => `/${name}/**`),
    ];
    const run = (executable: string, args: string[]) => {
      const result = spawnSync(process.execPath, [executable, ...args], {
        cwd: root,
        stdio: "inherit",
      });
      if (result.error) throw result.error;
      return result.status === 0;
    };

    console.log(`${values.fix ? "Fixing and checking" : "Checking"} website files in ${directory}`);
    const linted = run(lint, [
      "--config",
      lintConfig,
      "--deny-warnings",
      "--no-error-on-unmatched-pattern",
      ...ignorePatterns.flatMap((pattern) => ["--ignore-pattern", pattern]),
      ...(values.fix ? ["--fix"] : []),
      ".",
    ]);
    const formatted = run(format, [
      values.fix ? "--write" : "--check",
      "--no-error-on-unmatched-pattern",
      ".",
      ...ignorePatterns.map((pattern) => `!${pattern}`),
    ]);
    const typed = run(tsc, ["--project", typeConfig]);
    if (!linted || !formatted || !typed) process.exitCode = 1;
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

try {
  main();
} catch (error: unknown) {
  console.error(`Site check failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
