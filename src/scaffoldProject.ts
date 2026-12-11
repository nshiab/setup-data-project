import { execFileSync, spawnSync } from "node:child_process";
import { lstatSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createFolderStructure } from "./helpers/createFolderStructure.ts";
import { DATA_INTAKE_GUIDE_PATH } from "./helpers/ensureAgentGuides.ts";
import { ensureAgents } from "./helpers/ensureAgents.ts";
import { ensureEnvFile } from "./helpers/ensureEnvFile.ts";
import { ensureGitignore } from "./helpers/ensureGitignore.ts";
import {
  EVIDENCE_INTAKE_GUIDE_PATH,
  hasInvestigativeGuidance,
} from "./helpers/ensureInvestigativeGuide.ts";
import { ensureReadme } from "./helpers/ensureReadme.ts";
import { ensureTooling } from "./helpers/ensureTooling.ts";
import { ensureVscode } from "./helpers/ensureVscode.ts";
import { getProjectTasks } from "./helpers/getProjectTasks.ts";
import { getRuntime, type Runtime } from "./helpers/getRuntime.ts";
import { FULL_SDA, getInstalledPackageConfigs } from "./helpers/packageRegistry.ts";
import { ProjectManifest } from "./helpers/projectManifest.ts";

export interface ScaffoldOptions {
  investigative?: boolean;
  runtime?: Runtime;
}

/** Generate project files on disk using dependencies provided by the caller. */
export function scaffoldProject(
  destination: string,
  { investigative: requestedInvestigation = false, runtime = getRuntime() }: ScaffoldOptions = {},
): void {
  const directory = resolve(destination);
  const investigative = requestedInvestigation || hasInvestigativeGuidance(directory);
  const existingProject =
    investigative &&
    (statSync(join(directory, "sda"), { throwIfNoEntry: false })?.isDirectory() ?? false);
  mkdirSync(directory, { recursive: true });
  const manifest = ProjectManifest.open(directory);
  manifest.updateTasks(getProjectTasks(runtime));
  const declaredPackages = manifest.getInstalledPackages();
  if (investigative) declaredPackages.push(FULL_SDA);
  const libraries = getInstalledPackageConfigs(declaredPackages).map((pkg) => pkg.value);

  ensureTooling(runtime, directory);
  createFolderStructure(libraries, directory);
  ensureGitignore(directory, investigative);
  ensureEnvFile(directory);
  ensureVscode(directory);
  ensureReadme(runtime, libraries, directory);
  ensureAgents(runtime, libraries, { directory, investigative });

  if (investigative) {
    const sources = join(directory, "sources");
    mkdirSync(sources, { recursive: true });
    const index = join(sources, "README.md");
    if (lstatSync(index, { throwIfNoEntry: false }) === undefined)
      writeFileSync(
        index,
        `# Source index

Record each dataset or other original here with a stable, unique source ID such as \`S001\`. Include its path relative to \`sda/data/\`, review status, and links to the original file and \`sources/<source-id>/summary.md\`.

For datasets, follow the [Data intake guide](../${DATA_INTAKE_GUIDE_PATH}). For other originals, follow the [Evidence intake guide](../${EVIDENCE_INTAKE_GUIDE_PATH}).
`,
        { flag: "wx" },
      );
    initializeGit(directory, existingProject);
  }
}

function initializeGit(directory: string, existingProject: boolean) {
  if (lstatSync(join(directory, ".git"), { throwIfNoEntry: false }) !== undefined) return;

  const localVariables = new Set(
    execFileSync("git", ["rev-parse", "--local-env-vars"], { cwd: directory, encoding: "utf8" })
      .trim()
      .split(/\r?\n/),
  );
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !localVariables.has(name.toUpperCase())),
  );
  if (existingProject) {
    const enclosingRepository = spawnSync("git", ["rev-parse", "--is-inside-work-tree"], {
      cwd: directory,
      env,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    if (enclosingRepository.status === 0 && enclosingRepository.stdout.trim() === "true") return;
  }
  execFileSync("git", ["init", "--quiet"], { cwd: directory, env, stdio: "pipe" });
}
