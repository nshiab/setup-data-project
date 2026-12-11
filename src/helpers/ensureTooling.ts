import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Runtime } from "./getRuntime.ts";
import { defaultSiteDirectory } from "./siteDirectory.ts";
export function ensureTooling(runtime: Runtime, directory = "."): void {
  if (
    ![".oxlintrc.json", ".oxlintrc.jsonc", "oxlint.config.ts", "oxlint.config.mts"].some((file) =>
      existsSync(join(directory, file)),
    )
  ) {
    writeFileSync(
      join(directory, ".oxlintrc.json"),
      `{
  "options": { "typeAware": true, "typeCheck": true },
  "overrides": [{ "files": ["${defaultSiteDirectory}/**/*"], "env": { "browser": true } }]
}
`,
    );
  }
  if (
    [".oxfmtrc.json", ".oxfmtrc.jsonc", "oxfmt.config.ts", "oxfmt.config.mts"].every(
      (file) => !existsSync(join(directory, file)),
    )
  )
    writeFileSync(
      join(directory, ".oxfmtrc.json"),
      `{
  "ignorePatterns": ["docs/**", "sda/data/**", "sda/output/**"]
}
`,
    );
  const tsconfig = join(directory, "tsconfig.json");
  if (!existsSync(tsconfig))
    writeFileSync(
      tsconfig,
      `{
  "compilerOptions": {
    "target": "ES2023",
    "module": "NodeNext",
    "strict": true,
    "noEmit": true,
    "allowImportingTsExtensions": true,
    "erasableSyntaxOnly": ${runtime === "node"},
    "types": ${runtime === "bun" ? '["node", "bun"]' : '["node"]'},
    "skipLibCheck": true
  },
  "include": ["sda/**/*.ts"]
}
`,
    );
}
