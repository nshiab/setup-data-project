import { expect, test, vi } from "vite-plus/test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { scaffoldProject } from "../src/scaffoldProject.ts";
import { temporaryProject } from "./helpers/utils.ts";

temporaryProject();

test("a host can scaffold an investigation at its destination with its own dependencies", () => {
  const cwd = process.cwd();
  const destination = join(cwd, "worker", "investigation");
  mkdirSync(destination, { recursive: true });
  const dependencies = { "@nshiab/simple-data-analysis": "6.0.0" };
  writeFileSync(join(destination, "package.json"), JSON.stringify({ dependencies }));
  const fetch = vi.fn<typeof globalThis.fetch>();
  vi.stubGlobal("fetch", fetch);

  scaffoldProject(destination, { investigative: true, runtime: "bun" });

  expect(process.cwd()).toBe(cwd);
  expect(existsSync("package.json")).toBe(false);
  expect(fetch).not.toHaveBeenCalled();
  expect(existsSync(join(destination, "node_modules"))).toBe(false);
  expect(existsSync(join(destination, "bun.lock"))).toBe(false);
  const config: unknown = JSON.parse(readFileSync(join(destination, "package.json"), "utf8"));
  expect(config).toMatchObject({
    type: "module",
    dependencies,
    scripts: {
      sda: "bun run --bun --no-env-file sda-run sda/main.ts",
      "sda:docs": "bun run --bun --no-env-file setup-data-project --docs",
    },
  });
  expect(readFileSync(join(destination, "sda/main.ts"), "utf8")).toContain(
    'import { SimpleDB } from "@nshiab/simple-data-analysis";',
  );
  expect(readFileSync(join(destination, "sources/README.md"), "utf8")).toContain("# Source index");
  for (const path of [
    "originals",
    ".git",
    "tsconfig.json",
    ".oxfmtrc.json",
    ".vscode/settings.json",
    "AGENTS.md",
    "agent-guides/data-processing.md",
  ]) {
    expect(existsSync(join(destination, path)), path).toBe(true);
  }
});

test("an investigation created from a Git hook gets its own repository", () => {
  const destination = join(process.cwd(), "investigation");
  const hookGitDir = join(process.cwd(), "hook-repository");
  vi.stubEnv("GIT_DIR", hookGitDir);
  try {
    scaffoldProject(destination, { investigative: true });
  } finally {
    vi.unstubAllEnvs();
  }

  expect(existsSync(join(destination, ".git", "HEAD"))).toBe(true);
  expect(existsSync(hookGitDir)).toBe(false);
});

test("an investigation with custom instructions still gets its guide", () => {
  writeFileSync("AGENTS.md", "# Reporter instructions\n\nUse the project glossary.\n");

  scaffoldProject(".", { investigative: true });

  expect(readFileSync("AGENTS.md", "utf8")).toBe(
    "# Reporter instructions\n\nUse the project glossary.\n",
  );
  expect(existsSync("agent-guides/investigative.md")).toBe(true);
  expect(existsSync("agent-guides/data-processing.md")).toBe(true);
});

test("rerunning investigative setup refreshes managed guidance and keeps reporter notes", () => {
  scaffoldProject(".", { investigative: true });
  for (const path of ["AGENTS.md", "agent-guides/investigative.md"]) {
    const generated = readFileSync(path, "utf8");
    const stale = generated.replace(
      /\n\n(<!-- setup-data-project:[^\n]+:end )/,
      "\n\nOld rule.\n\n$1",
    );
    expect(stale).toContain("Old rule.");
    writeFileSync(path, `# Reporter policy\n\n${stale}\n## Reporter notes\n`);
  }

  scaffoldProject(".", { investigative: true });

  for (const path of ["AGENTS.md", "agent-guides/investigative.md"]) {
    const updated = readFileSync(path, "utf8");
    expect(updated).not.toContain("Old rule.");
    expect(updated).toMatch(/^# Reporter policy\n/);
    expect(updated).toMatch(/\n## Reporter notes\n$/);
  }
});
