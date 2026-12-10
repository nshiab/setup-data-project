import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isObject } from "./jsonObject.ts";
export class ProjectManifest {
  #config: Record<string, unknown>;
  readonly #path: string;
  private constructor(path: string, config: Record<string, unknown>) {
    this.#path = path;
    this.#config = config;
  }
  static open(directory = "."): ProjectManifest {
    return ProjectManifest.read(join(directory, "package.json"));
  }
  private static read(path: string): ProjectManifest {
    if (!existsSync(path))
      return new ProjectManifest(path, { name: "data-project", private: true, type: "module" });
    const config: unknown = JSON.parse(readFileSync(path, "utf8"));
    if (!isObject(config)) throw new Error("package.json must contain a JSON object.");
    return new ProjectManifest(path, config);
  }
  reload(): void {
    this.#config = ProjectManifest.read(this.#path).#config;
  }
  getInstalledPackages(): string[] {
    return Object.keys(this.getInstalledPackageSpecifiers());
  }
  getInstalledPackageSpecifiers(): Record<string, string> {
    const packages: Record<string, string> = {};
    for (const key of ["dependencies", "devDependencies"]) {
      const dependencies = this.#config[key];
      if (isObject(dependencies))
        for (const [name, version] of Object.entries(dependencies)) {
          if (typeof version === "string") packages[name] = version;
        }
    }
    return packages;
  }
  updateTasks(tasks: Record<string, string>): void {
    if (this.#config.type === "commonjs") {
      throw new Error(
        'Setup requires an ESM project. Set "type": "module" in package.json, or use --docs to refresh documentation only.',
      );
    }
    const existing = this.#config.scripts;
    if (
      this.#config.type !== undefined &&
      isObject(existing) &&
      Object.keys(tasks).every((task) => Object.hasOwn(existing, task))
    )
      return;
    if (this.#config.type === undefined) this.#config.type = "module";
    this.#config.scripts = { ...tasks, ...(isObject(existing) ? existing : {}) };
    writeFileSync(this.#path, JSON.stringify(this.#config, null, 2) + "\n");
  }
}
