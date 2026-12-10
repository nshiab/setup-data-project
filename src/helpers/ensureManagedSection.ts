import { existsSync, readFileSync, writeFileSync } from "node:fs";

interface ManagedSectionOptions {
  path: string;
  name: string;
  content: string;
  createContent: (section: string) => string;
  prepare?: () => void;
}

export function ensureManagedSection(
  options: ManagedSectionOptions,
): "created" | "updated" | "unchanged" | "missing-markers" {
  const startMarker = `<!-- setup-data-project:${options.name}:start / Safe to remove if you don't want this generated section. -->`;
  const endMarker = `<!-- setup-data-project:${options.name}:end / End of generated section. -->`;
  const trimmedContent = options.content.trim();
  const section =
    trimmedContent === ""
      ? `${startMarker}\n${endMarker}`
      : `${startMarker}\n\n${trimmedContent}\n\n${endMarker}`;

  if (!existsSync(options.path)) {
    options.prepare?.();
    writeFileSync(options.path, ensureFinalNewline(options.createContent(section)));
    return "created";
  }

  const currentContent = readFileSync(options.path, "utf-8");
  const range = findManagedSection(currentContent, options.name);
  if (!range) return "missing-markers";

  options.prepare?.();
  const nextContent =
    currentContent.slice(0, range.start) + section + currentContent.slice(range.end);

  if (nextContent === currentContent) {
    return "unchanged";
  }

  writeFileSync(options.path, ensureFinalNewline(nextContent));
  return "updated";
}

export function readManagedSection(path: string, name: string): string | undefined {
  if (!existsSync(path)) return;
  const content = readFileSync(path, "utf8");
  const range = findManagedSection(content, name);
  return range && content.slice(range.contentStart, range.contentEnd);
}

function findManagedSection(currentContent: string, name: string) {
  const start = new RegExp(`<!-- setup-data-project:${name}:start(?: / [^\\r\\n]*?)? -->`).exec(
    currentContent,
  );
  const end = new RegExp(`<!-- setup-data-project:${name}:end(?: / [^\\r\\n]*?)? -->`).exec(
    currentContent,
  );

  if (!start || !end || end.index < start.index + start[0].length) return;
  return {
    start: start.index,
    end: end.index + end[0].length,
    contentStart: start.index + start[0].length,
    contentEnd: end.index,
  };
}

function ensureFinalNewline(content: string): string {
  return content.endsWith("\n") ? content : content + "\n";
}
