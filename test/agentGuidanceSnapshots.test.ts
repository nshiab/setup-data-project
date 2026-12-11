import { expect, test } from "vite-plus/test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ensureAgents } from "../src/helpers/ensureAgents.ts";
import { temporaryProject } from "./helpers/utils.ts";

temporaryProject();

test.each([
  {
    mode: "SDA",
    investigative: false,
    directory: "fixtures/generated-guidance",
    instructions: "AGENTS.sda.md",
  },
  {
    mode: "Investigative",
    investigative: true,
    directory: "fixtures/generated-guidance/investigative",
    instructions: "AGENTS.md",
  },
])(
  "generated $mode guidance matches the Markdown examples in the repo",
  async ({ investigative, directory, instructions }) => {
    ensureAgents("node", ["@nshiab/simple-data-analysis", "@observablehq/plot"], { investigative });

    await expect(readFileSync("AGENTS.md", "utf8")).toMatchFileSnapshot(
      `${directory}/${instructions}`,
    );
    const guides = readdirSync("agent-guides").sort();
    for (const name of guides) {
      const path = join("agent-guides", name);
      const content = readFileSync(path, "utf8");
      await expect(content).toMatchFileSnapshot(`${directory}/agent-guides/${name}`);
      for (const [, target] of content.matchAll(/\]\(([\w-]+\.md)(?:#[^)]+)?\)/g)) {
        expect(guides, `${name} links to ${target}`).toContain(target);
      }
    }
    const guideFixtures = new URL(`./${directory}/agent-guides/`, import.meta.url);
    expect(readdirSync(guideFixtures).sort()).toEqual(guides);
  },
);
