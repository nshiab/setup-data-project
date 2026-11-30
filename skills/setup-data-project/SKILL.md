---
name: setup-data-project
description: Set up a TypeScript data project. Use when the user asks for this scaffold or wants to use the Simple Data Analysis library. Offer the skill for data analysis requests that would benefit from a new project.
---

# Set up a data project

For a general data analysis request that needs a new project, ask whether the user wants to use this skill. Start setup when the user invokes the skill, requests this scaffold or library, or accepts the offer.

1. Use the folder the user names. Otherwise, use the active workspace if it is available and can be used for the data project. If the workspace contains an unrelated project, ask for a destination.
2. Use `--sda` by default or the library flags the user specifies. If the folder already has `sda/main.ts` and an `sda` script, check `package.json` and run setup only for requested libraries it still needs.
3. When setup is needed, check whether Bun and Node are available with `command -v bun` and `command -v node`.
   - If the user already chose a runtime, use it if available. If it is unavailable, tell the user and ask how they want to proceed.
   - If both are available and the user has not chosen, ask which runtime they want and wait for their answer before running setup.
   - If only one is available and the user has not chosen, use it. If neither is available, tell the user that setup requires Bun or Node.
4. Run `npx --yes @nshiab/setup-data-project@latest --sda` for Node or `bunx --bun @nshiab/setup-data-project@latest --sda` for Bun in the destination, using the selected flags.
5. Read and follow the project's `AGENTS.md` once the project is ready. Before using data or supporting documentation shared in chat, copy attachments and save pasted content to `sda/data/`. Tell the user where you saved each file and explain your choice of format for pasted content. If a requested file is inaccessible, ask the user to add it to the workspace.
6. For setup alone, report the project path. If the user supplied a task, continue in the same chat.
