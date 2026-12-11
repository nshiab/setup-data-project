import { expect, test } from "vite-plus/test";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { setupCliFixture } from "./helpers/setupCliFixture.ts";
import { temporaryProject } from "./helpers/utils.ts";
const entry = fileURLToPath(new URL("../src/main.ts", import.meta.url));
temporaryProject();
test("help exits without project files", () => {
  const help = execFileSync(process.execPath, [entry, "--help"], { encoding: "utf8" });
  expect(help).toContain("--docs");
  expect(help).toContain("--investigative");
  expect(readdirSync(".")).toEqual([]);
});
test.each(["--sda", "--investigative"])("docs-only rejects %s without writing files", (flag) => {
  expect(() =>
    execFileSync(process.execPath, [entry, flag, "--docs"], { stdio: "pipe" }),
  ).toThrow();
  expect(readdirSync(".")).toEqual([]);
});
test("docs-only leaves package files, env, source and instructions unchanged", () => {
  const files = {
    "package.json": '{"type":"commonjs","scripts":{"test":"custom"}}',
    ".env": "CUSTOM=yes",
    "README.md": "custom readme",
    "AGENTS.md": "custom policy",
    "main.ts": "// custom source",
  };
  for (const [path, content] of Object.entries(files)) writeFileSync(path, content);
  expect(execFileSync(process.execPath, [entry, "--docs"], { encoding: "utf8" })).toContain(
    "No library documentation to download.",
  );
  expect(readdirSync(".").sort()).toEqual(Object.keys(files).sort());
  for (const [path, content] of Object.entries(files))
    expect(readFileSync(path, "utf8")).toBe(content);
  writeFileSync("package.json", '{"dependencies":{"@nshiab/journalism-format":"1.1.14"}}');
  const result = spawnSync(process.execPath, [entry, "--docs"], {
    encoding: "utf8",
    timeout: 3000,
  });
  expect(result.error).toBeUndefined();
  expect(result.status).toBe(1);
  expect(result.stdout).toContain("Could not determine the installed version");
  expect(result.stdout).toContain("Documentation incomplete.");
  expect(result.stdout).not.toContain("Documentation downloaded.");
  expect(readdirSync(".").sort()).toEqual(Object.keys(files).sort());
});
test("investigative setup starts a full SDA project with local Git and ignored evidence files", async () => {
  const setup = await setupCliFixture();
  mkdirSync("investigation");
  const directory = realpathSync("investigation");
  const output = setup(directory, "--investigative");

  expect(output).toContain("You are all set");
  expect(output).not.toContain("Which libraries");
  const config: unknown = JSON.parse(readFileSync(join(directory, "package.json"), "utf8"));
  expect(config).toMatchObject({
    dependencies: { "@nshiab/simple-data-analysis": "6.0.0", "@observablehq/plot": "0.6.18" },
    scripts: {
      sda: "sda-run sda/main.ts",
      "sda:docs": "setup-data-project --docs",
    },
  });
  expect(readFileSync(join(directory, "sda/main.ts"), "utf8")).toContain(
    'import { SimpleDB } from "@nshiab/simple-data-analysis";',
  );
  const sourceIndex = readFileSync(join(directory, "sources/README.md"), "utf8");
  expect(sourceIndex).toContain("# Source index");
  expect(sourceIndex).toContain("path relative to `sda/data/`");
  expect(sourceIndex).toContain("`sources/<source-id>/summary.md`");
  expect(sourceIndex).toContain("[Data intake guide](../agent-guides/data-intake.md)");
  expect(sourceIndex).toContain("[Evidence intake guide](../agent-guides/evidence-intake.md)");
  expect(existsSync(join(directory, "sda/data"))).toBe(true);
  expect(existsSync(join(directory, "originals"))).toBe(false);
  expect(existsSync(join(directory, "evidence.duckdb"))).toBe(false);
  const instructions = readFileSync(join(directory, "AGENTS.md"), "utf8");
  expect(instructions).toContain("npm run sda:status");
  expect(instructions).not.toContain("](agent-guides/data-intake.md)");
  for (const path of [
    "agent-guides/sources.md",
    "agent-guides/questions.md",
    "agent-guides/analysis.md",
    "agent-guides/presentation.md",
  ]) {
    expect(instructions).toContain(`](${path})`);
    expect(existsSync(join(directory, path)), path).toBe(true);
  }
  expect(existsSync(join(directory, "agent-guides/sda-tips.md"))).toBe(true);
  const sources = readFileSync(join(directory, "agent-guides/sources.md"), "utf8");
  const analysis = readFileSync(join(directory, "agent-guides/analysis.md"), "utf8");
  for (const path of ["data-intake.md", "evidence-intake.md", "source-replacement.md"]) {
    expect(sources).toContain(`](${path})`);
    expect(existsSync(join(directory, "agent-guides", path)), path).toBe(true);
  }
  for (const path of ["data-processing.md", "investigative.md"]) {
    expect(analysis).toContain(`](${path})`);
    expect(existsSync(join(directory, "agent-guides", path)), path).toBe(true);
  }
  const guide = readFileSync(join(directory, "agent-guides/investigative.md"), "utf8");
  const intake = readFileSync(join(directory, "agent-guides/evidence-intake.md"), "utf8");
  expect(intake).toContain("`evidence.duckdb`");
  expect(intake).toContain("](source-replacement.md)");
  expect(intake).toContain("## Confirm corrections");
  expect(intake).toContain("git check-ignore -- <path>");
  expect(guide).toContain("contains(lower(text), 'city council')");
  expect(
    realpathSync(
      execFileSync("git", ["rev-parse", "--show-toplevel"], {
        cwd: directory,
        encoding: "utf8",
      }).trim(),
    ),
  ).toBe(directory);
  const ignored = [
    "sda/data/memo.pdf",
    "evidence.duckdb",
    "evidence.duckdb.wal",
    "evidence.duckdb.tmp/spill.tmp",
    ".sda-cache/result",
    ".journalism-cache/result",
    ".tmp/scratch",
    ".env",
    ".env.local",
    ".env.production",
    "docs/simple-data-analysis/llms.txt",
  ];
  const tracked = [
    ".env.example",
    "sources/README.md",
    "sources/S001/summary.md",
    "methodology/methodology.md",
    "sda/main.ts",
  ];
  const ignoredByGit = execFileSync("git", ["check-ignore", "--stdin"], {
    cwd: directory,
    input: [...ignored, ...tracked].join("\n") + "\n",
    encoding: "utf8",
  });
  expect(ignoredByGit.trim().split(/\r?\n/)).toEqual(ignored);
});
test("ordinary SDA maintenance keeps investigative guidance after an upgrade", async () => {
  const setup = await setupCliFixture();
  mkdirSync("investigation");
  const directory = join(process.cwd(), "investigation");
  setup(directory, "--sda");
  const guide = "agent-guides/sources.md";
  const dataIntake = "agent-guides/data-intake.md";
  expect(existsSync(join(directory, guide))).toBe(false);
  expect(readFileSync(join(directory, "AGENTS.md"), "utf8")).not.toContain(`](${guide})`);
  expect(readFileSync(join(directory, "AGENTS.md"), "utf8")).toContain(`](${dataIntake})`);
  const intakeNotes = "\n## Reporter notes\n";
  const dataIntakePath = join(directory, dataIntake);
  writeFileSync(dataIntakePath, readFileSync(dataIntakePath, "utf8") + intakeNotes);

  setup(directory, "--investigative");
  expect(readFileSync(join(directory, "AGENTS.md"), "utf8")).toContain(`](${guide})`);

  const packagePath = join(directory, "package.json");
  const packageJson = readFileSync(packagePath, "utf8");
  writeFileSync(
    packagePath,
    packageJson.replace(
      '"@nshiab/simple-data-analysis": "6.0.0"',
      '"@nshiab/simple-data-analysis": "5.0.0"',
    ),
  );
  expect(setup(directory, "--sda")).toContain("You are all set");
  expect(readFileSync(packagePath, "utf8")).toContain('"@nshiab/simple-data-analysis": "6.0.0"');
  const instructions = readFileSync(join(directory, "AGENTS.md"), "utf8");
  expect(instructions).toContain(`](${guide})`);
  expect(instructions).not.toContain(`](${dataIntake})`);
  expect(readFileSync(dataIntakePath, "utf8")).toContain(intakeNotes);
});
test("rerunning investigative setup preserves the reporter's files and configuration", async () => {
  const setup = await setupCliFixture();
  mkdirSync("investigation");
  const directory = join(process.cwd(), "investigation");
  setup(directory, "--investigative");

  mkdirSync(join(directory, "sources/S001"));
  const packagePath = join(directory, "package.json");
  const manifest = JSON.parse(readFileSync(packagePath, "utf8")) as {
    scripts: Record<string, string>;
  };
  manifest.scripts.reporter = "node sda/main.ts";
  const packageJson = JSON.stringify(manifest);
  const files = {
    "sda/data/contract.pdf": "Original contract",
    "sources/README.md": "# Custom source index\n\n[Contract](../sda/data/contract.pdf)\n",
    "sources/S001/summary.md": "Reviewed contract",
    "evidence.duckdb": "Existing evidence store",
    "sda/main.ts": "// Reporter analysis",
    ".env": "CUSTOM=yes",
    "tsconfig.json": '{"compilerOptions":{"strict":true}}',
    "package.json": packageJson,
    ".gitignore": readFileSync(join(directory, ".gitignore"), "utf8") + "custom-cache/\n",
    "AGENTS.md": "Reporter instructions",
  };
  for (const [path, content] of Object.entries(files))
    writeFileSync(join(directory, path), content);

  expect(setup(directory, "--investigative")).toContain("You are all set");
  for (const [path, content] of Object.entries(files))
    expect(readFileSync(join(directory, path), "utf8"), path).toBe(content);
});
test("cancelling library selection creates no project files", async () => {
  const child = spawn(process.execPath, [entry], { stdio: ["pipe", "pipe", "pipe"] });
  const code = await new Promise<number | null>((resolve, reject) => {
    child.on("error", reject);
    child.on("close", resolve);
    child.stdout.on("data", (data: Buffer) => {
      if (data.toString().includes("Which libraries")) child.stdin.write("\u0003");
    });
  });
  expect(code).toBe(0);
  expect(readdirSync(".")).toEqual([]);
});

test.each(["new", "existing"])(
  "combined library flags install latest in %s projects without prompts and failures stop the spinner",
  (project) => {
    const dependencies = {
      "@nshiab/journalism-format": "1.0.0",
      "@nshiab/journalism-geo": "1.0.0",
      "@nshiab/journalism-ai": "1.0.0",
    };
    if (project === "existing") {
      writeFileSync("package.json", JSON.stringify({ type: "module", dependencies }));
    }
    const result = spawnSync(process.execPath, [entry, "--format", "--geo", "--format"], {
      env: { ...process.env, PATH: "" },
      timeout: 3000,
      encoding: "utf8",
    });
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("failed");
    expect(result.stderr).toContain(
      "install @nshiab/journalism-format@latest @nshiab/journalism-geo@latest failed",
    );
    expect(result.stdout).not.toContain("Which libraries");
    expect(result.stdout).not.toContain("What would you like to do?");
    expect(result.stderr).not.toContain("@nshiab/journalism-ai");
    expect(result.stdout).toContain("Package installation failed");
  },
);

test("the SDA flag upgrades an installed library to latest without prompting", () => {
  writeFileSync(
    "package.json",
    JSON.stringify({ dependencies: { "@nshiab/simple-data-analysis": "6.0.0" } }),
  );
  const result = spawnSync(process.execPath, [entry, "--sda"], {
    env: { ...process.env, PATH: "" },
    timeout: 3000,
    encoding: "utf8",
  });
  expect(result.error).toBeUndefined();
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("install @nshiab/simple-data-analysis@latest failed");
  expect(result.stdout).not.toContain("What would you like to do?");
});

test.each(["keep", "update"])("interactive setup can %s an installed library", async (action) => {
  writeFileSync(
    "package.json",
    JSON.stringify({
      dependencies: {
        "@nshiab/simple-data-analysis": "6.0.0",
        "@observablehq/plot": "0.6.17",
      },
    }),
  );
  const child = spawn(process.execPath, [entry], {
    env: { ...process.env, PATH: "" },
    stdio: ["pipe", "pipe", "pipe"],
    timeout: 3000,
  });
  let output = "";
  let errors = "";
  let stage = 0;
  child.stdout.on("data", (data: Buffer) => {
    output += data.toString();
    if (stage === 0 && output.includes("Which libraries")) {
      stage++;
      child.stdin.write(" \r");
    } else if (stage === 1 && output.includes("What would you like to do?")) {
      stage++;
      child.stdin.write(action === "update" ? "\u001b[B\r" : "\r");
    }
  });
  child.stderr.on("data", (data: Buffer) => {
    errors += data.toString();
  });
  const code = await new Promise<number | null>((resolve, reject) => {
    child.on("error", reject);
    child.on("close", resolve);
  });
  expect(code).toBe(1);
  expect(stage).toBe(2);
  expect(output).toContain("Keep existing version");
  expect(output).toContain("Update to latest");
  if (action === "update") {
    expect(errors).toContain("install @nshiab/simple-data-analysis@latest failed");
  } else {
    expect(errors).toContain("oxfmt@latest");
    expect(errors).not.toContain("@nshiab/simple-data-analysis");
  }
});
