import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { delimiter, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { c } from "tar";

const repository = fileURLToPath(new URL("../..", import.meta.url));
const defaultEntry = join(repository, "src/main.ts");

export async function setupCliFixture(entry = defaultEntry) {
  const fixture = mkdtempSync(join(process.cwd(), "setup-cli-fixture-"));
  mkdirSync(join(fixture, "docs"));
  const archive = join(fixture, "documentation.tar.gz");
  for (const path of ["README.md", "LICENSE", "llms.txt", "docs/example.md"])
    writeFileSync(join(fixture, path), "# Example API\n");
  await c({ gzip: true, cwd: fixture, file: archive }, [
    "README.md",
    "LICENSE",
    "llms.txt",
    "docs",
  ]);
  const preload = join(fixture, "fetch.mjs");
  writeFileSync(
    preload,
    `import { readFileSync } from "node:fs";
globalThis.fetch = async (url) => {
  if (url.endsWith("/documentation.tar.gz"))
    return new Response(readFileSync(${JSON.stringify(archive)}));
  if (url.endsWith("/docs-cache/observable-plot/0.6.18/llm.md"))
    return new Response(readFileSync(${JSON.stringify(join(repository, "docs-cache/observable-plot/0.6.18/llm.md"))}));
  throw new Error("Unexpected network request " + url);
};
`,
  );
  const packageManager = join(fixture, "npm");
  writeFileSync(
    packageManager,
    `#!/usr/bin/env node
const { mkdirSync, readFileSync, symlinkSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const [command, ...args] = process.argv.slice(2);
if (command !== "install" || args.length === 0) throw new Error("Unexpected npm command");
const manifest = JSON.parse(readFileSync("package.json", "utf8"));
const key = args[0] === "--save-dev" ? "devDependencies" : "dependencies";
if (key === "devDependencies") args.shift();
manifest[key] ??= {};
for (const arg of args) {
  const separator = arg.lastIndexOf("@");
  const name = separator > 0 ? arg.slice(0, separator) : arg;
  const specifier = separator > 0 ? arg.slice(separator + 1) : "latest";
  const version = specifier !== "latest" ? specifier :
    name === "@observablehq/plot" ? "0.6.18" : "6.0.0";
  manifest[key][name] = version;
  const directory = join("node_modules", name);
  if (name === "oxfmt") {
    mkdirSync("node_modules", { recursive: true });
    symlinkSync(${JSON.stringify(join(repository, "node_modules/oxfmt"))}, directory,
      process.platform === "win32" ? "junction" : "dir");
  } else {
    mkdirSync(directory, { recursive: true });
    writeFileSync(join(directory, "package.json"), JSON.stringify({ name, version }));
  }
}
writeFileSync("package.json", JSON.stringify(manifest, null, 2) + "\\n");
`,
    { mode: 0o755 },
  );
  // npm.cmd is resolved through the shell on Windows.
  if (process.platform === "win32")
    writeFileSync(join(fixture, "npm.cmd"), `@"${process.execPath}" "${packageManager}" %*\r\n`);

  return (destination: string, ...args: string[]) =>
    execFileSync(process.execPath, ["--import", pathToFileURL(preload).href, entry, ...args], {
      cwd: destination,
      encoding: "utf8",
      env: { ...process.env, PATH: [fixture, process.env.PATH].join(delimiter) },
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 5000,
    });
}
