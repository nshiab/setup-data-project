import { expect, test } from "vite-plus/test";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ensureAgents } from "../src/helpers/ensureAgents.ts";
import { temporaryProject } from "./helpers/utils.ts";

temporaryProject();

test("generated guidance matches the Markdown examples in the repo", async () => {
  const libraries = ["@nshiab/simple-data-analysis", "@observablehq/plot"];
  const fixtures = "fixtures/generated-guidance";
  mkdirSync("sda");
  mkdirSync("investigative");
  ensureAgents("node", libraries, { directory: "sda" });
  ensureAgents("node", libraries, { directory: "investigative", investigative: true });

  const read = (mode: string, path: string) => readFileSync(join(mode, path), "utf8");
  await expect(read("sda", "AGENTS.md")).toMatchFileSnapshot(`${fixtures}/AGENTS.sda.md`);
  await expect(read("investigative", "AGENTS.md")).toMatchFileSnapshot(
    `${fixtures}/AGENTS.investigative.md`,
  );

  const sdaGuides = readdirSync("sda/agent-guides").sort();
  const investigativeGuides = readdirSync("investigative/agent-guides").sort();
  expect(sdaGuides).toContain("data-intake.md");
  const sharedGuides = sdaGuides.filter((name) => name !== "data-intake.md");
  expect(investigativeGuides).toEqual(
    [...sharedGuides, "evidence-intake.md", "investigative.md"].sort(),
  );
  const allGuides = [...new Set([...sdaGuides, ...investigativeGuides])].sort();
  for (const name of allGuides) {
    const path = `agent-guides/${name}`;
    const guide = read(sdaGuides.includes(name) ? "sda" : "investigative", path);
    if (sharedGuides.includes(name)) expect(read("investigative", path)).toBe(guide);
    await expect(guide).toMatchFileSnapshot(`${fixtures}/${path}`);
  }
  const guideFixtures = new URL(`./${fixtures}/agent-guides/`, import.meta.url);
  expect(readdirSync(guideFixtures).sort()).toEqual(allGuides);
});
