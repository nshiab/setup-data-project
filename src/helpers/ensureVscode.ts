import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function ensureVscode(directory = "."): void {
  const vscode = join(directory, ".vscode");
  mkdirSync(vscode, { recursive: true });
  const formatter = "oxc.oxc-vscode";
  const files = {
    "extensions.json": `{
  "recommendations": ["oxc.oxc-vscode"]
}
`,
    "settings.json": `${JSON.stringify(
      {
        "editor.defaultFormatter": formatter,
        "[javascript]": { "editor.defaultFormatter": formatter },
        "[javascriptreact]": { "editor.defaultFormatter": formatter },
        "[typescript]": { "editor.defaultFormatter": formatter },
        "[typescriptreact]": { "editor.defaultFormatter": formatter },
        "oxc.disableNestedConfig": true,
        "oxc.fmt.disableNestedConfig": true,
        "editor.formatOnSave": true,
        "editor.formatOnSaveMode": "file",
        "editor.codeActionsOnSave": { "source.fixAll.oxc": "explicit" },
        "editor.wordWrap": "on",
      },
      null,
      2,
    )}\n`,
  };
  for (const [name, config] of Object.entries(files)) {
    const path = join(vscode, name);
    if (!existsSync(path)) writeFileSync(path, config);
  }
}
