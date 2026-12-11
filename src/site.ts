#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, delimiter, dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { defaultSiteDirectory } from "./helpers/siteDirectory.ts";

const generatedDataFile = "data.js";
const ignoredDirectories = ["vendor", "node_modules"];
const siteFolder = basename(defaultSiteDirectory);

function writeBrowserConfig(directory: string) {
  const config = {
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
    include: [siteFolder],
    exclude: ignoredDirectories.map((name) => `${siteFolder}/${name}`),
  };
  try {
    writeFileSync(join(directory, "jsconfig.json"), JSON.stringify(config, null, 2) + "\n", {
      flag: "wx",
    });
  } catch (error: unknown) {
    if (!(error instanceof Error && "code" in error && error.code === "EEXIST")) throw error;
  }
}

function lintCustomSite(
  root: string,
  lintSite: (cwd: string, site: string, config?: string) => boolean,
) {
  const temp = mkdtempSync(join(tmpdir(), "sda-site-"));
  try {
    const lintConfig = join(temp, "oxlintrc.json");
    writeFileSync(lintConfig, JSON.stringify({ env: { browser: true } }));
    // Put each custom site in its own browser project to keep classic-script globals separate.
    symlinkSync(root, join(temp, siteFolder), process.platform === "win32" ? "junction" : "dir");
    writeBrowserConfig(temp);
    return lintSite(temp, siteFolder, lintConfig);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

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
  const binary = (packageJson: string, file: string) => join(dirname(packageJson), "bin", file);
  const lint = binary(projectRequire.resolve("oxlint/package.json"), "oxlint");
  const format = binary(projectRequire.resolve("oxfmt/package.json"), "oxfmt");

  const toolPath = [resolve("node_modules", ".bin"), process.env.PATH]
    .filter(Boolean)
    .join(delimiter);
  const ignorePatterns = [generatedDataFile, ...ignoredDirectories.map((name) => `${name}/**`)];
  const run = (executable: string, args: string[], cwd: string) => {
    const result = spawnSync(process.execPath, [executable, ...args], {
      cwd,
      env: { ...process.env, PATH: toolPath },
      stdio: "inherit",
    });
    if (result.error) throw result.error;
    return result.status === 0;
  };
  const lintSite = (cwd: string, site: string, config?: string) =>
    run(
      lint,
      [
        ...(config ? ["--config", config] : []),
        "--type-aware",
        "--type-check",
        "--deny-warnings",
        "--no-error-on-unmatched-pattern",
        ...ignorePatterns.flatMap((pattern) => ["--ignore-pattern", `/${site}/${pattern}`]),
        ...(values.fix ? ["--fix"] : []),
        site,
      ],
      cwd,
    );

  console.log(`${values.fix ? "Fixing and checking" : "Checking"} website files in ${directory}`);
  let linted: boolean;
  if (resolve(directory) === resolve(defaultSiteDirectory)) {
    writeBrowserConfig(dirname(defaultSiteDirectory));
    linted = lintSite(process.cwd(), defaultSiteDirectory);
  } else {
    linted = lintCustomSite(root, lintSite);
  }
  const formatted = run(
    format,
    [
      values.fix ? "--write" : "--check",
      "--no-error-on-unmatched-pattern",
      ".",
      ...ignorePatterns.map((pattern) => `!/${pattern}`),
    ],
    root,
  );
  if (!linted || !formatted) process.exitCode = 1;
}

try {
  main();
} catch (error: unknown) {
  console.error(`Site check failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
