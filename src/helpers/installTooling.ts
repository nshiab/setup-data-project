import type { ProjectManifest } from "./projectManifest.ts";
import type { Runtime } from "./getRuntime.ts";
import { installPackages } from "./installPackages.ts";
import metadata from "../../package.json" with { type: "json" };
const tools = ["oxfmt", "oxlint", "oxlint-tsgolint", "@types/node"];
export async function installTooling(manifest: ProjectManifest, runtime: Runtime): Promise<void> {
  const runtimeTools = runtime === "bun" ? [...tools, "@types/bun"] : tools;
  const installed = manifest.getInstalledPackages();
  await installPackages(
    [
      ...runtimeTools.filter((pkg) => !installed.includes(pkg)).map((pkg) => `${pkg}@latest`),
      ...(installed.includes(metadata.name) ? [] : [`${metadata.name}@${metadata.version}`]),
    ],
    { development: true },
  );
}
