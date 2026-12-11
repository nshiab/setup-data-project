import { afterAll, beforeAll, expect, test, vi } from "vite-plus/test";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  statSync,
  readFileSync,
  renameSync,
  readdirSync,
  realpathSync,
  rmdirSync,
  symlinkSync,
  truncateSync,
  writeFileSync,
} from "node:fs";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { getProjectTasks } from "../src/helpers/getProjectTasks.ts";
import { scaffoldProject } from "../src/scaffoldProject.ts";
import { createFolderStructure } from "../src/helpers/createFolderStructure.ts";
import { ProjectManifest } from "../src/helpers/projectManifest.ts";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { extract } from "tar";
import metadata from "../package.json" with { type: "json" };
import { setupCliFixture } from "./helpers/setupCliFixture.ts";
import { temporaryProject } from "./helpers/utils.ts";

temporaryProject();
const modules = fileURLToPath(new URL("../node_modules", import.meta.url));
const hasBun = spawnSync("bun", ["--version"]).status === 0;

const repository = fileURLToPath(new URL("..", import.meta.url));
const windows = process.platform === "win32";
const lockPids = () => readdirSync(".sda-cache/lock").map((name) => Number(name.split("-")[0]));
const npm = windows ? "npm.cmd" : "npm";
const tooling = ["oxfmt", "oxlint", "oxlint-tsgolint", "@types/node", "@types/bun"] as const;
// The library's test launcher sets Vite+ mode; generated projects run Oxc independently.
const standaloneEnv = { ...process.env, VP_VERSION: undefined, OXLINT_TSGOLINT_PATH: undefined };
let fixture: string;
let installedModules: string;
let runner: string;
beforeAll(async () => {
  fixture = mkdtempSync(join(tmpdir(), windows ? "sda-package été-" : "sda-package-test-"));
  execFileSync(process.execPath, [join(modules, "vite-plus/bin/vp"), "pack"], { cwd: repository });
  execFileSync(
    npm,
    ["pack", "--ignore-scripts", "--pack-destination", windows ? `"${fixture}"` : fixture],
    {
      cwd: repository,
      stdio: "pipe",
      shell: windows,
    },
  );
  const archive = join(
    fixture,
    metadata.name.replace("@", "").replace("/", "-") + "-" + metadata.version + ".tgz",
  );
  await extract({ file: archive, cwd: fixture });
  symlinkSync(modules, join(fixture, "package/node_modules"), windows ? "junction" : "dir");
  const project = join(fixture, "project");
  mkdirSync(project);
  writeFileSync(join(project, "package.json"), '{"private":true}');
  // Install the unpacked release locally so tests need no registry access or cached dependencies.
  execFileSync(
    npm,
    [
      "install",
      "--offline",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      "../package",
      ...tooling.map((name) => (windows ? `"${join(modules, name)}"` : join(modules, name))),
    ],
    { cwd: project, stdio: "pipe", shell: windows },
  );
  installedModules = join(project, "node_modules");
  runner = join(installedModules, "@nshiab/setup-data-project/dist/sda.mjs");
}, 30000);
afterAll(() => {
  if (fixture) rmSync(fixture, { recursive: true, force: true });
});

async function startSdaProjectForUpgrade() {
  const setup = await setupCliFixture(join(dirname(runner), "main.mjs"));
  const project = join(process.cwd(), "project");
  mkdirSync(project);
  setup(project, "--sda");
  process.chdir(project);

  // The installer fixture supplies package metadata. Use the packaged binaries
  // and real Node types for analysis runs.
  for (const name of [".bin", "@types/node"]) {
    const target = join("node_modules", name);
    rmSync(target, { recursive: true, force: true });
    symlinkSync(join(installedModules, name), target, windows ? "junction" : "dir");
  }

  return () => setup(project, "--investigative");
}

const investigativeGuide = "agent-guides/investigative.md";
const evidenceIntakeGuide = "agent-guides/evidence-intake.md";
const sourcesGuide = "agent-guides/sources.md";

test("the packaged CLI starts a fresh investigation", async () => {
  const setup = await setupCliFixture(join(dirname(runner), "main.mjs"));
  mkdirSync("investigation");
  const project = join(process.cwd(), "investigation");
  expect(setup(project, "--investigative")).toContain("You are all set");

  expect(existsSync(join(project, ".git", "HEAD"))).toBe(true);
  expect(existsSync(join(project, "sources/README.md"))).toBe(true);
  expect(readFileSync(join(project, "AGENTS.md"), "utf8")).toContain(`](${sourcesGuide})`);
});

test("an SDA project upgrades in place and keeps its work on an investigative rerun", async () => {
  const upgrade = await startSdaProjectForUpgrade();

  const customRules = "## Reporter instructions\n\nRecord permit totals by district.\n\n";
  const closingNotes = "\n## Contact\n\nUse the newsroom's existing contact list.\n";
  writeFileSync("AGENTS.md", customRules + readFileSync("AGENTS.md", "utf8") + closingNotes);
  const ignore = readFileSync(".gitignore", "utf8") + "\nlocal-notes/\n";
  writeFileSync(".gitignore", ignore);
  writeFileSync(
    ".vscode/settings.json",
    '{\n  // Reporter editor preferences\n  "editor.wordWrap": "off",\n}\n',
  );
  writeFileSync(".env", "SDA_UPGRADE_TEST_DISTRICT=Central\n");
  writeFileSync("sda/data/fees.csv", "fee\n21\n33\n");
  writeFileSync(
    "sda/main.ts",
    `import { readFileSync, writeFileSync } from "node:fs";

const rows = readFileSync("sda/data/fees.csv", "utf8").trim().split("\\n").slice(1);
const total = rows.reduce((sum, fee) => sum + Number(fee), 0);
writeFileSync("sda/output/total.txt", \`\${process.env.SDA_UPGRADE_TEST_DISTRICT}: \${total}\\n\`);
`,
  );
  const manifest = JSON.parse(readFileSync("package.json", "utf8")) as {
    scripts: Record<string, string>;
  };
  manifest.scripts["newsroom:check"] = 'node -e "console.log(42)"';
  writeFileSync("package.json", JSON.stringify(manifest, null, 4) + "\n");

  const runAnalysis = () =>
    execFileSync(npm, ["run", "sda"], {
      env: standaloneEnv,
      encoding: "utf8",
      shell: windows,
      timeout: 15000,
    });
  runAnalysis();
  expect(readFileSync("sda/output/total.txt", "utf8")).toBe("Central: 54\n");
  writeFileSync("sda/output/total.txt", "Central: 54\nReviewed by reporter\n");

  const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8" }).trim();
  git("init", "--quiet");
  git("config", "--local", "setup-data-project.reporter", "Local history");
  git("add", "--", "AGENTS.md", ".gitignore", "package.json", "sda/main.ts");
  git(
    "-c",
    "user.name=Reporter",
    "-c",
    "user.email=reporter@example.test",
    "-c",
    "commit.gpgsign=false",
    "commit",
    "--no-verify",
    "-m",
    "Record district fees before the investigation",
  );
  const originalHead = git("rev-parse", "HEAD");
  const existingWork = Object.fromEntries(
    [
      "sda/main.ts",
      "sda/data/fees.csv",
      "sda/output/total.txt",
      ".env",
      ".vscode/settings.json",
      "tsconfig.json",
      ".oxlintrc.json",
      ".oxfmtrc.json",
      "package.json",
    ].map((path) => [path, readFileSync(path, "utf8")]),
  );

  upgrade();
  expect(git("rev-parse", "HEAD")).toBe(originalHead);
  expect(git("config", "setup-data-project.reporter")).toBe("Local history");
  expect(readFileSync(".gitignore", "utf8")).toContain(ignore);
  expect(existsSync("originals")).toBe(false);
  expect(existsSync("sources/README.md")).toBe(true);
  expect(existsSync(investigativeGuide)).toBe(true);
  const agents = readFileSync("AGENTS.md", "utf8");
  expect(agents).toContain(`](${sourcesGuide})`);
  expect(agents.startsWith(customRules)).toBe(true);
  expect(agents.endsWith(closingNotes)).toBe(true);
  expect(
    git("check-ignore", "sda/data/permit/permit.pdf", "evidence.duckdb", "evidence.duckdb.wal"),
  ).toBe("sda/data/permit/permit.pdf\nevidence.duckdb\nevidence.duckdb.wal");
  for (const [path, content] of Object.entries(existingWork))
    expect(readFileSync(path, "utf8"), path).toBe(content);

  const investigationWork = {
    "sources/README.md": "# Source index\n\n[Permit](permit/summary.md)\n",
    "sources/permit/summary.md": "# District permit\n\nFees were reviewed.\n",
    "sda/data/permit/permit.pdf": "%PDF-1.7\nReporter-supplied original\n",
    "evidence.duckdb": "Persistent evidence fixture\n",
  };
  mkdirSync("sources/permit");
  mkdirSync("sda/data/permit");
  for (const [path, content] of Object.entries(investigationWork)) writeFileSync(path, content);
  git("add", "--", "sources/README.md", "sources/permit/summary.md");
  const stagedSources = git("diff", "--cached", "--name-only");
  expect(stagedSources).toBe("sources/README.md\nsources/permit/summary.md");

  upgrade();
  expect(git("rev-parse", "HEAD")).toBe(originalHead);
  expect(git("diff", "--cached", "--name-only")).toBe(stagedSources);
  for (const [path, content] of Object.entries({ ...existingWork, ...investigationWork }))
    expect(readFileSync(path, "utf8"), path).toBe(content);

  runAnalysis();
  expect(readFileSync("sda/output/total.txt", "utf8")).toBe("Central: 54\n");
  expect(readFileSync("sda/main.ts", "utf8")).toBe(existingWork["sda/main.ts"]);
}, 20000);

test("an investigative upgrade makes its guide discoverable with custom project instructions", async () => {
  const upgrade = await startSdaProjectForUpgrade();
  const customFiles = {
    "AGENTS.md": "# Newsroom instructions\n\nFollow local reporting practice.",
    "README.md": "# Permits\n\nA newsroom project.",
  };
  for (const [path, content] of Object.entries(customFiles)) writeFileSync(path, content);

  upgrade();
  for (const [path, content] of Object.entries(customFiles))
    expect(readFileSync(path, "utf8")).toBe(content);
  expect(existsSync(investigativeGuide)).toBe(true);
  expect(readFileSync("sources/README.md", "utf8")).toContain(`](../${evidenceIntakeGuide})`);

  const customIndex = "# Reporter source index\n";
  writeFileSync("sources/README.md", customIndex);
  expect(upgrade()).toContain(sourcesGuide);
  expect(readFileSync("sources/README.md", "utf8")).toBe(customIndex);
}, 15000);

test("the published package provides executable watcher and preview commands", () => {
  expect(readFileSync(runner, "utf8")).toMatch(/^#!\/usr\/bin\/env node/);
  expect(existsSync(join(installedModules, ".bin/sda-run"))).toBe(true);
  expect(existsSync(join(installedModules, ".bin/sda-preview"))).toBe(true);
  if (process.platform !== "win32") expect(statSync(runner).mode & 0o111).not.toBe(0);
  symlinkSync(installedModules, "node_modules", windows ? "junction" : "dir");
  // Adding a second binary must preserve package-name resolution for the setup command.
  expect(
    execFileSync(npm, ["exec", "--offline", "--", metadata.name, "--help"], {
      encoding: "utf8",
      shell: windows,
    }),
  ).toContain("--investigative");
  if (hasBun)
    expect(
      execFileSync("bunx", ["--bun", "--no-install", metadata.name, "--help"], {
        encoding: "utf8",
      }),
    ).toContain("--docs");
});

test("the published package exports the offline scaffold generator", () => {
  execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "--eval",
      `import { scaffoldProject } from "${metadata.name}";
      scaffoldProject(process.argv[1], { investigative: true });`,
      process.cwd(),
    ],
    { cwd: dirname(installedModules), stdio: "pipe" },
  );
  expect(existsSync("node_modules")).toBe(false);
  expect(readFileSync("sources/README.md", "utf8")).toContain("# Source index");
});

for (const runtime of ["node", "bun"] as const) {
  test.skipIf(runtime === "bun" && !hasBun).each([
    ["src/site", false],
    ["src/report site", true],
  ] as const)("%s works with " + runtime + " standalone tooling for websites", (site, custom) => {
    symlinkSync(installedModules, "node_modules", windows ? "junction" : "dir");
    scaffoldProject(".", { runtime });
    mkdirSync(join(site, "vendor"), { recursive: true });
    const rawHtml = "<!doctype html><title>Figures</title><h1>Figures</h1>";
    const rawCss = "h1{color:red}";
    const rawScript =
      'const d3=Reflect.get(globalThis,"d3");\n' +
      'document.querySelector("h1").textContent=String(d3.sum(siteData.unknownField));';
    const data = "const siteData={totals:[1,2]};siteData.totals.missing();";
    const vendor =
      'const Plot={plot:()=>document.createElementNS("http://www.w3.org/2000/svg","svg")};';
    const untouched = {
      [join(site, "data.js")]: data,
      [join(site, "vendor/d3.min.js")]: "const d3={sum:()=>3};",
      [join(site, "vendor/plot.umd.min.js")]: vendor,
      [join(site, "vendor/theme.css")]: rawCss,
      "src/test/chart.test.js": "this is not a valid JavaScript file",
      "sda/main.ts": 'const invalid: number = "irrelevant site diagnostic";',
    };
    mkdirSync("src/test");
    for (const [path, source] of Object.entries(untouched)) writeFileSync(path, source);
    writeFileSync(join(site, "index.html"), rawHtml);
    writeFileSync(join(site, "style.css"), rawCss);
    writeFileSync(join(site, "app.js"), rawScript + "\ndebugger;");
    mkdirSync(join(site, "assets"));
    writeFileSync(join(site, "assets/data.js"), "console.log('Authored')");

    const manager = runtime === "bun" ? "bun" : npm;
    const shell = windows && runtime === "node";
    const args = custom
      ? [...(runtime === "node" ? ["--"] : []), "--dir", shell ? '"' + site + '"' : site]
      : [];
    const run = (action: "check" | "fix") => {
      const result = spawnSync(manager, ["run", `sda:site:${action}`, ...args], {
        encoding: "utf8",
        env: standaloneEnv,
        shell,
        timeout: 10000,
      });
      expect(result.error).toBeUndefined();
      return { status: result.status, output: result.stdout + result.stderr };
    };

    const browserConfig = "src/jsconfig.json";
    expect(existsSync(browserConfig)).toBe(false);
    const before = run("check");
    expect(before.status, before.output).toBe(1);
    expect(before.output).toContain("Format issues found");
    expect(before.output).toContain("no-debugger");
    expect(before.output).toContain("TS2531");
    expect(before.output).toContain("Property 'unknownField' does not exist");
    expect(before.output).not.toContain("Property 'missing' does not exist");
    expect(readFileSync(join(site, "style.css"), "utf8")).toBe(rawCss);
    expect(existsSync(join(site, "jsconfig.json"))).toBe(false);
    let existingConfig = "";
    if (!custom) {
      const generatedConfig = readFileSync(browserConfig, "utf8");
      expect(JSON.parse(generatedConfig)).toMatchObject({
        compilerOptions: { allowJs: true, checkJs: true },
        include: ["site"],
      });
      existingConfig = "// Project notes\n" + generatedConfig;
      writeFileSync(browserConfig, existingConfig);
    }

    const fix = run("fix");
    expect(fix.status, fix.output).toBe(1);
    expect(fix.output).toContain("TS2531");
    expect(readFileSync(join(site, "index.html"), "utf8")).not.toBe(rawHtml);
    expect(readFileSync(join(site, "style.css"), "utf8")).not.toBe(rawCss);
    expect(readFileSync(join(site, "assets/data.js"), "utf8")).toBe('console.log("Authored");\n');
    for (const [path, source] of Object.entries(untouched))
      expect(readFileSync(path, "utf8")).toBe(source);

    writeFileSync(
      join(site, "app.js"),
      'const d3 = Reflect.get(globalThis, "d3");\n' +
        'const plot = Reflect.get(globalThis, "Plot");\n' +
        'const heading = document.querySelector("h1");\n' +
        "if (heading) heading.textContent = String(d3.sum(siteData.totals));\n" +
        "document.body.append(plot.plot());\n",
    );
    const passing = run("check");
    expect(passing.status, passing.output).toBe(0);
    if (custom) expect(existsSync(browserConfig)).toBe(false);
    else expect(readFileSync(browserConfig, "utf8")).toBe(existingConfig);
  });
}

for (const runtime of ["node", "bun"] as const) {
  test.skipIf(runtime === "bun" && !hasBun).each([
    ["src/site", []],
    ["src/report site", ["--dir", "src/report site"]],
  ] as const)(
    `${runtime} site preview serves and watches %s`,
    async (site, args) => {
      symlinkSync(installedModules, "node_modules", windows ? "junction" : "dir");
      const preview = `${runtime === "bun" ? "bun" : "npm"} run sda:preview`;
      const alias = args.length
        ? `${preview}${runtime === "node" ? " --" : ""} --dir "${site}"`
        : preview;
      ProjectManifest.open().updateTasks({ ...getProjectTasks(runtime), "sda:dash": alias });
      const manager = runtime === "bun" ? "bun" : npm;
      const managerOptions = { encoding: "utf8", shell: windows && runtime === "node" } as const;
      expect(
        execFileSync(
          manager,
          runtime === "bun"
            ? ["run", "sda:preview", "--help"]
            : ["run", "sda:preview", "--", "--help"],
          managerOptions,
        ),
      ).toContain("Serve and watch src/site/ on localhost by default");
      const missing = spawnSync(manager, ["run", "sda:dash"], { ...managerOptions, timeout: 5000 });
      expect(missing.status, missing.stdout + missing.stderr).toBe(1);
      expect(missing.stderr).toContain(`Expected a site directory at "${site}"`);
      expect(existsSync("src")).toBe(false);

      const page =
        '<!doctype html><body><p>İstanbul</p><script src="./assets/chart.js"></script></body>';
      const externalBase = "https://example.invalid/assets/";
      const additionalPages = {
        "implicit-body.html":
          '<!doctype html><title>Chart</title><script>const markup = "</body>";</script>',
        "trailing-comment.html": "<!doctype html><body><p>Chart</p></body><!-- </body> -->",
        "external-base.html": `<!doctype html><base href="${externalBase}"><body>Chart</body>`,
      };
      mkdirSync(join(site, "assets"), { recursive: true });
      writeFileSync(join(site, "index.html"), page);
      for (const [file, html] of Object.entries(additionalPages))
        writeFileSync(join(site, file), html);
      writeFileSync(join(site, "assets/chart.js"), "console.log('first');");
      writeFileSync(join(site, ".env"), "PRIVATE=secret");
      mkdirSync("src/test");
      writeFileSync("src/test/chart.test.js", "// Web test");
      mkdirSync("private");
      writeFileSync("private/data.json", "[]");
      symlinkSync(resolve("private"), join(site, "outside"), windows ? "junction" : "dir");

      const entry = join(installedModules, "@nshiab/setup-data-project/dist/preview.mjs");
      const child = spawn(runtime === "bun" ? "bun" : process.execPath, [entry, ...args]);
      const closed = once(child, "close");
      let output = "";
      for (const stream of [child.stdout, child.stderr]) {
        stream.on("data", (chunk: Buffer) => {
          output += chunk.toString();
        });
      }
      const abort = new AbortController();
      try {
        const base = await vi.waitFor(
          () => {
            const url = /http:\/\/127\.0\.0\.1:\d+/.exec(output)?.[0];
            if (!url) throw new Error(`Preview did not report its URL. ${output}`);
            return url;
          },
          { timeout: 5000 },
        );
        const get = (path: string) =>
          fetch(base + path, {
            signal: AbortSignal.any([abort.signal, AbortSignal.timeout(5000)]),
          });
        const index = await get("/");
        expect(index.headers.get("content-type")).toContain("text/html");
        expect(index.headers.get("cache-control")).toBe("no-store");
        const html = await index.text();
        expect(html).toContain(page);
        const scriptTag = /<script src="([^"\n]+)"\s*><\/script>\s*$/.exec(html);
        if (!scriptTag) throw new Error("Preview page is missing its local reload script.");
        const reloadUrl = new URL(scriptTag[1], externalBase);
        expect(reloadUrl.origin).toBe(base);
        const reloadScript = await get(reloadUrl.pathname);
        expect(reloadScript.headers.get("content-type")).toContain("text/javascript");
        const listener = await reloadScript.text();
        const reloadPath = /new EventSource\(location\.origin \+ "([^"]+)"\)/.exec(listener)?.[1];
        if (!reloadPath) throw new Error("Preview script is missing its reload listener.");
        expect(listener).toContain("location.reload()");
        for (const [file, original] of Object.entries(additionalPages)) {
          const preview = await (await get(`/${file}`)).text();
          expect(preview).toContain(original);
          expect(preview).toContain(scriptTag[0]);
        }
        expect(readFileSync(join(site, "index.html"), "utf8")).toBe(page);
        const script = await get("/assets/chart.js?v=1");
        expect(script.headers.get("content-type")).toContain("text/javascript");
        expect(await script.text()).toBe("console.log('first');");
        for (const path of [
          "/.env",
          "/outside/data.json",
          "/%2e%2e%2fprivate/data.json",
          "/test/chart.test.js",
          "/%2e%2e%2ftest/chart.test.js",
        ]) {
          expect((await get(path)).status).toBe(404);
        }

        const events = await get(reloadPath);
        expect(events.headers.get("content-type")).toBe("text/event-stream");
        const reader = events.body?.getReader();
        if (!reader) throw new Error("Preview did not open an event stream.");
        const decoder = new TextDecoder();
        let message = "";
        const readUntil = async (event: string) => {
          while (!message.includes(event)) {
            const chunk = await reader.read();
            if (chunk.done) throw new Error(`Reload stream closed before ${event}`);
            message += decoder.decode(chunk.value, { stream: true });
          }
        };
        await readUntil(": connected\n\n");
        const reload = readUntil("data: reload\n\n");
        writeFileSync("src/test/chart.test.js", "// Edited web test");
        expect(await Promise.race([reload.then(() => "reload"), delay(300, "quiet")])).toBe(
          "quiet",
        );
        writeFileSync(join(site, "assets/chart.js"), "console.log('second');");
        await reload;
        expect(await (await get("/assets/chart.js")).text()).toBe("console.log('second');");
      } finally {
        abort.abort();
        child.kill();
        await closed;
      }
    },
    15000,
  );
}

test.skipIf(!windows).each([
  ["node", "once"],
  ["node", "watch"],
  ["bun", "once"],
  ["bun", "watch"],
] as const)(
  "Windows status inspects generated %s scripts in %s mode",
  async (runtime, mode) => {
    expect(hasBun, "Windows status coverage requires Bun").toBe(true);
    mkdirSync("projet été/sda", { recursive: true });
    process.chdir("projet été");
    symlinkSync(installedModules, "node_modules", "junction");
    writeFileSync(".env", "");
    const scripts = { ...getProjectTasks(runtime), "sda:fix": "node fix.cjs" };
    writeFileSync("package.json", JSON.stringify({ scripts }));
    writeFileSync("fix.cjs", 'require("node:fs").appendFileSync("fix-runs.txt", "fix\\n");');
    writeFileSync(
      "sda/main.ts",
      'import { writeFileSync } from "node:fs"; writeFileSync("ready", ""); setInterval(() => {}, 1000);',
    );
    const child = spawn(
      runtime === "bun" ? "bun" : npm,
      ["run", mode === "watch" ? "sda:watch" : "sda"],
      {
        shell: runtime === "node",
        stdio: "pipe",
      },
    );
    const closed = once(child, "close");
    let output = "";
    child.stdout?.on("data", (data: Buffer) => {
      output += data.toString();
    });
    child.stderr?.on("data", (data: Buffer) => {
      output += data.toString();
    });
    const check = (statusRuntime: "node" | "bun") => {
      writeFileSync(
        "package.json",
        JSON.stringify({
          scripts: { ...scripts, "sda:status": getProjectTasks(statusRuntime)["sda:status"] },
        }),
      );
      return spawnSync(statusRuntime === "bun" ? "bun" : npm, ["run", "sda:status"], {
        shell: statusRuntime === "node",
        encoding: "utf8",
        timeout: 15000,
      });
    };
    try {
      await vi.waitFor(() => expect(existsSync("ready"), output).toBe(true), { timeout: 15000 });
      const [pid] = lockPids();
      const claim = `.sda-cache/lock/${readdirSync(".sda-cache/lock")[0]}/owner.json`;
      const owner = readFileSync(claim, "utf8");
      expect(JSON.parse(owner)).toMatchObject({ projectRoot: realpathSync(process.cwd()) });
      const fixes = readFileSync("fix-runs.txt", "utf8");
      for (const statusRuntime of ["node", "bun"] as const) {
        const result = check(statusRuntime);
        expect(result.error, result.stdout + result.stderr).toBeUndefined();
        expect(result.status, result.stdout + result.stderr).toBe(1);
        expect(result.stdout).toContain(
          mode === "watch" ? "SDA watcher is running" : "SDA analysis is running",
        );
        expect(result.stdout).toContain(`PID ${pid}`);
        expect(lockPids()).toEqual([pid]);
        expect(readFileSync(claim, "utf8")).toBe(owner);
        expect(readFileSync("fix-runs.txt", "utf8")).toBe(fixes);
        expect(() => process.kill(Number(pid), 0)).not.toThrow();
      }
    } finally {
      if (child.pid)
        spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
      await closed;
    }
    // Forced test cleanup leaves stale records. Both generated status commands
    // must report idle without removing those records or starting another fix.
    for (const runtime of ["node", "bun"] as const) {
      const result = check(runtime);
      expect(result.status, result.stdout + result.stderr).toBe(0);
      expect(result.stdout).toContain("No active SDA process found");
    }
  },
  60000,
);

for (const runtime of ["node", "bun"] as const) {
  test.skipIf(runtime === "bun" && !hasBun)(
    `${runtime === "bun" ? "bun" : "npm"} run sda:clean removes only cache paths from a project with spaces été`,
    () => {
      mkdirSync("project with spaces été");
      process.chdir("project with spaces été");
      symlinkSync(installedModules, "node_modules", windows ? "junction" : "dir");
      const cachePaths = [".sda-cache", ".journalism-cache", ".tmp"];
      const tasks = getProjectTasks(runtime);
      expect(tasks["sda:clean"]).toBe(
        runtime === "bun" ? "bun run --bun --no-env-file sda-run --clean" : "sda-run --clean",
      );
      tasks["sda:fix"] = 'node -e "process.exit(99)"';
      ProjectManifest.open().updateTasks(tasks);

      const preservedFiles = {
        "package.json": readFileSync("package.json", "utf8"),
        ".env": "EXAMPLE=preserved\n",
        ".sda-cache-keep/cached.json": '{"keep":true}\n',
        "sda/main.ts": 'throw new Error("Cleanup must not run the analysis");\n',
        "sda/output/report.csv": "name,value\nexample,1\n",
      };
      for (const [path, content] of Object.entries(preservedFiles)) {
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, content);
      }

      const clean = () => {
        const keepsCacheDirectory = lstatSync(".sda-cache", {
          throwIfNoEntry: false,
        })?.isDirectory();
        const result = spawnSync(runtime === "bun" ? "bun" : "npm", ["run", "sda:clean"], {
          encoding: "utf8",
          shell: runtime === "node" && process.platform === "win32",
          timeout: 10_000,
        });
        expect(result.error).toBeUndefined();
        expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
        for (const path of cachePaths.slice(1)) expect(existsSync(path)).toBe(false);
        if (keepsCacheDirectory) expect(readdirSync(".sda-cache")).toEqual([]);
        else expect(existsSync(".sda-cache")).toBe(false);
        for (const [path, content] of Object.entries(preservedFiles)) {
          expect(readFileSync(path, "utf8")).toBe(content);
        }
        expect(readdirSync(".").sort()).toEqual([
          ".env",
          ...(keepsCacheDirectory ? [".sda-cache"] : []),
          ".sda-cache-keep",
          "node_modules",
          "package.json",
          "sda",
        ]);
      };

      for (const path of cachePaths) {
        const nested = join(path, "nested folder", "deeper");
        mkdirSync(nested, { recursive: true });
        writeFileSync(join(nested, "cached data.json"), '{"temporary":true}\n');
      }
      clean();

      rmSync(".sda-cache", { recursive: true });
      for (const path of cachePaths) writeFileSync(path, "temporary cache file\n");
      clean();
      clean();

      const outside = resolve("../preserved outside cache");
      mkdirSync(outside);
      writeFileSync(join(outside, "keep.txt"), "preserved");
      symlinkSync(outside, ".sda-cache", windows ? "junction" : "dir");
      clean();
      expect(readFileSync(join(outside, "keep.txt"), "utf8")).toBe("preserved");
    },
    30_000,
  );

  test.skipIf(runtime === "bun" && !hasBun)(
    `${runtime}: sda:clean rejects other modes and paths without deleting caches`,
    () => {
      mkdirSync(".sda-cache");
      writeFileSync(".sda-cache/keep.txt", "preserved");
      for (const args of [["--status"], ["--watch"], ["sda/main.ts"], ["--ignore", "sda"]]) {
        const result = spawnSync(
          runtime === "bun" ? "bun" : process.execPath,
          [runner, "--clean", ...args],
          {
            encoding: "utf8",
            timeout: 5000,
          },
        );
        expect(result.error).toBeUndefined();
        expect(result.status, result.stdout + result.stderr).toBe(1);
        expect(result.stderr).toContain("Usage: sda-run --clean");
        expect(readFileSync(".sda-cache/keep.txt", "utf8")).toBe("preserved");
        expect(existsSync("sda")).toBe(false);
      }
    },
  );

  test.skipIf(runtime === "bun" && !hasBun)(
    `${runtime}: standalone tooling handles custom fixers with inherited background output`,
    async () => {
      mkdirSync("sda");
      writeFileSync(".env", "");
      writeFileSync(
        "package.json",
        JSON.stringify({
          scripts: { fix: 'node -e "process.exit(99)"', "sda:fix": "node fix.cjs" },
        }),
      );
      writeFileSync(
        "fix.cjs",
        'require("node:child_process").spawn(process.execPath, ["worker.cjs"], { stdio: "inherit" }).unref();',
      );
      writeFileSync(
        "worker.cjs",
        'require("node:fs").writeFileSync("worker.pid", String(process.pid)); setInterval(() => {}, 1000);',
      );
      writeFileSync("sda/main.ts", 'console.log("analysis completed");');
      const child = spawn(runtime === "bun" ? "bun" : process.execPath, [runner, "sda/main.ts"], {
        stdio: "pipe",
      });
      const exited = once(child, "exit");
      const closed = once(child, "close");
      let output = "";
      child.stdout.on("data", (data: Buffer) => {
        output += data.toString();
      });
      child.stderr.on("data", (data: Buffer) => {
        output += data.toString();
      });
      try {
        await vi.waitFor(() => expect(output).toContain("analysis completed"), { timeout: 5000 });
        expect((await exited)[0], output).toBe(0);
      } finally {
        if (existsSync("worker.pid")) {
          const pid = Number(readFileSync("worker.pid", "utf8"));
          try {
            process.kill(pid, "SIGKILL");
          } catch {}
        }
        child.kill("SIGTERM");
        await closed;
      }
    },
    15000,
  );

  test.skipIf(runtime === "bun" && !hasBun)(
    `${runtime}: standalone tooling runs analysis, static checks, and scoped native tests`,
    async () => {
      symlinkSync(installedModules, "node_modules", windows ? "junction" : "dir");
      writeFileSync(
        "package.json",
        JSON.stringify({
          type: "module",
          scripts: getProjectTasks(runtime),
          devDependencies: {
            ...Object.fromEntries(tooling.map((name) => [name, metadata.devDependencies[name]])),
            [metadata.name]: metadata.version,
          },
        }),
      );
      const manifestBeforeDocs = readFileSync("package.json", "utf8");
      expect(
        execFileSync(runtime === "bun" ? "bun" : npm, ["run", "sda:docs"], {
          env: standaloneEnv,
          encoding: "utf8",
          shell: windows && runtime === "node",
          timeout: 10000,
        }),
      ).toContain("No library documentation to download.");
      expect(readFileSync("package.json", "utf8")).toBe(manifestBeforeDocs);
      scaffoldProject(".", { runtime });
      writeFileSync(".env", "SDA_TOOL_TEST=loaded\n");
      mkdirSync("docs");
      const ignored = ["docs/example.json", "sda/data/input.json", "sda/output/result.json"];
      for (const file of ignored) writeFileSync(file, "Unformatted source data, not JSON.");
      expect(existsSync("node_modules/vite-plus")).toBe(false);
      expect(existsSync("node_modules/vitest")).toBe(false);
      expect(existsSync("node_modules/vite")).toBe(false);
      expect(existsSync("vite.config.ts")).toBe(false);

      const executable = runtime === "bun" ? "bun" : process.execPath;
      // The setup CLI uses this exact invocation to format the generated manifest.
      execFileSync(executable, ["node_modules/oxfmt/bin/oxfmt", "--write", "package.json"], {
        env: standaloneEnv,
      });
      const run = (script: string, env: NodeJS.ProcessEnv = {}) => {
        const result = spawnSync(runtime === "bun" ? "bun" : npm, ["run", script], {
          encoding: "utf8",
          shell: windows,
          timeout: 15000,
          env: { ...standaloneEnv, NO_COLOR: "1", FORCE_COLOR: undefined, ...env },
        });
        expect(result.error, result.stdout + result.stderr).toBeUndefined();
        return result;
      };
      const outside =
        'export const invalid:number="wrong"\nthrow new Error("The test runner must only execute tests under sda/");\n';
      writeFileSync("outside.test.ts", outside);
      const tsconfig = JSON.parse(readFileSync("tsconfig.json", "utf8")) as { include: string[] };
      tsconfig.include.push("outside.test.ts");
      writeFileSync("tsconfig.json", JSON.stringify(tsconfig));

      const unformattedMain =
        'import {writeFileSync as writeFileSync} from "node:fs"; if (process.env.SDA_TOOL_TEST) {writeFileSync("sda/output/run.txt",process.env.SDA_TOOL_TEST)}\n';
      writeFileSync("sda/main.ts", unformattedMain);
      const unformatted = run("sda:test");
      expect(unformatted.status, unformatted.stdout + unformatted.stderr).not.toBe(0);
      expect(unformatted.stdout + unformatted.stderr).toContain("sda/main.ts");
      const analysis = run("sda");
      expect(analysis.status, analysis.stdout + analysis.stderr).toBe(0);
      expect(analysis.stdout).toMatch(/Formatting: [\d.]+ (?:ms|s)\n/);
      expect(analysis.stdout).toMatch(/Linting and type checking: [\d.]+ (?:ms|s)\n\n$/);
      expect(analysis.stdout).not.toContain("\u001b[");
      expect(analysis.stdout + analysis.stderr).not.toMatch(
        /Finished in|Found 0 warnings|Fixing and checking|Running analysis|> sda:fix|\$ oxfmt/,
      );
      expect(readFileSync("sda/output/run.txt", "utf8")).toBe("loaded");
      const fixed = readFileSync("sda/main.ts", "utf8");
      expect(fixed).toContain('import { writeFileSync } from "node:fs";');
      expect(fixed).not.toContain("writeFileSync as writeFileSync");
      expect(readFileSync("outside.test.ts", "utf8")).toBe(outside);

      writeFileSync("sda/main.ts", unformattedMain);
      const fix = run("sda:fix");
      expect(fix.status, fix.stdout + fix.stderr).toBe(0);
      expect(readFileSync("sda/main.ts", "utf8")).toBe(fixed);
      expect(readFileSync("outside.test.ts", "utf8")).toBe(outside);
      for (const file of ignored)
        expect(readFileSync(file, "utf8")).toBe("Unformatted source data, not JSON.");

      writeFileSync("sda/main.ts", fixed + '\nexport const invalid: number = "wrong";\n');
      const invalid = run("sda:test");
      expect(invalid.status, invalid.stdout + invalid.stderr).not.toBe(0);
      expect(invalid.stdout + invalid.stderr).toContain("2322");
      rmSync("sda/output/run.txt");
      const blocked = run("sda");
      expect(blocked.status, blocked.stdout + blocked.stderr).not.toBe(0);
      expect(blocked.stdout + blocked.stderr).toContain("2322");
      expect(existsSync("sda/output/run.txt")).toBe(false);

      writeFileSync(".oxlintrc.json", '{"rules":{"no-debugger":"warn"}}');
      writeFileSync("sda/main.ts", fixed + "\ndebugger;\n");
      const warning = run("sda", { NO_COLOR: undefined, FORCE_COLOR: "1" });
      expect(warning.status, warning.stdout + warning.stderr).toBe(0);
      expect(warning.stdout + warning.stderr).toContain("no-debugger");
      expect(warning.stdout).toContain("\u001b[34mFormatting:");
      expect(warning.stdout).toContain("\u001b[34mLinting and type checking:");

      writeFileSync("sda/main.ts", fixed);
      const checks = run("sda:test");
      expect(checks.status, checks.stdout + checks.stderr).toBe(0);

      // Git omits the empty test directory from fresh clones.
      rmdirSync("sda/test");
      const withoutTestDirectory = run("sda:test");
      expect(
        withoutTestDirectory.status,
        withoutTestDirectory.stdout + withoutTestDirectory.stderr,
      ).toBe(0);

      const testPath = "sda/test/helpers/example.test.ts";
      mkdirSync("sda/test/helpers", { recursive: true });
      const testImport = runtime === "bun" ? "bun:test" : "node:test";
      const registerTest = runtime === "bun" ? "test" : "await test";
      writeFileSync(
        testPath,
        `import { test } from "${testImport}";\n\n${registerTest}("runs nested SDA tests", () => {});\n`,
      );
      writeFileSync(
        "sda/helpers/example.test.ts",
        `import { test } from "${testImport}";\n\n${registerTest}("runs tests beside helpers", () => {});\n`,
      );
      const passing = run("sda:test");
      expect(passing.status, passing.stdout + passing.stderr).toBe(0);
      expect(passing.stdout + passing.stderr).toContain("runs nested SDA tests");
      expect(passing.stdout + passing.stderr).toContain("runs tests beside helpers");
      writeFileSync(
        testPath,
        `import { test } from "${testImport}";\n\n${registerTest}("fails the suite", () => {\n  throw new Error("SDA assertion failed");\n});\n`,
      );
      const failed = run("sda:test");
      expect(failed.status, failed.stdout + failed.stderr).not.toBe(0);
      expect(failed.stdout + failed.stderr).toContain("SDA assertion failed");

      // Reusing a lint-only configuration must not disable the scripts' compiler checks.
      const existingConfig = '{ "rules": { "no-debugger": "error" } }\n';
      writeFileSync(".oxlintrc.json", existingConfig);
      scaffoldProject(".", { runtime });
      expect(readFileSync(".oxlintrc.json", "utf8")).toBe(existingConfig);
      writeFileSync("sda/main.ts", fixed + '\nexport const invalid: number = "wrong";\n');
      for (const script of ["sda:test", "sda:fix"]) {
        const result = run(script);
        expect(result.status, result.stdout + result.stderr).not.toBe(0);
        expect(result.stdout + result.stderr).toContain("2322");
        expect(result.stdout + result.stderr).not.toContain("SDA assertion failed");
      }
      expect(readFileSync(".oxlintrc.json", "utf8")).toBe(existingConfig);
    },
    60000,
  );

  test.skipIf(windows || (runtime === "bun" && !hasBun)).each([
    ["once", "fixing"],
    ["once", "analysis"],
    ["watch", "fixing"],
    ["watch", "analysis"],
  ])(`${runtime}: %s mode excludes competing analysis owners during %s`, async (mode, phase) => {
    mkdirSync("sda");
    writeFileSync(".env", "");
    symlinkSync(installedModules, "node_modules", "dir");
    writeFileSync(
      "package.json",
      JSON.stringify({ scripts: { ...getProjectTasks(runtime), "sda:fix": "node fix.cjs" } }),
    );
    writeFileSync(
      "fix.cjs",
      `const fs = require("node:fs");
fs.appendFileSync("fix-runs.txt", "fix\\n");
${phase === "fixing" ? 'fs.writeFileSync("ready", ""); setInterval(() => {}, 1000);' : ""}
`,
    );
    writeFileSync(
      "sda/main.ts",
      'import { writeFileSync } from "node:fs";\nwriteFileSync("ready", "");\nsetInterval(() => {}, 1000);\n',
    );
    const command = runtime === "bun" ? "bun" : process.execPath;
    const child = spawn(
      command,
      [runner, ...(mode === "watch" ? ["--watch"] : []), "sda/main.ts"],
      {
        stdio: "ignore",
      },
    );
    const closed = once(child, "close");
    try {
      await vi.waitFor(() => expect(existsSync("ready")).toBe(true));
      const competingRuntime = runtime === "node" && hasBun ? "bun" : process.execPath;
      const claim = `.sda-cache/lock/${readdirSync(".sda-cache/lock")[0]}/owner.json`;
      const owner = readFileSync(claim, "utf8");
      writeFileSync(".sda-cache/cached.json", "{}");
      const cleaned = spawnSync(competingRuntime, [runner, "--clean"], { encoding: "utf8" });
      expect(cleaned.status, cleaned.stderr).toBe(0);
      expect(existsSync(".sda-cache/cached.json")).toBe(false);
      expect(readFileSync(claim, "utf8")).toBe(owner);
      const status = spawnSync(runtime === "bun" ? "bun" : npm, ["run", "sda:status"], {
        encoding: "utf8",
      });
      expect(status.status, status.stderr).toBe(1);
      expect(status.stdout).toContain(
        mode === "watch" ? "SDA watcher is running" : "SDA analysis is running",
      );
      expect(status.stdout).toContain(`PID ${child.pid}`);
      if (mode === "watch") {
        expect(status.stdout).toContain("you can keep editing.");
        const run = runtime === "bun" ? "bun run" : "npm run";
        expect(status.stdout).toContain(
          `start with ${run} sda:test. If formatting or lint checks fail, use ${run} sda:fix`,
        );
        expect(status.stdout).not.toContain("Ctrl+C");
      } else {
        expect(status.stdout).toContain("after 3 seconds");
        expect(status.stdout).toContain("after 9 seconds, then every 27 seconds");
      }
      expect(lockPids()).toEqual([child.pid]);
      for (const args of [
        ["--watch", "sda/main.ts"],
        [mode === "watch" ? "sda/other.ts" : "sda/main.ts"],
      ]) {
        const competing = spawnSync(competingRuntime, [runner, ...args], {
          encoding: "utf8",
          timeout: 5000,
        });
        expect(competing.status, competing.stderr).toBe(1);
        expect(competing.stderr).toContain(
          `${runtime === "bun" ? "bun" : "npm"} run sda${mode === "watch" ? ":watch" : ""} is already running`,
        );
        expect(competing.stderr).toContain(`PID ${child.pid}`);
        expect(lockPids()).toEqual([child.pid]);
      }
      expect(readFileSync("fix-runs.txt", "utf8")).toBe("fix\n");
    } finally {
      child.kill("SIGTERM");
      await closed;
    }
    expect(lockPids()).toEqual([]);
  });

  test.skipIf(windows || (runtime === "bun" && !hasBun))(
    `${runtime}: sda fixes before one execution, reloads the environment, and returns failures`,
    () => {
      mkdirSync("sda");
      symlinkSync(installedModules, "node_modules", "dir");
      writeFileSync(".env", "SDA_ONCE_TEST=first\n");
      writeFileSync(
        "package.json",
        JSON.stringify({
          type: "module",
          scripts: { ...getProjectTasks(runtime), "sda:fix": "node fix.cjs" },
        }),
      );
      writeFileSync(
        "fix.cjs",
        `const fs = require("node:fs");
fs.appendFileSync("runs.txt", "fix\\n");
if (fs.existsSync("fail-fix")) process.exit(2);
`,
      );
      writeFileSync(
        "sda/main.ts",
        `import { appendFileSync, existsSync, readdirSync } from "node:fs";
if (readdirSync(".sda-cache/lock").length !== 1) throw new Error("Single execution must hold the lock");
appendFileSync("runs.txt", (process.versions.bun ? "bun" : "node") + ":" + process.env.SDA_ONCE_TEST + "\\n");
if (existsSync("fail-analysis")) process.exit(3);
`,
      );
      const run = () => {
        const result = spawnSync(runtime === "bun" ? "bun" : npm, ["run", "sda"], {
          encoding: "utf8",
          timeout: 5000,
        });
        expect(result.error, result.stdout + result.stderr).toBeUndefined();
        expect(lockPids()).toEqual([]);
        expect(readdirSync(".sda-cache")).toEqual(["lock"]);
        return result;
      };
      expect(run().status).toBe(0);
      let expected = `fix\n${runtime}:first\n`;
      expect(readFileSync("runs.txt", "utf8")).toBe(expected);
      writeFileSync(".env", "SDA_ONCE_TEST=second\n");
      expect(run().status).toBe(0);
      expected += `fix\n${runtime}:second\n`;
      expect(readFileSync("runs.txt", "utf8")).toBe(expected);
      writeFileSync("fail-fix", "");
      expect(run().status).toBe(2);
      expected += "fix\n";
      expect(readFileSync("runs.txt", "utf8")).toBe(expected);
      rmSync("fail-fix");
      writeFileSync("fail-analysis", "");
      expect(run().status).toBe(3);
      expect(readFileSync("runs.txt", "utf8")).toBe(expected + `fix\n${runtime}:second\n`);
    },
    15000,
  );

  test.skipIf(runtime === "bun" && !hasBun)(
    `${runtime}: sda:watch shares one completed result with requests from sda`,
    async () => {
      mkdirSync("sda");
      writeFileSync(".env", "");
      symlinkSync(installedModules, "node_modules", windows ? "junction" : "dir");
      ProjectManifest.open().updateTasks({
        ...getProjectTasks(runtime),
        "sda:fix": "node fix.cjs",
      });
      writeFileSync("fix.cjs", 'console.log("analysis checks passed");');
      writeFileSync("label.txt", "initial");
      writeFileSync("hold-initial", "");
      writeFileSync("hold-requested", "");
      writeFileSync(
        "sda/main.ts",
        `import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
const label = readFileSync("label.txt", "utf8");
appendFileSync("runs.txt", "start " + label + "\\n");
console.log("analysis: " + label);
console.error("stderr: " + label);
while (existsSync("hold-" + label)) await delay(20);
appendFileSync("runs.txt", "end " + label + "\\n");
if (label === "failure") process.exitCode = 7;
`,
      );

      const command = runtime === "bun" ? "bun" : process.execPath;
      const watcher = spawn(command, [runner, "--watch", "sda/main.ts"]);
      const watcherClosed = once(watcher, "close");
      let live = "";
      for (const stream of [watcher.stdout, watcher.stderr]) {
        stream.on("data", (chunk: Buffer) => {
          live += chunk.toString();
        });
      }
      const manager = runtime === "bun" ? "bun" : npm;
      const shell = windows && runtime === "node";
      let requesterClosed: ReturnType<typeof once> | undefined;

      try {
        await vi.waitFor(() => expect(live).toContain("analysis: initial"), { timeout: 5000 });
        const directory = join(".sda-cache/lock", readdirSync(".sda-cache/lock")[0]);
        const owner = join(directory, "owner.json");
        const record = readFileSync(owner, "utf8");
        const modified = statSync(owner).mtimeMs;
        expect(JSON.parse(record)).toMatchObject({ watcherReady: true });
        await vi.waitFor(() => expect(statSync(owner).mtimeMs).toBeGreaterThan(modified), {
          timeout: 3000,
        });
        expect(readFileSync(owner, "utf8")).toBe(record);
        const result = join(directory, "watch-result.jsonl");
        expect(existsSync(result)).toBe(false);
        writeFileSync("label.txt", "requested");
        const requester = spawn(manager, ["run", "sda"], { shell });
        requesterClosed = once(requester, "close");
        let stdout = "";
        let stderr = "";
        requester.stdout.on("data", (chunk: Buffer) => {
          stdout += chunk.toString();
        });
        requester.stderr.on("data", (chunk: Buffer) => {
          stderr += chunk.toString();
        });
        await vi.waitFor(() => expect(stdout).toContain("Requesting an analysis run"), {
          timeout: 5000,
        });
        expect(readFileSync("runs.txt", "utf8")).toBe("start initial\n");
        rmSync("hold-initial");
        await vi.waitFor(() => expect(live).toContain("analysis: requested"), { timeout: 5000 });
        expect(readFileSync(result, "utf8")).toContain("analysis: initial");
        expect(readFileSync(result, "utf8")).not.toContain("analysis: requested");
        expect(stdout).not.toContain("analysis: requested");
        rmSync("hold-requested");
        await requesterClosed;
        expect(requester.exitCode, stdout + stderr).toBe(0);
        expect(stdout).toContain("analysis checks passed");
        expect(stdout).toContain("analysis: requested");
        expect(stdout).not.toContain("analysis: initial");
        expect(stderr).toContain("stderr: requested");
        expect(readFileSync(result, "utf8")).toContain("analysis: requested");
        expect(readdirSync(directory).sort()).toEqual(["owner.json", "watch-result.jsonl"]);

        writeFileSync("label.txt", "failure");
        const failed = spawnSync(manager, ["run", "sda"], {
          shell,
          encoding: "utf8",
          timeout: 7000,
        });
        expect(failed.status, failed.stdout + failed.stderr).toBe(7);
        expect(failed.stdout).toContain("analysis: failure");
        expect(failed.stderr).toContain("stderr: failure");
        expect(readFileSync(result, "utf8")).toContain("analysis: failure");
        expect(readdirSync(directory).sort()).toEqual(["owner.json", "watch-result.jsonl"]);
        expect(readFileSync("runs.txt", "utf8")).toBe(
          "start initial\nend initial\nstart requested\nend requested\nstart failure\nend failure\n",
        );
      } finally {
        if (windows && watcher.pid)
          spawnSync("taskkill", ["/PID", String(watcher.pid), "/T", "/F"], { stdio: "ignore" });
        else watcher.kill("SIGTERM");
        await watcherClosed;
        await requesterClosed;
      }
      if (!windows) expect(lockPids()).toEqual([]);
    },
    25000,
  );

  test.skipIf(process.platform === "win32" || (runtime === "bun" && !hasBun))(
    `${runtime}: lock identifies the runner, prevents duplicates, and is released on shutdown`,
    async () => {
      mkdirSync("sda");
      writeFileSync(".env", "");
      writeFileSync("sda/main.ts", "");
      writeFileSync("fix.cjs", "");
      writeFileSync("package.json", JSON.stringify({ scripts: { "sda:fix": "node fix.cjs" } }));
      const command = runtime === "bun" ? "bun" : process.execPath;
      const args = [runner, "--watch", "sda/main.ts"];
      const child = spawn(command, args, { stdio: "ignore" });
      const closed = once(child, "close");
      try {
        await vi.waitFor(() => expect(lockPids()).toEqual([child.pid]));
        const duplicate = spawnSync(command, args, { encoding: "utf8" });
        expect(duplicate.status).toBe(1);
        expect(duplicate.stderr).toContain(
          `${runtime === "bun" ? "bun" : "npm"} run sda:watch is already running and watching this project's files`,
        );
        expect(duplicate.stderr).toContain(`PID ${child.pid}`);
        expect(duplicate.stderr).toContain("stop it with Ctrl+C");
        expect(lockPids()).toEqual([child.pid]);
      } finally {
        child.kill("SIGTERM");
        await closed;
      }
      expect(lockPids()).toEqual([]);

      // Recreate a claim left by a crash using a process known to have exited.
      mkdirSync(`.sda-cache/lock/${child.pid}-00000000-0000-0000-0000-000000000000`);
      const restarted = spawn(command, args, { stdio: "ignore" });
      const restartedClosed = once(restarted, "close");
      try {
        await vi.waitFor(() => expect(lockPids()).toEqual([restarted.pid]));
        expect(spawnSync(command, args).status).toBe(1);
        expect(lockPids()).toEqual([restarted.pid]);
      } finally {
        restarted.kill("SIGTERM");
        await restartedClosed;
      }
      expect(lockPids()).toEqual([]);
    },
    10000,
  );

  test.skipIf(process.platform === "win32" || (runtime === "bun" && !hasBun))(
    `${runtime}: folders and explicit files trigger fixed runs without a resolver`,
    async () => {
      mkdirSync("sda/helpers", { recursive: true });
      mkdirSync("sda/data");
      mkdirSync("sda/output");
      symlinkSync(installedModules, "node_modules", "dir");
      writeFileSync(".gitignore", "node_modules/\nsda/output/\n.sda-cache/\n");
      writeFileSync(
        "package.json",
        JSON.stringify({ type: "module", scripts: getProjectTasks(runtime) }),
      );
      writeFileSync(
        ".oxlintrc.json",
        JSON.stringify({
          options: { typeAware: true, typeCheck: true },
          rules: { "no-debugger": "error" },
        }),
      );
      writeFileSync(
        ".oxfmtrc.json",
        JSON.stringify({ ignorePatterns: ["sda/data/**", "sda/output/**"] }),
      );
      writeFileSync(
        "tsconfig.json",
        JSON.stringify({
          compilerOptions: {
            target: "ES2023",
            module: "NodeNext",
            strict: true,
            noEmit: true,
            allowImportingTsExtensions: true,
            types: ["node"],
            skipLibCheck: true,
          },
          include: ["sda/**/*.ts"],
        }),
      );
      writeFileSync(".env", "SDA_WATCH_TEST=loaded\n");
      writeFileSync(
        "sda/main.ts",
        'import { appendFileSync } from "node:fs";\nimport { value } from "./helpers/value.ts";\nimport "../external.ts";\nvoid value;\nappendFileSync("sda/output/runs.txt", `${process.env.SDA_WATCH_TEST}\\n`);\n',
      );
      writeFileSync("external.ts", "export const external = 1;\n");
      writeFileSync("extra.txt", "one");
      const helper = "sda/helpers/value.ts";
      writeFileSync(helper, 'export const value: number = "invalid";\n');
      const child = spawn(
        runtime === "bun" ? "bun" : "npm",
        ["run", "sda:watch", "--", "shared", "extra.txt"],
        {
          detached: true,
          stdio: ["ignore", "pipe", "pipe"],
          env: standaloneEnv,
        },
      );
      let output = "";
      let expected = "";
      child.stdout.on("data", (data: Buffer) => (output += data.toString()));
      child.stderr.on("data", (data: Buffer) => (output += data.toString()));
      const waitForError = () =>
        vi.waitFor(() => expect(output).toContain("Fix failed. Waiting for changes..."), {
          timeout: 10000,
        });
      const waitForRun = async (environment = "loaded") => {
        expected += `${environment}\n`;
        await vi.waitFor(
          () => {
            expect(existsSync("sda/output/runs.txt"), output).toBe(true);
            expect(readFileSync("sda/output/runs.txt", "utf8"), output).toBe(expected);
          },
          { timeout: 10000 },
        );
      };
      const expectNoRun = async () => {
        await delay(500);
        expect(output).not.toContain("Running SDA checks and analysis...");
        expect(readFileSync("sda/output/runs.txt", "utf8")).toBe(expected);
      };
      try {
        await waitForError();
        expect(output).toContain("2322");
        expect(output).not.toContain("\u001b[2J");
        expect(existsSync("sda/output/runs.txt")).toBe(false);
        writeFileSync(helper, "export const value:number=1\n");
        await waitForRun();
        expect(readFileSync(helper, "utf8")).toBe("export const value: number = 1;\n");
        expect(existsSync("scripts")).toBe(false);
        expect(existsSync("sda/.sda.pid")).toBe(false);
        output = "";
        const claim = `.sda-cache/lock/${readdirSync(".sda-cache/lock")[0]}/owner.json`;
        writeFileSync(claim, readFileSync(claim, "utf8"));
        await expectNoRun();
        writeFileSync(helper, 'export const value: number = "invalid again";\n');
        await waitForError();
        expect(readFileSync("sda/output/runs.txt", "utf8")).toBe(expected);
        writeFileSync(helper, "export const value: number = 2;\n");
        await waitForRun();
        output = "";
        // Even an imported file outside the selected folders must not trigger a run.
        writeFileSync("external.ts", "export const external = 2;\n");
        writeFileSync("sda/output/result.json", "{}");
        writeFileSync("tsconfig.json", readFileSync("tsconfig.json", "utf8") + "\n");
        await expectNoRun();
        writeFileSync("sda/unrelated.ts", "export const unrelated = 1;\n");
        await waitForRun();
        mkdirSync("sda/nested/deep", { recursive: true });
        writeFileSync("sda/nested/deep/notes.txt", "one");
        await waitForRun();
        writeFileSync("sda/nested/deep/notes.txt", "two");
        await waitForRun();
        writeFileSync("sda/data/input.json", "{}");
        await waitForRun();
        // Sparse datasets larger than readFile's limit must never be read by the watcher.
        writeFileSync("sda/data/large.bin", "");
        truncateSync("sda/data/large.bin", 3 * 1024 ** 3);
        await waitForRun();
        writeFileSync("extra.txt", "two");
        await waitForRun();
        // Watch paths can be created later, removed, and restored.
        mkdirSync("shared/deep", { recursive: true });
        writeFileSync("shared/deep/notes.txt", "one");
        await waitForRun();
        renameSync("shared", "shared.saved");
        await waitForRun();
        renameSync("shared.saved", "shared");
        await waitForRun();
        writeFileSync("shared/deep/notes.txt", "two");
        await waitForRun();
        writeFileSync(".env", "SDA_WATCH_TEST=changed\n");
        await waitForRun("changed");
        output = "";
        renameSync(helper, "helper.saved");
        await waitForError();
        renameSync("helper.saved", helper);
        await waitForRun("changed");
        writeFileSync("replacement.ts", "export const value = 3;\n");
        renameSync("replacement.ts", helper);
        await waitForRun("changed");
        output = "";
        await expectNoRun();
        const main = readFileSync("sda/main.ts", "utf8");
        writeFileSync("sda/main.ts", main + "debugger;\n");
        await waitForError();
        expect(output).toContain("no-debugger");
        expect(readFileSync("sda/output/runs.txt", "utf8")).toBe(expected);
        writeFileSync("sda/main.ts", main);
        await waitForRun("changed");
        expect(existsSync("sda/main.js")).toBe(false);
      } finally {
        if (child.pid && child.exitCode === null && child.signalCode === null) {
          const closed = once(child, "close");
          process.kill(-child.pid, "SIGTERM");
          await closed;
        }
      }
    },
    60000,
  );
}

for (const runtime of ["node", "bun"] as const) {
  test.skipIf(runtime === "bun" && !hasBun)(
    `${runtime}: test watch mode reruns the test script after failure and ignores output`,
    async () => {
      createFolderStructure([]);
      symlinkSync(installedModules, "node_modules", windows ? "junction" : "dir");
      writeFileSync(
        "package.json",
        JSON.stringify({
          scripts: { ...getProjectTasks(runtime), "sda:test": "node checks.cjs" },
        }),
      );
      writeFileSync(
        "checks.cjs",
        'const { appendFileSync, readFileSync } = require("node:fs");\n' +
          'const state = readFileSync("sda/test/state.txt", "utf8");\n' +
          'appendFileSync("sda/output/runs.txt", state + "\\n");\n' +
          'if (state === "failed") process.exitCode = 1;\n',
      );
      writeFileSync("sda/test/state.txt", "failed");
      const child = spawn(runtime === "bun" ? "bun" : npm, ["run", "sda:test:watch"], {
        shell: windows && runtime === "node",
        detached: !windows,
        stdio: "pipe",
        env: standaloneEnv,
      });
      const closed = once(child, "close");
      let output = "";
      child.stdout.on("data", (data: Buffer) => (output += data.toString()));
      child.stderr.on("data", (data: Buffer) => (output += data.toString()));
      const waitForRuns = (expected: string) =>
        vi.waitFor(
          () => {
            expect(existsSync("sda/output/runs.txt"), output).toBe(true);
            expect(readFileSync("sda/output/runs.txt", "utf8"), output).toBe(expected);
          },
          { timeout: 10000 },
        );
      try {
        await waitForRuns("failed\n");
        await vi.waitFor(() =>
          expect(output).toContain(
            "SDA checks and tests failed (exit code 1). Waiting for changes...",
          ),
        );
        expect(output).toContain("Watching SDA for changes...");
        expect(output).toContain("Running SDA checks and tests...");
        writeFileSync("sda/test/state.txt", "recovered");
        await waitForRuns("failed\nrecovered\n");
        await vi.waitFor(() =>
          expect(output).toContain("SDA checks and tests passed. Waiting for changes..."),
        );
        expect(output).not.toContain("\u001b[2J");
        writeFileSync("sda/output/ignored.txt", "result");
        await delay(500);
        expect(readFileSync("sda/output/runs.txt", "utf8")).toBe("failed\nrecovered\n");
        expect(existsSync(".sda-cache/lock")).toBe(false);
      } finally {
        if (child.pid && child.exitCode === null && child.signalCode === null) {
          if (windows)
            spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
          else process.kill(-child.pid, "SIGTERM");
        }
        await closed;
      }
    },
    30000,
  );

  test.skipIf(runtime === "bun" && !hasBun)(
    `${runtime}: watch mode reruns on code and data edits without watching output`,
    async () => {
      mkdirSync("sda/data", { recursive: true });
      mkdirSync("sda/output");
      writeFileSync(".env", "");
      writeFileSync("package.json", JSON.stringify({ scripts: { "sda:fix": "node fix.cjs" } }));
      writeFileSync("fix.cjs", "");
      const main = (value: string) =>
        `import { appendFileSync } from "node:fs"; appendFileSync("sda/output/runs.txt", ${JSON.stringify(value + "\n")});\n`;
      writeFileSync("sda/main.ts", main("first"));
      const child = spawn(
        runtime === "bun" ? "bun" : process.execPath,
        [runner, "--watch", "sda/main.ts", "sda", ".env", "--ignore", "sda/output"],
        { stdio: ["ignore", "pipe", "pipe"] },
      );
      const closed = once(child, "close");
      let output = "";
      child.stdout.on("data", (data: Buffer) => (output += data.toString()));
      child.stderr.on("data", (data: Buffer) => (output += data.toString()));
      const waitForRuns = (expected: string) =>
        vi.waitFor(() => expect(readFileSync("sda/output/runs.txt", "utf8")).toBe(expected), {
          timeout: 10000,
        });
      try {
        await waitForRuns("first\n");
        await vi.waitFor(() =>
          expect(output).toContain("SDA analysis completed. Waiting for changes..."),
        );
        expect(output).toContain("Watching SDA for changes...");
        expect(output).toContain("Running SDA checks and analysis...");
        writeFileSync("sda/main.ts", main("second"));
        await waitForRuns("first\nsecond\n");
        writeFileSync("sda/data/new.csv", "new data\n");
        await waitForRuns("first\nsecond\nsecond\n");
        writeFileSync("sda/output/result.json", "{}");
        await delay(500);
        expect(readFileSync("sda/output/runs.txt", "utf8")).toBe("first\nsecond\nsecond\n");
        expect(output).not.toContain("\u001b[2J");
      } finally {
        child.kill("SIGTERM");
        await closed;
      }
    },
    30000,
  );
}

for (const scenario of ["batch", "missing", "symlink"] as const) {
  test.skipIf(windows && scenario === "symlink")(
    `watch mode reconciles ${scenario} notifications`,
    async () => {
      mkdirSync("sda/data", { recursive: true });
      writeFileSync("sda/data/input.csv", "initial");
      writeFileSync(".env", "");
      writeFileSync("package.json", JSON.stringify({ scripts: { "sda:fix": "node fix.cjs" } }));
      writeFileSync("fix.cjs", 'require("node:fs").appendFileSync("fixes.txt", "fix\\n");');
      writeFileSync(
        "sda/main.ts",
        'import { appendFileSync } from "node:fs"; appendFileSync("runs.txt", "run\\n");',
      );
      // Deliver a controlled subset of events through the actual runner callback.
      // This makes delayed paths and dropped notifications deterministic on all OSes.
      writeFileSync(
        "preload.cjs",
        `const fs = require("node:fs");
const { EventEmitter } = require("node:events");
const { resolve } = require("node:path");
const listeners = new Map();
fs.watch = (directory, _options, listener) => {
  listeners.set(directory, listener);
  const watcher = new EventEmitter();
  watcher.close = () => {};
  return watcher;
};
require("node:module").syncBuiltinESMExports();
setInterval(() => {
  if (!fs.existsSync("notify.json")) return;
  const event = JSON.parse(fs.readFileSync("notify.json", "utf8"));
  fs.rmSync("notify.json");
  listeners.get(resolve("sda"))("rename", event.name);
  if (event.replaceDirectory) {
    fs.renameSync("sda/data", "saved-data");
    fs.symlinkSync("data", "sda/data", "dir");
  }
}, 10);
`,
      );
      const child = spawn(
        process.execPath,
        ["--require", resolve("preload.cjs"), runner, "--watch", "sda/main.ts", "sda"],
        { stdio: ["ignore", "ignore", "pipe"] },
      );
      const closed = once(child, "close");
      let output = "";
      child.stderr.on("data", (data: Buffer) => (output += data.toString()));
      const notify = (event: { name: string; replaceDirectory?: boolean }) => {
        writeFileSync("notify.tmp", JSON.stringify(event));
        renameSync("notify.tmp", "notify.json");
      };
      try {
        await vi.waitFor(() => expect(readFileSync("runs.txt", "utf8")).toBe("run\n"), {
          timeout: 10000,
        });
        if (scenario === "batch") {
          for (let n = 0; n < 12; n++) writeFileSync(`sda/data/${n}.csv`, "new data");
          notify({ name: "data/0.csv" });
        } else if (scenario === "missing") {
          writeFileSync("sda/data/input.csv", "updated without its own notification");
          notify({ name: "data/deleted-temporary.csv" });
        } else {
          notify({ name: "data/input.csv", replaceDirectory: true });
        }
        await vi.waitFor(
          () => expect(readFileSync("runs.txt", "utf8"), output).toBe("run\nrun\n"),
          { timeout: 5000 },
        );
        await delay(100);
        expect(child.exitCode, output).toBeNull();
        expect(readFileSync("fixes.txt", "utf8")).toBe("fix\nfix\n");
      } finally {
        child.kill("SIGTERM");
        await closed;
      }
    },
    15000,
  );
}

test.skipIf(process.platform === "win32").each(["fixing", "analysis"])(
  "runner discards stale check results and cleans up during %s",
  async (phase) => {
    mkdirSync("sda");
    writeFileSync(".env", "");
    writeFileSync("package.json", JSON.stringify({ scripts: { "sda:fix": "node fix.cjs" } }));
    // Control fix completion to make an edit during checking deterministic.
    writeFileSync(
      "fix.cjs",
      `const fs = require("node:fs");
fs.writeFileSync("fixer.pid", String(process.pid));
fs.appendFileSync("checks.txt", "check\\n");
const timer = setInterval(() => {
  if (fs.existsSync("release-check")) { clearInterval(timer); process.exit(0); }
}, 20);
`,
    );
    writeFileSync(
      "sda/main.ts",
      `import { writeFileSync } from "node:fs";
writeFileSync("analysis.pid", String(process.pid));
setInterval(() => {}, 1000);
`,
    );
    const child = spawn(process.execPath, [runner, "--watch", "sda/main.ts", ".env"], {
      stdio: "ignore",
    });
    const closed = once(child, "close");
    try {
      await vi.waitFor(() => expect(readFileSync("checks.txt", "utf8")).toBe("check\n"));
      expect(lockPids()).toEqual([child.pid]);
      if (phase === "fixing") {
        const fixerPid = Number(readFileSync("fixer.pid", "utf8"));
        child.kill("SIGINT");
        await closed;
        expect(lockPids()).toEqual([]);
        expect(() => process.kill(fixerPid, 0)).toThrow();
        return;
      }
      writeFileSync("sda/main.ts", readFileSync("sda/main.ts", "utf8") + "\n// changed\n");
      await delay(250);
      writeFileSync("release-check", "");
      await vi.waitFor(() => expect(existsSync("analysis.pid")).toBe(true));
      expect(readFileSync("checks.txt", "utf8")).toBe("check\ncheck\n");
      const analysisPid = Number(readFileSync("analysis.pid", "utf8"));
      child.kill("SIGINT");
      await closed;
      expect(lockPids()).toEqual([]);
      expect(() => process.kill(analysisPid, 0)).toThrow();
    } finally {
      child.kill("SIGTERM");
      await closed;
    }
  },
  15000,
);

test.skipIf(process.platform === "win32").each(["shutdown", "restart"])(
  "runner terminates descendants that ignore SIGTERM before %s completes",
  async (action) => {
    mkdirSync("sda");
    writeFileSync(".env", "");
    writeFileSync("package.json", JSON.stringify({ scripts: { "sda:fix": "node fix.cjs" } }));
    writeFileSync("fix.cjs", "");
    writeFileSync(
      "worker.cjs",
      `const fs = require("node:fs");
process.on("SIGTERM", () => {});
fs.appendFileSync("workers.txt", process.pid + "\\n");
setInterval(() => fs.appendFileSync("heartbeat-" + process.pid, "."), 20);
`,
    );
    writeFileSync(
      "sda/main.ts",
      `import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
if (existsSync("workers.txt")) {
  for (const pid of readFileSync("workers.txt", "utf8").trim().split("\\n").map(Number)) {
    try { process.kill(pid, 0); writeFileSync("overlap", "yes"); } catch {}
  }
}
spawn(process.execPath, ["worker.cjs"], { stdio: "ignore" });
setInterval(() => {}, 1000);
`,
    );
    const child = spawn(process.execPath, [runner, "--watch", "sda/main.ts", ".env"], {
      stdio: "ignore",
    });
    const closed = once(child, "close");
    const workers = () =>
      existsSync("workers.txt")
        ? readFileSync("workers.txt", "utf8").trim().split("\n").map(Number)
        : [];
    const expectStopped = (pid: number) =>
      vi.waitFor(() => expect(() => process.kill(pid, 0)).toThrow(), { timeout: 3000 });
    try {
      await vi.waitFor(() => expect(workers()).toHaveLength(1), { timeout: 5000 });
      if (action === "restart") {
        writeFileSync("sda/main.ts", readFileSync("sda/main.ts", "utf8") + "\n// changed\n");
        await vi.waitFor(() => expect(workers()).toHaveLength(2), { timeout: 5000 });
        expect(existsSync("overlap")).toBe(false);
        await expectStopped(workers()[0]);
      }
      child.kill("SIGTERM");
      await closed;
      for (const pid of workers()) await expectStopped(pid);
    } finally {
      child.kill("SIGTERM");
      await closed;
      // Clean up leaked workers even when the regression assertion fails.
      for (const pid of workers()) {
        try {
          process.kill(pid, "SIGKILL");
        } catch (error) {
          expect(error).toHaveProperty("code", "ESRCH");
        }
      }
    }
  },
  15000,
);
