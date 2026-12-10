import { lstatSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function ensureEnvFile(directory = ".") {
  const path = join(directory, ".env");
  if (lstatSync(path, { throwIfNoEntry: false }) === undefined) {
    writeFileSync(path, "");
  }
}
